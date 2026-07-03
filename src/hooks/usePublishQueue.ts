/**
 * usePublishQueue
 *
 * Manages a first-in-first-out queue of publish jobs. Only one job runs at a time;
 * subsequent submissions are held in pending state until the active job finishes.
 *
 * Features
 * ─────────
 * • Multi-job tracking (pending + active + completed in one list)
 * • Stuck-job detection: if no progress for `stuckTimeoutSec` the job is failed
 * • Auto-retry: on failure the job is re-queued up to `maxRetries` times
 * • Error classification (elasticsearch / memory / timeout / network / process)
 * • Full per-job log capture
 * • Real-time progress polling via GET /ProgressNotification/GetProgressNotifications
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  PublishJob,
  PublishLog,
  PublishOptions,
  PublishStatus,
  PublishType,
  QueuedPublishRequest,
  ZnodeProgressNotification,
} from '@/types/publish';
import { apiClient, DEFAULT_ELASTIC_URL, publishUtilityClient, ZNODE_USER_ID } from '@/lib/api-client';
import { bffClient, logActivity } from '@/lib/bff-client';

const genUuid = () =>
  (crypto as { randomUUID?: () => string }).randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

// ─── Constants ────────────────────────────────────────────────────────────────
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_STUCK_TIMEOUT_SEC = 120;
const POLL_INTERVAL_MS = 3_000;
const SIM_INTERVAL_MS = 1_500;
const STUCK_CHECK_INTERVAL_MS = 15_000;
const MAX_COMPLETED_IN_LIST = 20;
const LS_JOBS_KEY = 'znode_publish_jobs';
const LS_QUEUE_KEY = 'znode_publish_queue';

// ─── localStorage helpers ─────────────────────────────────────────────────────
function lsLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch { return fallback; }
}
function lsSave(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ }
}
function lsClear(key: string): void {
  try { localStorage.removeItem(key); } catch { /* noop */ }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const genId = () => Math.random().toString(36).substring(2, 9);

function now(): string { return new Date().toISOString(); }

function classifyError(msg: string): PublishJob['error']['errorType'] {
  const m = msg.toLowerCase();
  if (m.includes('elasticsearch') || m.includes('elastic') || m.includes('index') || m.includes('shard')) return 'elasticsearch';
  if (m.includes('memory') || m.includes('heap') || m.includes('oom') || m.includes('out of')) return 'memory';
  if (m.includes('timeout') || m.includes('timed out') || m.includes('stuck')) return 'timeout';
  if (m.includes('network') || m.includes('connection') || m.includes('econnrefused') || m.includes('fetch')) return 'network';
  if (m.includes('process') || m.includes('crash') || m.includes('exit') || m.includes('signal')) return 'process';
  return 'unknown';
}

// ─── Stage arrays ─────────────────────────────────────────────────────────────

const catalogStages = [
  { stage: 'Initializing Catalog Publish',  message: 'Preparing publish pipeline...',          maxPercent: 10 },
  { stage: 'Validating Catalog Data',        message: 'Checking product data integrity...',      maxPercent: 20 },
  { stage: 'Syncing Product Data',           message: 'Syncing products to database...',         maxPercent: 40 },
  { stage: 'Creating Elasticsearch Index',   message: 'Initializing search index...',            maxPercent: 50 },
  { stage: 'Indexing Products',              message: 'Indexing products to Elasticsearch...',   maxPercent: 90 },
  { stage: 'Finalizing',                     message: 'Completing publish process...',            maxPercent: 100 },
];
const storeStages = [
  { stage: 'Initializing Store Publish',  message: 'Preparing store workflow...',        maxPercent: 15 },
  { stage: 'Syncing Configurations',      message: 'Updating store configurations...',   maxPercent: 35 },
  { stage: 'Applying Themes',             message: 'Syncing theme files...',             maxPercent: 55 },
  { stage: 'Updating Pricing',            message: 'Processing pricing rules...',        maxPercent: 75 },
  { stage: 'Syncing Dependencies',        message: 'Finalizing dependencies...',         maxPercent: 90 },
  { stage: 'Completing',                  message: 'Store publish complete...',           maxPercent: 100 },
];
const cmsStages = [
  { stage: 'Initializing CMS Publish',  message: 'Preparing CMS pipeline...',       maxPercent: 20 },
  { stage: 'Processing Templates',      message: 'Compiling page templates...',      maxPercent: 45 },
  { stage: 'Publishing Content',        message: 'Syncing content to CDN...',        maxPercent: 70 },
  { stage: 'Invalidating Cache',        message: 'Clearing cached content...',       maxPercent: 90 },
  { stage: 'Completing',               message: 'CMS publish complete...',           maxPercent: 100 },
];

const stagesFor = (type: PublishType) =>
  type === 'catalog' ? catalogStages : type === 'store' ? storeStages : cmsStages;

// ─── Map progress notification to job update ──────────────────────────────────

function mapNotification(n: ZnodeProgressNotification, prev: PublishJob): Partial<PublishJob> {
  const percent = Math.min(Math.round(n.ProgressMark || 0), 100);
  const isCompleted = n.IsCompleted;
  const isFailed = n.IsFailed;
  const status: PublishStatus = isCompleted ? 'completed' : isFailed ? 'failed' : 'in_progress';
  const stageName = n.JobName || prev.progress.stage;
  const ts = now();

  const update: Partial<PublishJob> = {
    status,
    lastProgressAt: Date.now(),
    apiJobId: String(n.JobId || prev.apiJobId || ''),
    progress: {
      stage: stageName,
      percent,
      message: isFailed
        ? (n.ExceptionMessage || 'Publish failed')
        : `${percent} % Complete`,
      details: prev.progress.details,
    },
  };

  if (n.RemainingTimeEstimate && !isCompleted && !isFailed) {
    const mins = Math.ceil(n.RemainingTimeEstimate / 60);
    update.progress!.details = {
      ...update.progress!.details,
      estimatedTime: mins > 0 ? `${mins}m` : '<1m',
    };
  }
  if (isCompleted || isFailed) update.endTime = now();
  if (isFailed) {
    update.error = {
      message: n.ExceptionMessage || 'Publish failed',
      stage: stageName,
      correlationId: String(n.JobId || genId()),
      errorType: classifyError(n.ExceptionMessage || ''),
    };
  }

  // ── Build new log entries ────────────────────────────────────────────
  const newLogs: PublishLog[] = [...prev.logs];
  const hasStartedByLog = newLogs.some(l => l.message.startsWith('Started by:'));

  if (n.StartedByFriendlyName && !hasStartedByLog) {
    newLogs.push({ timestamp: ts, level: 'info', message: `Started by: ${n.StartedByFriendlyName}` });
  }

  // Process step started
  if (stageName && stageName !== prev.progress.stage) {
    newLogs.push({ timestamp: ts, level: 'info', message: `Publishing ${stageName}.` });
  }

  // Real percent progression from server notification
  const prevPct = prev.progress.percent ?? 0;
  if (!isCompleted && !isFailed && percent !== prevPct) {
    newLogs.push({ timestamp: ts, level: 'info', message: `${percent} % Complete` });
  }

  // Completion / failure
  if (isCompleted && !prev.logs.some(l => l.level === 'success')) {
    newLogs.push({ timestamp: ts, level: 'success', message: 'Publish completed successfully.' });
  }
  if (isFailed) {
    const errMsg = n.ExceptionMessage || 'Publish failed';
    if (!prev.logs.some(l => l.level === 'error' && l.message === errMsg)) {
      newLogs.push({ timestamp: ts, level: 'error', message: errMsg });
    }
  }

  update.logs = newLogs;
  return update;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UsePublishQueueReturn {
  /** All jobs — pending, active, and recently completed */
  jobs: PublishJob[];
  /** Currently executing job (null if idle) */
  activeJob: PublishJob | null;
  /** Jobs waiting to run */
  pendingQueue: QueuedPublishRequest[];
  enqueue: (type: PublishType, targetId: string, targetName: string, options?: PublishOptions) => void;
  cancelJob: (jobId: string) => void;
  retryJob: (jobId: string) => void;
  clearCompleted: () => void;
  removeJob: (jobId: string) => void;
}

export function usePublishQueue(): UsePublishQueueReturn {
  // ── Restore persisted state on first render ─────────────────────────────
  const [jobs, setJobs] = useState<PublishJob[]>(() => {
    const saved = lsLoad<PublishJob[]>(LS_JOBS_KEY, []);
    // Any job that was in-progress when the tab closed becomes 'reconnecting'
    return saved.map(j =>
      (j.status === 'in_progress' || j.status === 'queued' || j.status === 'retrying')
        ? {
            ...j,
            status: 'in_progress' as const,
            progress: { ...j.progress, message: 'Reconnecting — resuming progress tracking…' },
            logs: [...j.logs, { timestamp: now(), level: 'warning' as const, message: 'Page was refreshed — reconnecting to job…' }],
          }
        : j,
    );
  });

  const [pendingQueue, setPendingQueue] = useState<QueuedPublishRequest[]>(() =>
    lsLoad<QueuedPublishRequest[]>(LS_QUEUE_KEY, [])
  );

  // Refs for timers (keyed by job id)
  const simTimers = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stuckTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const jobStartedAt = useRef<number>(0);
  const activeJobId = useRef<string | null>(null);

  // ── Persist jobs to localStorage on every change ────────────────────────
  useEffect(() => {
    // Keep only last MAX_COMPLETED_IN_LIST completed; always keep active/queued
    const toSave = jobs.slice(0, MAX_COMPLETED_IN_LIST + 10);
    lsSave(LS_JOBS_KEY, toSave);
  }, [jobs]);

  useEffect(() => {
    if (pendingQueue.length > 0) {
      lsSave(LS_QUEUE_KEY, pendingQueue);
    } else {
      lsClear(LS_QUEUE_KEY);
    }
  }, [pendingQueue]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      simTimers.current.forEach(t => clearInterval(t));
      if (pollTimer.current) clearInterval(pollTimer.current);
      if (stuckTimer.current) clearInterval(stuckTimer.current);
    };
  }, []);

  // ── MongoDB log persistence (fire-and-forget, non-blocking) ──────────────

  const syncJobLogsToBff = useCallback((job: PublishJob, activityAction?: string) => {
    // Batch-post all job logs to MongoDB via BFF
    if (job.logs.length > 0) {
      bffClient.fireAndForget('/api/publish-logs/bulk', {
        jobId: job.id,
        logs: job.logs.map(l => ({
          jobId: job.id,
          level: l.level,
          message: l.message,
          details: l.details,
        })),
      });
    }
    // Also post an activity log for the final action
    if (activityAction) {
      logActivity(job.type, activityAction, `${job.type} publish ${activityAction.replace('publish_', '')} for "${job.targetName}"`, {
        jobId: job.id,
        targetName: job.targetName,
        targetId: job.targetId,
        level: activityAction.includes('failed') || activityAction.includes('cancel') ? 'error' : 'success',
        durationMs: job.endTime && job.startTime
          ? String(new Date(job.endTime).getTime() - new Date(job.startTime).getTime())
          : undefined,
        correlationId: job.error?.correlationId,
        errorMessage: job.error?.message,
      } as Parameters<typeof logActivity>[3]);
    }
  }, []);

  // ── Helpers ──────────────────────────────────────────────────────────────

  const stopAllTimers = useCallback((jobId?: string) => {
    if (jobId) {
      const t = simTimers.current.get(jobId);
      if (t) { clearInterval(t); simTimers.current.delete(jobId); }
    } else {
      simTimers.current.forEach(t => clearInterval(t));
      simTimers.current.clear();
    }
    if (pollTimer.current) { clearInterval(pollTimer.current); pollTimer.current = null; }
    if (stuckTimer.current) { clearInterval(stuckTimer.current); stuckTimer.current = null; }
  }, []);

  const updateJob = useCallback((jobId: string, patch: Partial<PublishJob> | ((prev: PublishJob) => Partial<PublishJob>)) => {
    setJobs(prev => prev.map(j => {
      if (j.id !== jobId) return j;
      const delta = typeof patch === 'function' ? patch(j) : patch;
      return { ...j, ...delta };
    }));
  }, []);

  const appendLog = useCallback((jobId: string, level: PublishLog['level'], message: string, details?: string) => {
    updateJob(jobId, prev => ({
      logs: [...prev.logs, { timestamp: now(), level, message, details }],
      lastProgressAt: Date.now(),
    }));
  }, [updateJob]);

  // ── Stuck detection ──────────────────────────────────────────────────────
  const startStuckDetection = useCallback((jobId: string, stuckTimeoutSec: number) => {
    if (stuckTimer.current) clearInterval(stuckTimer.current);
    stuckTimer.current = setInterval(() => {
      setJobs(prev => {
        const job = prev.find(j => j.id === jobId);
        if (!job || job.status !== 'in_progress') {
          if (stuckTimer.current) { clearInterval(stuckTimer.current); stuckTimer.current = null; }
          return prev;
        }
        const lastActivity = job.lastProgressAt ?? jobStartedAt.current;
        const idleSec = (Date.now() - lastActivity) / 1000;
        if (idleSec < stuckTimeoutSec) return prev;

        // Job is stuck — fail it
        stopAllTimers(jobId);
        const canRetry = (job.retryCount ?? 0) < (job.maxRetries ?? DEFAULT_MAX_RETRIES);
        const newStatus: PublishStatus = canRetry ? 'retrying' : 'failed';
        const errMsg = `Job stuck: no progress for ${Math.round(idleSec)}s`;
        return prev.map(j => j.id !== jobId ? j : {
          ...j,
          status: newStatus,
          endTime: canRetry ? undefined : now(),
          error: {
            message: errMsg,
            stage: j.progress.stage,
            correlationId: `STUCK-${genId().toUpperCase()}`,
            errorType: 'timeout' as const,
          },
          logs: [...j.logs, { timestamp: now(), level: 'error' as const, message: errMsg }],
        });
      });
    }, STUCK_CHECK_INTERVAL_MS);
  }, [stopAllTimers]);

  // ── Progress polling ─────────────────────────────────────────────────────
  const startProgressPolling = useCallback((jobId: string, jobType: string, versionId?: number, initialServerJobId?: string) => {
    if (pollTimer.current) clearInterval(pollTimer.current);
    let noDataPollCount = 0;
    let trackedServerJobId: string | undefined = initialServerJobId;

    pollTimer.current = setInterval(async () => {
      try {
        // Fetch raw to bypass parseResult and handle any response shape
        const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
        const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
        const headers: Record<string, string> = { 'Accept': 'application/json', 'Znode-UserId': '3' };
        if (API_AUTH_TOKEN) {
          headers['Authorization'] = `Basic ${API_AUTH_TOKEN}`;
          headers['Token'] = API_AUTH_TOKEN;
        }
        const res = await fetch(`${API_BASE_URL}/ProgressNotification/GetProgressNotifications`, { method: 'GET', headers });
        if (!res.ok) return;
        const raw = await res.json();

        let list: ZnodeProgressNotification[] = [];
        if (Array.isArray(raw)) {
          list = raw as ZnodeProgressNotification[];
        } else if (raw && typeof raw === 'object') {
          const r = raw as Record<string, unknown>;
          const candidate =
            r['ProgressNotifications'] ??
            r['progressNotifications'] ??
            r['Data'] ??
            r['data'] ??
            r['Result'] ??
            r['result'];
          if (Array.isArray(candidate)) list = candidate as ZnodeProgressNotification[];
        }

        if (!list.length) {
          noDataPollCount++;
          if (noDataPollCount % 5 === 0) {
            appendLog(jobId, 'info', 'Waiting for publish progress notifications from server...');
          }
        } else {
          noDataPollCount = 0;
          console.debug('[Queue poll] notifications:', list.length, list.map(n => ({ type: n.JobType, pct: n.ProgressMark, done: n.IsCompleted })));
        }

        // Match: 0) tracked JobId  1) VersionId exact  2) JobType active  3) Any active
        let match: ZnodeProgressNotification | undefined;
        if (trackedServerJobId) {
          match = list.find(n => String(n.JobId) === trackedServerJobId);
        }
        if (!match && versionId) match = list.find(n => n.VersionId === versionId);
        if (!match) {
          const typeStr = jobType.toUpperCase();
          match = list.find(n => !n.IsCompleted && !n.IsFailed && (n.JobType || '').toUpperCase().includes(typeStr));
        }
        if (!match) {
          const active = list.filter(n => !n.IsCompleted && !n.IsFailed);
          if (active.length) match = active[active.length - 1];
        }

        if (match) {
          trackedServerJobId = String(match.JobId || trackedServerJobId || '');
          setJobs(prev => prev.map(j => {
            if (j.id !== jobId) return j;
            const delta = mapNotification(match!, j);
            const next = { ...j, ...delta };
            if (next.status === 'completed' || next.status === 'failed') {
              stopAllTimers(jobId);
              activeJobId.current = null;
              // Persist to MongoDB
              syncJobLogsToBff(next, next.status === 'completed' ? 'publish_completed' : 'publish_failed');
              setTimeout(() => advanceQueue(), 500);
            }
            return next;
          }));
          return;
        }
      } catch (err) {
        console.warn('[Queue poll] failed:', err);
      }
    }, POLL_INTERVAL_MS);
  }, [stopAllTimers, appendLog, syncJobLogsToBff]); // advanceQueue added via ref below

  // ── Simulated progress ───────────────────────────────────────────────────
  const runSimulatedProgress = useCallback((
    jobId: string,
    stages: typeof catalogStages,
    onComplete: () => Promise<void>,
  ) => {
    let stageIdx = 0;
    let percent = stages[0]?.maxPercent ?? 10;

    const timer = setInterval(() => {
      percent = Math.min(percent + Math.floor(Math.random() * 8) + 3, stages[stageIdx]?.maxPercent ?? 90);
      if (stageIdx < stages.length - 1 && percent >= stages[stageIdx].maxPercent) {
        stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      }
      const { stage, message } = stages[Math.min(stageIdx, stages.length - 1)];
      setJobs(prev => prev.map(j => {
        if (j.id !== jobId || j.status === 'completed' || j.status === 'failed') return j;
        return { ...j, status: 'in_progress', lastProgressAt: Date.now(), progress: { stage, percent: Math.min(percent, 90), message } };
      }));
    }, SIM_INTERVAL_MS);

    simTimers.current.set(jobId, timer);
    onComplete();
  }, []);

  // ── Execute one job ──────────────────────────────────────────────────────
  const executeJob = useCallback((job: PublishJob) => {
    const { id: jobId, type, targetId, options = {} } = job;
    activeJobId.current = jobId;
    jobStartedAt.current = Date.now();

    const stuckTimeout = options.stuckTimeoutSec ?? DEFAULT_STUCK_TIMEOUT_SEC;

    updateJob(jobId, { status: 'in_progress', lastProgressAt: Date.now() });
    startStuckDetection(jobId, stuckTimeout);

    // ── CATALOG ──────────────────────────────────────────────────────────
    // Triggered via znode10-publish-api (POST /api/v1/publish/catalog) rather than the
    // Znode Gateway's own /Catalog/Publish action. Live progress still comes from the
    // Gateway's ProgressNotification feed — the publish-api writes to the same
    // ZnodePublishProgressNotifierEntity table that endpoint reads from.
    if (type === 'catalog') {
      const revision = options.revisionType === 'PreviewOnly' ? 'Preview' : 'Production';
      const isDraftOnly = !!options.publishDraftOnly;
      const clientJobId = genUuid();

      appendLog(jobId, 'info', `Catalog publish initiating — revision: ${revision}, draft-only: ${isDraftOnly}`);

      if (!DEFAULT_ELASTIC_URL) {
        appendLog(jobId, 'warning', 'VITE_DEFAULT_ELASTIC_URL is not configured — publish request may be rejected.');
      }

      updateJob(jobId, { progress: { stage: 'Initiating Catalog Publish', percent: 5, message: 'Sending publish request to znode10-publish-api…' } });

      publishUtilityClient.triggerCatalogPublish({
        catalogids: [parseInt(targetId, 10)],
        revisiontype: revision,
        isdraftonly: isDraftOnly,
        userid: ZNODE_USER_ID,
        jobid: clientJobId,
        elasticurl: DEFAULT_ELASTIC_URL,
      })
        .then((response) => {
          if (response.HasError || !response.Status) {
            throw new Error(response.ErrorMessage || `Publish API rejected the request (code ${response.ErrorCode || 'unknown'})`);
          }
          appendLog(jobId, 'info', 'Publish request accepted — polling for real-time progress…');
          updateJob(jobId, {
            apiJobId: response.jobid || clientJobId,
            lastProgressAt: Date.now(),
            progress: { stage: 'Initializing Catalog Publish', percent: 8, message: 'Tracking publish progress…' },
          });
          startProgressPolling(jobId, 'CATALOG', undefined, response.jobid || clientJobId);
        })
        .catch(err => {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          appendLog(jobId, 'error', 'Failed to initiate catalog publish', msg);
          stopAllTimers(jobId);
          updateJob(jobId, {
            status: 'failed',
            endTime: now(),
            error: {
              message: msg,
              stage: 'Initiation',
              correlationId: `ERR-${genId().toUpperCase()}`,
              errorType: classifyError(msg),
            },
          });
          activeJobId.current = null;
          setTimeout(() => advanceQueue(), 500);
        });
    }

    // ── STORE ─────────────────────────────────────────────────────────────
    else if (type === 'store') {
      const portalId = options.portalId || targetId;
      const body = {
        TargetPublishState: options.targetPublishState || 'Production',
        PublishContent: options.publishContent || 'All',
        TakeFromDraftFirst: options.takeFromDraftFirst ?? false,
      };
      appendLog(jobId, 'info', `Store publish — state: ${body.TargetPublishState}, content: ${body.PublishContent}, draft-first: ${body.TakeFromDraftFirst}`);

      runSimulatedProgress(jobId, storeStages, async () => {
        try {
          const response = await apiClient.post<unknown>(`/v2/BStores/${portalId}/Publish`, body);
          const resp = response as Record<string, unknown> | null;
          const ok = resp?.IsSuccess !== undefined ? !!resp.IsSuccess
            : resp?.isSuccess !== undefined ? !!resp.isSuccess
            : true;
          stopAllTimers(jobId);
          if (ok) {
            appendLog(jobId, 'success', `Store published successfully (${body.TargetPublishState})`);
            updateJob(jobId, { status: 'completed', endTime: now(), progress: { stage: 'Completed', percent: 100, message: 'Store publish completed successfully' } });
            setJobs(prev => { const j = prev.find(x => x.id === jobId); if (j) syncJobLogsToBff({ ...j, status: 'completed', endTime: now() }, 'publish_completed'); return prev; });
          } else {
            throw new Error((resp?.ErrorMessage as string) || 'Store publish returned failure');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          stopAllTimers(jobId);
          appendLog(jobId, 'error', 'Store publish failed', msg);
          updateJob(jobId, {
            status: 'failed', endTime: now(),
            error: { message: msg, stage: 'Store Publish', correlationId: `ERR-${genId().toUpperCase()}`, errorType: classifyError(msg) },
          });
          setJobs(prev => { const j = prev.find(x => x.id === jobId); if (j) syncJobLogsToBff({ ...j, status: 'failed', endTime: now() }, 'publish_failed'); return prev; });
        }
        activeJobId.current = null;
        setTimeout(() => advanceQueue(), 500);
      });
    }

    // ── CMS ───────────────────────────────────────────────────────────────
    else if (type === 'cms') {
      const portalId = options.portalId || targetId;
      const targetState = options.targetPublishState || 'Production';
      const content = options.publishContent || 'All';
      const draftFirst = options.takeFromDraftFirst ? 'true' : 'false';
      appendLog(jobId, 'info', `CMS publish — portal: ${portalId}, state: ${targetState}, content: ${content}`);

      runSimulatedProgress(jobId, cmsStages, async () => {
        try {
          const response = await apiClient.get<unknown>(`/WebSite/PublishWithPreview/${portalId}/${targetState}/${content}/${draftFirst}`);
          const ok = response === true || response === 'true'
            || (response !== null && typeof response === 'object' && (response as Record<string, unknown>)?.IsSuccess !== false);
          stopAllTimers(jobId);
          if (ok) {
            appendLog(jobId, 'success', `CMS published successfully (${targetState})`);
            updateJob(jobId, { status: 'completed', endTime: now(), progress: { stage: 'Completed', percent: 100, message: 'CMS publish completed successfully' } });
            setJobs(prev => { const j = prev.find(x => x.id === jobId); if (j) syncJobLogsToBff({ ...j, status: 'completed', endTime: now() }, 'publish_completed'); return prev; });
          } else {
            throw new Error((response as Record<string, unknown>)?.ErrorMessage as string || 'CMS publish returned failure');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          stopAllTimers(jobId);
          appendLog(jobId, 'error', 'CMS publish failed', msg);
          updateJob(jobId, {
            status: 'failed', endTime: now(),
            error: { message: msg, stage: 'CMS Publish', correlationId: `ERR-${genId().toUpperCase()}`, errorType: classifyError(msg) },
          });
          setJobs(prev => { const j = prev.find(x => x.id === jobId); if (j) syncJobLogsToBff({ ...j, status: 'failed', endTime: now() }, 'publish_failed'); return prev; });
        }
        activeJobId.current = null;
        setTimeout(() => advanceQueue(), 500);
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appendLog, updateJob, startProgressPolling, startStuckDetection, runSimulatedProgress, stopAllTimers, syncJobLogsToBff]);

  // advanceQueue defined with ref so executeJob can call it without circular dep
  const advanceQueueRef = useRef<() => void>(() => {});

  const advanceQueue = useCallback(() => {
    advanceQueueRef.current();
  }, []);

  // ── Reconnect after page refresh: resume polling for any in-progress job ──
  const didReconnect = useRef(false);
  useEffect(() => {
    if (didReconnect.current) return;
    didReconnect.current = true;

    // Find any job that was running when the page was closed
    const activeJob = jobs.find(j => j.status === 'in_progress');
    if (!activeJob) {
      // No active job — if there are pending items, try to start the queue
      if (pendingQueue.length > 0) setTimeout(() => advanceQueue(), 500);
      return;
    }

    // Restore the activeJobId ref so stuck detection works
    activeJobId.current = activeJob.id;
    jobStartedAt.current = Date.now();

    // Re-attach stuck detection
    const stuckTimeout = activeJob.options?.stuckTimeoutSec ?? DEFAULT_STUCK_TIMEOUT_SEC;
    startStuckDetection(activeJob.id, stuckTimeout);

    // Resume polling — we don't have VersionId anymore but the relaxed matcher will pick it up
    startProgressPolling(activeJob.id, activeJob.type.toUpperCase(), undefined);

    appendLog(activeJob.id, 'info', 'Reconnected — resuming progress tracking after page refresh');
  // run only once on mount — deps intentionally empty
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    advanceQueueRef.current = () => {
      if (activeJobId.current) return; // still running
      setPendingQueue(pq => {
        if (pq.length === 0) return pq;
        const [next, ...rest] = pq;
        // Build a job from the queued request
        const job: PublishJob = {
          id: next.id,
          type: next.type,
          status: 'in_progress',
          targetId: next.targetId,
          targetName: next.targetName,
          startTime: now(),
          progress: { stage: 'Starting…', percent: 0, message: 'Starting publish job…' },
          logs: [{ timestamp: now(), level: 'info', message: `${next.type} publish job starting` }],
          retryCount: 0,
          maxRetries: next.options?.maxRetries ?? DEFAULT_MAX_RETRIES,
          lastProgressAt: Date.now(),
          options: next.options,
        };
        setJobs(prev => {
          // replace the queued placeholder with the running job
          const exists = prev.some(j => j.id === next.id);
          return exists ? prev.map(j => j.id === next.id ? job : j) : [job, ...prev];
        });
        executeJob(job);
        return rest;
      });
    };
  }, [executeJob]);

  // Watch jobs for 'retrying' status → re-enqueue
  useEffect(() => {
    jobs.forEach(job => {
      if (job.status !== 'retrying') return;
      const retryCount = (job.retryCount ?? 0) + 1;
      const maxRetries = job.maxRetries ?? DEFAULT_MAX_RETRIES;
      if (retryCount > maxRetries) {
        updateJob(job.id, { status: 'failed', endTime: now() });
        return;
      }
      const delay = Math.pow(2, retryCount) * 2000; // exponential back-off
      appendLog(job.id, 'warning', `Auto-retrying in ${delay / 1000}s (attempt ${retryCount}/${maxRetries})…`);
      updateJob(job.id, { status: 'queued', retryCount, error: undefined, endTime: undefined });

      setTimeout(() => {
        // Move back to front of pending queue
        const req: QueuedPublishRequest = {
          id: job.id,
          type: job.type,
          targetId: job.targetId,
          targetName: job.targetName,
          options: job.options,
          queuedAt: now(),
        };
        setPendingQueue(pq => [req, ...pq]);
        if (!activeJobId.current) advanceQueue();
      }, delay);
    });
  // only run when a job status changes to 'retrying'
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobs.map(j => j.status).join(',')]);

  // ── Public API ───────────────────────────────────────────────────────────

  const enqueue = useCallback((
    type: PublishType,
    targetId: string,
    targetName: string,
    options?: PublishOptions,
  ) => {
    const req: QueuedPublishRequest = {
      id: genId(),
      type,
      targetId,
      targetName,
      options,
      queuedAt: now(),
    };

    // Add a placeholder job so it shows in the list immediately
    const placeholder: PublishJob = {
      id: req.id,
      type,
      status: 'queued',
      targetId,
      targetName,
      startTime: now(),
      progress: { stage: 'Queued', percent: 0, message: 'Waiting in queue…' },
      logs: [{ timestamp: now(), level: 'info', message: `${type} publish job queued` }],
      retryCount: 0,
      maxRetries: options?.maxRetries ?? DEFAULT_MAX_RETRIES,
      options,
    };

    setJobs(prev => {
      const trimmed = prev.filter(j =>
        j.status === 'in_progress' || j.status === 'queued' || j.status === 'retrying'
          ? true
          : prev.filter(jj => jj.status === 'completed' || jj.status === 'failed').indexOf(j) < MAX_COMPLETED_IN_LIST,
      );
      return [placeholder, ...trimmed];
    });

    if (!activeJobId.current) {
      // No active job — start immediately
      const job: PublishJob = { ...placeholder, status: 'in_progress', lastProgressAt: Date.now() };
      setJobs(prev => prev.map(j => j.id === req.id ? job : j));
      executeJob(job);
    } else {
      setPendingQueue(pq => [...pq, req]);
    }
  }, [executeJob]);

  const cancelJob = useCallback((jobId: string) => {
    stopAllTimers(jobId);
    publishUtilityClient.clearQueue(ZNODE_USER_ID).catch(() => {});
    setPendingQueue(pq => pq.filter(r => r.id !== jobId));
    setJobs(prev => prev.map(j => {
      if (j.id !== jobId) return j;
      const cancelled = {
        ...j,
        status: 'failed' as const,
        endTime: now(),
        error: { message: 'Cancelled by user', stage: j.progress.stage, correlationId: `CAN-${genId().toUpperCase()}`, errorType: 'unknown' as const },
        logs: [...j.logs, { timestamp: now(), level: 'warning' as const, message: 'Job cancelled by user' }],
      };
      syncJobLogsToBff(cancelled, 'publish_cancelled');
      return cancelled;
    }));
    if (activeJobId.current === jobId) {
      activeJobId.current = null;
      setTimeout(() => advanceQueue(), 300);
    }
  }, [stopAllTimers, advanceQueue, syncJobLogsToBff]);

  const retryJob = useCallback((jobId: string) => {
    setJobs(prev => {
      const job = prev.find(j => j.id === jobId);
      if (!job) return prev;
      const req: QueuedPublishRequest = {
        id: job.id,
        type: job.type,
        targetId: job.targetId,
        targetName: job.targetName,
        options: job.options,
        queuedAt: now(),
      };
      setPendingQueue(pq => [...pq, req]);
      if (!activeJobId.current) setTimeout(() => advanceQueue(), 0);
      return prev.map(j => j.id !== jobId ? j : {
        ...j, status: 'queued', progress: { stage: 'Queued', percent: 0, message: 'Re-queued for retry…' }, error: undefined, endTime: undefined,
      });
    });
  }, [advanceQueue]);

  const clearCompleted = useCallback(() => {
    setJobs(prev => {
      const filtered = prev.filter(j => j.status !== 'completed' && j.status !== 'failed');
      lsSave(LS_JOBS_KEY, filtered);
      return filtered;
    });
  }, []);

  const removeJob = useCallback((jobId: string) => {
    stopAllTimers(jobId);
    setPendingQueue(pq => pq.filter(r => r.id !== jobId));
    setJobs(prev => prev.filter(j => j.id !== jobId));
    if (activeJobId.current === jobId) {
      activeJobId.current = null;
      setTimeout(() => advanceQueue(), 300);
    }
  }, [stopAllTimers, advanceQueue]);

  const activeJob = jobs.find(j => j.id === activeJobId.current) ?? null;

  return { jobs, activeJob, pendingQueue, enqueue, cancelJob, retryJob, clearCompleted, removeJob };
}
