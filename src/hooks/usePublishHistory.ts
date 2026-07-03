import { useState, useEffect, useCallback } from 'react';
import { PublishHistory, PublishType, PublishStatus } from '@/types/publish';

interface UsePublishHistoryResult {
  history: PublishHistory[];
  loading: boolean;
  error: string | null;
  successfulToday: number;
  failedToday: number;
  refresh: () => void;
}

const HARD_CODED_CATALOG_IDS: string[] = ['5', '7', '6', '8', '9'];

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

function deriveStatusFromMessage(message: string): PublishStatus {
  const m = (message || '').toLowerCase();
  if (m.includes('fail') || m.includes('error') || m.includes('exception')) return 'failed';
  return 'completed';
}

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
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

        const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
        const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
        const headers: Record<string, string> = {
          Accept: 'text/plain',
          'Content-Type': 'application/json',
          'Znode-UserId': '3',
        };
        if (API_AUTH_TOKEN) {
          headers.Authorization = `Basic ${API_AUTH_TOKEN}`;
          headers.Token = API_AUTH_TOKEN;
        }

        const catalogTargets = HARD_CODED_CATALOG_IDS;

        const mapped: PublishHistory[] = [];
        const seen = new Set<string>();

        for (const catalogId of catalogTargets) {
          const query = new URLSearchParams({
            additionalProp1: 'string',
            additionalProp2: 'string',
            additionalProp3: 'string',
          });

          const filters = [
            {
              Item1: 'PimCatalogId',
              Item2: 'eq',
              Item3: catalogId,
              FilterName: 'PimCatalogId',
              FilterOperator: 'eq',
              FilterValue: catalogId,
            },
          ];
          const filtersJson = JSON.stringify(filters);
          query.set('filters', filtersJson);
          query.set('filterCollection', filtersJson);

          const endpoint = `/Catalog/GetCatalogPublishStatus?${query.toString()}`;
          const response = await fetch(`${API_BASE_URL}${endpoint}`, { method: 'GET', headers });
          if (!response.ok) {
            throw new Error(`API Error ${response.status}: ${response.statusText}`);
          }

          const rawText = await response.text();
          let data: unknown;
          try {
            data = JSON.parse(rawText);
          } catch {
            data = rawText;
          }

          const payload = toRecord(data);
          const raw: unknown[] = Array.isArray(data)
            ? (data as unknown[])
            : ((toRecord(payload.PublishCatalogLogs).PublishCatalogLogList as unknown[]) ||
              (payload.PublishCatalogLogList as unknown[]) ||
              (payload.PublishHistory as unknown[]) ||
              (payload.PublishHistoryList as unknown[]) ||
              (payload.List as unknown[]) ||
              []);

          (raw as Record<string, unknown>[]).forEach((item, idx) => {
            const uniqueKey = String(item.PublishCatalogLogId || item.PublishProgressNotifierEntityId || item.JobId || idx);
            if (seen.has(uniqueKey)) return;
            seen.add(uniqueKey);

            const startTime = String(item.CreatedDate || item.StartedDate || item.StartTime || item.LogCreatedDate || item.LogDateTime || new Date().toISOString());
            const endTime = item.ModifiedDate || item.EndTime || item.CompletedDate || item.LogCreatedDate || item.LogDateTime
              ? String(item.ModifiedDate || item.EndTime || item.CompletedDate || item.LogCreatedDate || item.LogDateTime)
              : undefined;

            const derivedStatus = (item.IsFailed !== undefined || item.IsCompleted !== undefined)
              ? deriveStatus(!!item.IsCompleted, !!item.IsFailed)
              : deriveStatusFromMessage(String(item.PublishStatus || item.LogMessage || ''));

            const message = String(item.ExceptionMessage || item.PublishStatus || item.LogMessage || '');
            const processedRecords = Number(item.PublishProductCount || item.ProcessedRecords || 0);
            const categoryCount = Number(item.PublishCategoryCount || 0);
            const totalRecords = Number(item.TotalRecords || item.ProductCount || (processedRecords + categoryCount));
            const targetName = String(
              item.CatalogName ||
              item.JobName ||
              item.EntityName ||
              (item.PimCatalogId ? `Catalog ${String(item.PimCatalogId)}` : 'Unknown Catalog')
            );

            mapped.push({
              id: uniqueKey,
              type: deriveType(String(item.JobType || item.EntityName || item.SourcePublishState || 'CATALOG')),
              targetName,
              username: String(item.UserName || item.StartedByFriendlyName || item.CreatedByName || ''),
              status: derivedStatus,
              startTime,
              endTime: endTime || startTime,
              duration: formatDuration(startTime, endTime),
              error: derivedStatus === 'failed' && message
                ? {
                    message,
                    stage: targetName,
                    correlationId: String(item.JobId || ''),
                  }
                : undefined,
              logs: [],
              details: {
                totalRecords,
                processedRecords,
                failedRecords: Number(item.FailedRecords || 0),
              },
              rawData: {
                ...item,
                RequestedPimCatalogId: catalogId,
              },
            });
          });
        }

        mapped.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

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
