import { useState, useEffect, useCallback } from 'react';
import { PublishHistory, PublishType, PublishStatus } from '@/types/publish';
import { apiClient } from '@/lib/api-client';

interface UsePublishHistoryResult {
  history: PublishHistory[];
  loading: boolean;
  error: string | null;
  successfulToday: number;
  failedToday: number;
  refresh: () => void;
}

function deriveType(jobType: string): PublishType {
  const t = (jobType || '').toUpperCase();
  if (t.includes('STORE') || t.includes('PORTAL') || t.includes('BSTORE')) return 'store';
  if (t.includes('CMS') || t.includes('WEBSITE') || t.includes('WEB')) return 'cms';
  return 'catalog';
}

function deriveStatus(isCompleted: boolean, isFailed: boolean): PublishStatus {
  if (isFailed) return 'failed';
  if (isCompleted) return 'completed';
  return 'in_progress';
}

function formatDuration(startStr: string, endStr?: string): string {
  if (!endStr) return '-';
  const diffMs = new Date(endStr).getTime() - new Date(startStr).getTime();
  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  const minutes = Math.floor(diffSec / 60);
  const seconds = diffSec % 60;
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function usePublishHistory(): UsePublishHistoryResult {
  const [history, setHistory] = useState<PublishHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    let cancelled = false;

    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);

        let data = await apiClient.get<unknown>('/PublishHistory/List');

        if (typeof data === 'string') {
          data = JSON.parse(data);
        }

        // API may return array directly or wrapped in a key
        const raw: unknown[] = Array.isArray(data)
          ? (data as unknown[])
          : ((data as Record<string, unknown>)?.PublishHistoryList as unknown[]) ||
            ((data as Record<string, unknown>)?.List as unknown[]) ||
            [];

        const mapped: PublishHistory[] = (raw as Record<string, unknown>[]).map((item) => {
          const startTime = String(item.CreatedDate || item.StartedDate || item.StartTime || new Date().toISOString());
          const endTime = item.ModifiedDate || item.EndTime || item.CompletedDate
            ? String(item.ModifiedDate || item.EndTime || item.CompletedDate)
            : undefined;

          return {
            id: String(item.PublishProgressNotifierEntityId || item.JobId || Math.random()),
            type: deriveType(String(item.JobType || '')),
            targetName: String(item.JobName || item.CatalogName || item.StoreName || item.PortalName || 'Unknown'),
            status: deriveStatus(!!item.IsCompleted, !!item.IsFailed),
            startTime,
            endTime: endTime || startTime,
            duration: formatDuration(startTime, endTime),
            error: item.IsFailed && item.ExceptionMessage
              ? {
                  message: String(item.ExceptionMessage),
                  stage: String(item.JobName || 'Unknown'),
                  correlationId: String(item.JobId || ''),
                }
              : undefined,
            logs: [],
            details: {
              totalRecords: Number(item.TotalRecords || item.ProductCount || 0),
              processedRecords: Number(item.ProcessedRecords || 0),
            },
          };
        });

        if (!cancelled) {
          setHistory(mapped);
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Failed to fetch publish history';
          console.error('[usePublishHistory]', msg);
          setError(msg);
          setHistory([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchHistory();

    // Auto-refresh every 30 seconds
    const intervalId = setInterval(() => {
      fetchHistory();
    }, 30_000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [tick]);

  const today = history.filter(h => isToday(h.startTime));
  const successfulToday = today.filter(h => h.status === 'completed').length;
  const failedToday = today.filter(h => h.status === 'failed').length;

  return { history, loading, error, successfulToday, failedToday, refresh };
}
