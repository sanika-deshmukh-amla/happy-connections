import { useState, useCallback, useRef, useEffect } from 'react';
import { PublishType, PublishJob, PublishLog, PublishOptions, ZnodeProgressNotification } from '@/types/publish';
import { apiClient } from '@/lib/api-client';

// ─── Error classification ─────────────────────────────────────────────────────
function classifyError(msg: string): PublishJob['error']['errorType'] {
  const m = msg.toLowerCase();
  if (m.includes('elasticsearch') || m.includes('elastic') || m.includes('index') || m.includes('shard')) return 'elasticsearch';
  if (m.includes('memory') || m.includes('heap') || m.includes('oom')) return 'memory';
  if (m.includes('timeout') || m.includes('timed out') || m.includes('stuck')) return 'timeout';
  if (m.includes('network') || m.includes('connection') || m.includes('econnrefused')) return 'network';
  if (m.includes('process') || m.includes('crash') || m.includes('exit')) return 'process';
  return 'unknown';
}

const generateId = () => Math.random().toString(36).substring(2, 9);

// ─── Elasticsearch resource estimation (client-side) ─────────────────────────

const calculateIndexSize = (productCount: number): { sizeGB: number; sizeFormatted: string } => {
  const sizeGB = (productCount / 40000) * 4;
  return {
    sizeGB,
    sizeFormatted: sizeGB >= 1 ? `${sizeGB.toFixed(2)} GB` : `${(sizeGB * 1024).toFixed(2)} MB`,
  };
};

const getRecommendedConfig = (indexSizeGB: number) => {
  const requiredRAM = indexSizeGB * 3;
  const recommendedCores = Math.max(2, Math.ceil(indexSizeGB / 10));
  const diskSpaceGB = indexSizeGB * 1.5;
  return {
    ramGB: requiredRAM,
    ramFormatted: requiredRAM >= 1 ? `${requiredRAM.toFixed(2)} GB` : `${(requiredRAM * 1024).toFixed(2)} MB`,
    minCores: recommendedCores,
    diskSpaceGB,
    diskSpaceFormatted: `${diskSpaceGB.toFixed(2)} GB`,
  };
};

export function getPublishSummaryForCatalog(productCount: number) {
  const indexSize = calculateIndexSize(productCount);
  const config = getRecommendedConfig(indexSize.sizeGB);
  return {
    productCount,
    indexSize: indexSize.sizeFormatted,
    indexSizeGB: indexSize.sizeGB,
    recommendedConfig: {
      ram: config.ramFormatted,
      ramGB: config.ramGB,
      minCores: config.minCores,
      diskSpace: config.diskSpaceFormatted,
      diskSpaceGB: config.diskSpaceGB,
    },
  };
}

// ─── Stage definitions for simulated-progress fallback ────────────────────────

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

// ─── Duration helper ──────────────────────────────────────────────────────────

function calculateDuration(start: string, end: string): string {
  const diffMs = new Date(end).getTime() - new Date(start).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const minutes = Math.floor(diffSec / 60);
  const seconds = diffSec % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

// ─── Map ZnodeProgressNotification → job update ───────────────────────────────

function mapNotificationToJobUpdate(
  n: ZnodeProgressNotification,
  prev: PublishJob,
): Partial<PublishJob> {
  const percent = Math.min(Math.round(n.ProgressMark || 0), 100);
  const isCompleted = n.IsCompleted;
  const isFailed = n.IsFailed;
  const status = isCompleted ? 'completed' : isFailed ? 'failed' : 'in_progress';
  const ts = new Date().toISOString();
  const stageName = n.JobName || prev.progress.stage;

  const update: Partial<PublishJob> = {
    status,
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

  if (isCompleted || isFailed) update.endTime = ts;

  if (isFailed) {
    update.error = {
      message: n.ExceptionMessage || 'Publish failed',
      stage: stageName,
      correlationId: String(n.JobId || generateId()),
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

// Default stuck-job timeout and retry config
const DEFAULT_STUCK_SEC = 120;
const DEFAULT_MAX_RETRIES = 2;

export function usePublish() {
  const [currentJob, setCurrentJob] = useState<PublishJob | null>(null);

  const simIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stuckIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const jobStartedAtRef = useRef<number>(0);
  // Stores a snapshot of the retry-capable start function for auto-retry
  const retryFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (simIntervalRef.current) clearInterval(simIntervalRef.current);
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (stuckIntervalRef.current) clearInterval(stuckIntervalRef.current);
    };
  }, []);

  const stopAllTimers = useCallback(() => {
    if (simIntervalRef.current) { clearInterval(simIntervalRef.current); simIntervalRef.current = null; }
    if (pollIntervalRef.current) { clearInterval(pollIntervalRef.current); pollIntervalRef.current = null; }
    if (stuckIntervalRef.current) { clearInterval(stuckIntervalRef.current); stuckIntervalRef.current = null; }
  }, []);

  // ── Append a log entry ──────────────────────────────────────────────────────
  const addLog = useCallback((level: PublishLog['level'], message: string, details?: string) => {
    setCurrentJob(prev => {
      if (!prev) return null;
      return {
        ...prev,
        lastProgressAt: Date.now(),
        logs: [...prev.logs, { timestamp: new Date().toISOString(), level, message, details }],
      };
    });
  }, []);

  // ── Start stuck-job watchdog ─────────────────────────────────────────────
  const startStuckWatchdog = useCallback((stuckSec: number) => {
    if (stuckIntervalRef.current) clearInterval(stuckIntervalRef.current);
    stuckIntervalRef.current = setInterval(() => {
      setCurrentJob(prev => {
        if (!prev || prev.status !== 'in_progress') {
          if (stuckIntervalRef.current) { clearInterval(stuckIntervalRef.current); stuckIntervalRef.current = null; }
          return prev;
        }
        const idleSec = (Date.now() - (prev.lastProgressAt ?? jobStartedAtRef.current)) / 1000;
        if (idleSec < stuckSec) return prev;

        // Stuck — fail the job
        stopAllTimers();
        const retryCount = prev.retryCount ?? 0;
        const maxRetries = prev.maxRetries ?? DEFAULT_MAX_RETRIES;
        const canRetry = retryCount < maxRetries;
        const errMsg = `Publish stuck: no progress for ${Math.round(idleSec)}s`;

        if (canRetry) {
          // Will be picked up by the useEffect below
          return {
            ...prev,
            status: 'retrying',
            retryCount: retryCount + 1,
            logs: [...prev.logs, { timestamp: new Date().toISOString(), level: 'warning', message: errMsg }],
          };
        }
        return {
          ...prev,
          status: 'failed',
          endTime: new Date().toISOString(),
          error: {
            message: errMsg,
            stage: prev.progress.stage,
            correlationId: `STUCK-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
            errorType: 'timeout' as const,
          },
          logs: [...prev.logs, { timestamp: new Date().toISOString(), level: 'error', message: errMsg }],
        };
      });
    }, 15_000);
  }, [stopAllTimers]);

  // ── Auto-retry when status flips to 'retrying' ───────────────────────────
  useEffect(() => {
    if (currentJob?.status !== 'retrying') return;
    const retryCount = currentJob.retryCount ?? 1;
    const delay = Math.pow(2, retryCount) * 2000;
    addLog('warning', `Auto-retrying in ${delay / 1000}s (attempt ${retryCount}/${currentJob.maxRetries ?? DEFAULT_MAX_RETRIES})…`);
    setCurrentJob(prev => prev ? { ...prev, status: 'queued' } : null);
    const t = setTimeout(() => {
      if (retryFnRef.current) retryFnRef.current();
    }, delay);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentJob?.status === 'retrying']);


  const startProgressPolling = useCallback((
    jobType: string,
    versionId?: number,
  ) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    let noDataPollCount = 0;
    let trackedServerJobId: string | undefined;

    pollIntervalRef.current = setInterval(async () => {
      try {
        // ── Fetch raw so we can inspect every possible response shape ────────
        const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
        const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
        const headers: Record<string, string> = {
          'Accept': 'application/json',
          'Znode-UserId': '3',
        };
        if (API_AUTH_TOKEN) {
          headers['Authorization'] = `Basic ${API_AUTH_TOKEN}`;
          headers['Token'] = API_AUTH_TOKEN;
        }

        const res = await fetch(`${API_BASE_URL}/ProgressNotification/GetProgressNotifications`, { method: 'GET', headers });
        if (!res.ok) {
          console.warn('[Progress poll] HTTP', res.status);
          return;
        }
        const raw = await res.json();

        // Extract the list regardless of response wrapper shape
        let list: ZnodeProgressNotification[] = [];
        if (Array.isArray(raw)) {
          list = raw as ZnodeProgressNotification[];
        } else if (raw && typeof raw === 'object') {
          const r = raw as Record<string, unknown>;
          // Try known Znode response keys
          const candidate =
            r['ProgressNotifications'] ??
            r['progressNotifications'] ??
            r['Data'] ??
            r['data'] ??
            r['Result'] ??
            r['result'];
          if (Array.isArray(candidate)) {
            list = candidate as ZnodeProgressNotification[];
          }
        }

        if (!list.length) {
          noDataPollCount++;
          if (noDataPollCount % 5 === 0) {
            addLog('info', 'Waiting for publish progress notifications from server...');
          }
        } else {
          console.debug('[Progress poll] notifications:', list.length, list.map(n => ({ id: n.PublishProgressNotifierEntityId, type: n.JobType, pct: n.ProgressMark, done: n.IsCompleted, failed: n.IsFailed })));
          noDataPollCount = 0;
        }

        // ── Match priority:
        //   0. Previously tracked server JobId
        //   1. Exact VersionId match
        //   2. JobType loose match (active)
        //   3. Most recent active notification
        let match: ZnodeProgressNotification | undefined;

        if (trackedServerJobId) {
          match = list.find(n => String(n.JobId) === trackedServerJobId);
        }

        if (!match && versionId) {
          match = list.find(n => n.VersionId === versionId);
        }

        if (!match) {
          const typeStr = jobType.toUpperCase();
          match = list.find(n =>
            !n.IsCompleted && !n.IsFailed &&
            (n.JobType || '').toUpperCase().includes(typeStr)
          );
        }

        if (!match) {
          // Fallback: most recent active notification regardless of type
          const active = list.filter(n => !n.IsCompleted && !n.IsFailed);
          if (active.length) {
            match = active[active.length - 1]; // last = most recent
          }
        }

        if (match) {
          trackedServerJobId = String(match.JobId || trackedServerJobId || '');
          setCurrentJob(prev => {
            if (!prev) return null;
            const update = mapNotificationToJobUpdate(match!, prev);
            const next = { ...prev, ...update, lastProgressAt: Date.now() };
            if (next.status === 'completed' || next.status === 'failed') {
              stopAllTimers();
            }
            return next;
          });
          return;
        }
      } catch (err) {
        console.warn('[Progress poll] failed:', err);
      }
    }, 3_000);
  }, [stopAllTimers, addLog]);

  // ── Simulated progress for synchronous-ish operations (Store / CMS) ─────────
  const runSimulatedProgress = useCallback((
    stages: typeof catalogStages,
    onComplete: () => Promise<void>,
  ) => {
    let stageIdx = 0;
    let percent = stages[0]?.maxPercent ?? 10;

    simIntervalRef.current = setInterval(() => {
      percent = Math.min(percent + Math.floor(Math.random() * 8) + 3, stages[stageIdx]?.maxPercent ?? 90);

      if (stageIdx < stages.length - 1 && percent >= stages[stageIdx].maxPercent) {
        stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      }

      const { stage, message } = stages[Math.min(stageIdx, stages.length - 1)];
      setCurrentJob(prev => {
        if (!prev || prev.status === 'completed' || prev.status === 'failed') return prev;
        return { ...prev, status: 'in_progress', lastProgressAt: Date.now(), progress: { stage, percent: Math.min(percent, 90), message } };
      });
    }, 1_500);

    // Fire the real API call and resolve/fail the job
    onComplete();
  }, []);

  // ─────────────────────────────────────────────────────────────────────────────
  // startPublish
  // ─────────────────────────────────────────────────────────────────────────────
  const startPublish = useCallback((
    type: PublishType,
    targetId: string,
    targetName?: string,
    options?: PublishOptions,
  ) => {
    stopAllTimers();
    jobStartedAtRef.current = Date.now();

    const stuckSec = options?.stuckTimeoutSec ?? DEFAULT_STUCK_SEC;
    const maxRetries = options?.maxRetries ?? DEFAULT_MAX_RETRIES;

    const job: PublishJob = {
      id: generateId(),
      type,
      status: 'queued',
      targetId,
      targetName: targetName || targetId,
      startTime: new Date().toISOString(),
      progress: { stage: 'Queued', percent: 0, message: 'Waiting to start...' },
      logs: [{ timestamp: new Date().toISOString(), level: 'info', message: `${type.charAt(0).toUpperCase() + type.slice(1)} publish job queued` }],
      lastProgressAt: Date.now(),
      retryCount: 0,
      maxRetries,
      options,
    };
    setCurrentJob(job);

    // Store the retry closure so the watchdog can re-trigger it
    retryFnRef.current = () => startPublish(type, targetId, targetName, options);

    startStuckWatchdog(stuckSec);

    // ── CATALOG ──────────────────────────────────────────────────────────────
    if (type === 'catalog') {
      const revision = options?.revisionType === 'PreviewOnly' ? 'Preview' : 'Production';
      const isDraft = options?.publishDraftOnly ? 'true' : 'false';

      setTimeout(() => {
        setCurrentJob(prev => prev
          ? { ...prev, status: 'in_progress', progress: { stage: 'Initiating Catalog Publish', percent: 5, message: 'Sending publish request to Znode API...' } }
          : null);

        apiClient.get<unknown>(`/Catalog/Publish/${targetId}/${revision}/${isDraft}`)
          .then((response: unknown) => {
            const resp = response as Record<string, unknown> | null;
            const versionId: number | undefined =
              (resp?.VersionId as number) || (resp?.CatalogVersionId as number) || undefined;

            addLog('info', `Catalog publish initiated — revision: ${revision}, draft-only: ${isDraft}`);
            addLog('info', `Polling for real-time progress...`);

            setCurrentJob(prev => prev
              ? { ...prev, status: 'in_progress', progress: { stage: 'Initializing Catalog Publish', percent: 8, message: 'Publish request accepted, tracking progress...' } }
              : null);

            // Poll the progress notifier for real-time updates
            startProgressPolling('CATALOG', versionId);
          })
          .catch(err => {
            const msg = err instanceof Error ? err.message : 'Unknown error';
            addLog('error', 'Failed to initiate catalog publish', msg);
            setCurrentJob(prev => prev
              ? { ...prev, status: 'failed', endTime: new Date().toISOString(), error: { message: msg, stage: 'Initiation', correlationId: generateId(), errorType: classifyError(msg) } }
              : null);
          });
      }, 400);
    }

    // ── STORE ─────────────────────────────────────────────────────────────────
    else if (type === 'store') {
      // Use the numeric PortalId from options; fall back to targetId
      const portalId = options?.portalId || targetId;
      const body = {
        TargetPublishState: options?.targetPublishState || 'Production',
        PublishContent: options?.publishContent || 'All',
        TakeFromDraftFirst: options?.takeFromDraftFirst ?? false,
      };

      addLog('info', `Store publish started — state: ${body.TargetPublishState}, content: ${body.PublishContent}, draft-first: ${body.TakeFromDraftFirst}`);

      runSimulatedProgress(storeStages, async () => {
        try {
          const response = await apiClient.post<unknown>(`/v2/BStores/${portalId}/Publish`, body);
          const resp = response as Record<string, unknown> | null;
          const isSuccess =
            resp?.IsSuccess !== undefined ? !!resp.IsSuccess
            : resp?.isSuccess !== undefined ? !!resp.isSuccess
            : resp?.Status !== undefined ? !!resp.Status
            : true; // if response shape is unknown, assume success

          stopAllTimers();
          if (isSuccess) {
            addLog('success', `Store published successfully (${body.TargetPublishState})`);
            setCurrentJob(prev => prev
              ? { ...prev, status: 'completed', endTime: new Date().toISOString(), progress: { stage: 'Completed', percent: 100, message: 'Store publish completed successfully' } }
              : null);
          } else {
            throw new Error((resp?.ErrorMessage as string) || 'Store publish returned a failure response');
          }
        } catch (err) {
          stopAllTimers();
          const msg = err instanceof Error ? err.message : 'Unknown error';
          addLog('error', 'Store publish failed', msg);
          setCurrentJob(prev => prev
            ? { ...prev, status: 'failed', endTime: new Date().toISOString(), error: { message: msg, stage: 'Store Publish', correlationId: generateId(), errorType: classifyError(msg) } }
            : null);
        }
      });
    }

    // ── CMS ───────────────────────────────────────────────────────────────────
    else if (type === 'cms') {
      const portalId = options?.portalId || targetId;
      const targetState = options?.targetPublishState || 'Production';
      const content = options?.publishContent || 'All';
      const draftFirst = options?.takeFromDraftFirst ? 'true' : 'false';

      addLog('info', `CMS publish started — portal: ${portalId}, state: ${targetState}, content: ${content}, draft-first: ${draftFirst}`);

      runSimulatedProgress(cmsStages, async () => {
        try {
          const response = await apiClient.get<unknown>(
            `/WebSite/PublishWithPreview/${portalId}/${targetState}/${content}/${draftFirst}`,
          );
          // Response can be `true` (bool) or `{ IsSuccess: true }` depending on API version
          const isSuccess =
            response === true ||
            response === 'true' ||
            (response !== null && typeof response === 'object' && (response as Record<string, unknown>)?.IsSuccess !== false);

          stopAllTimers();
          if (isSuccess) {
            addLog('success', `CMS published successfully (${targetState})`);
            setCurrentJob(prev => prev
              ? { ...prev, status: 'completed', endTime: new Date().toISOString(), progress: { stage: 'Completed', percent: 100, message: 'CMS publish completed successfully' } }
              : null);
          } else {
            const resp = response as Record<string, unknown>;
            throw new Error((resp?.ErrorMessage as string) || 'CMS publish returned a failure response');
          }
        } catch (err) {
          stopAllTimers();
          const msg = err instanceof Error ? err.message : 'Unknown error';
          addLog('error', 'CMS publish failed', msg);
          setCurrentJob(prev => prev
            ? { ...prev, status: 'failed', endTime: new Date().toISOString(), error: { message: msg, stage: 'CMS Publish', correlationId: generateId(), errorType: classifyError(msg) } }
            : null);
        }
      });
    }
  }, [addLog, startProgressPolling, runSimulatedProgress, stopAllTimers, startStuckWatchdog]);

  // ─────────────────────────────────────────────────────────────────────────────
  // cancelPublish
  // ─────────────────────────────────────────────────────────────────────────────
  const cancelPublish = useCallback(() => {
    stopAllTimers();
    // Best-effort: ask the queue manager to clear pending tasks (fire-and-forget)
    apiClient.delete('/api/v1/publish/clear?userid=3').catch(() => {/* ignore */});

    setCurrentJob(prev => {
      if (!prev) return null;
      return {
        ...prev,
        status: 'failed',
        endTime: new Date().toISOString(),
        error: { message: 'Publish cancelled by user', stage: prev.progress.stage, correlationId: `CAN-${generateId().toUpperCase()}` },
        logs: [...prev.logs, { timestamp: new Date().toISOString(), level: 'warning', message: 'Publish cancelled by user' }],
      };
    });
  }, [stopAllTimers]);

  // ─────────────────────────────────────────────────────────────────────────────
  // resetJob – go back to the publish form
  // ─────────────────────────────────────────────────────────────────────────────
  const resetJob = useCallback(() => {
    stopAllTimers();
    setCurrentJob(null);
    jobStartedAtRef.current = 0;
  }, [stopAllTimers]);

  return { currentJob, startPublish, cancelPublish, resetJob };
}
