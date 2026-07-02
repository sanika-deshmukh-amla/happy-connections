import { useState, useCallback, useEffect } from 'react';
import { bffClient, BffActivityLog, BffActivityLogStats } from '@/lib/bff-client';

export interface ActivityLogFilter {
  level?: string;
  source?: string;
  action?: string;
  jobId?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface ActivityLogsState {
  logs: BffActivityLog[];
  total: number;
  totalPages: number;
  stats: BffActivityLogStats | null;
  loading: boolean;
  statsLoading: boolean;
  error: string | null;
  filter: ActivityLogFilter;
  isConnected: boolean;
}

const DEFAULT_FILTER: ActivityLogFilter = {
  page: 1,
  pageSize: 50,
};

const EMPTY_STATS: BffActivityLogStats = {
  totalLogs: 0,
  errorCount: 0,
  warningCount: 0,
  infoCount: 0,
  successCount: 0,
  publishStartedToday: 0,
  publishCompletedToday: 0,
  publishFailedToday: 0,
  bySource: {},
};

export function useActivityLogs(autoRefreshSec = 30) {
  const [state, setState] = useState<ActivityLogsState>({
    logs: [],
    total: 0,
    totalPages: 0,
    stats: null,
    loading: false,
    statsLoading: false,
    error: null,
    filter: DEFAULT_FILTER,
    isConnected: false,
  });

  const fetchLogs = useCallback(async (filter: ActivityLogFilter) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const params = Object.fromEntries(
        Object.entries(filter).filter(([, v]) => v !== undefined && v !== ''),
      ) as Record<string, string | number | boolean>;

      const result = await bffClient.get<{
        success: boolean;
        data: BffActivityLog[];
        total: number;
        totalPages: number;
      }>('/api/activity-logs', params);

      setState(prev => ({
        ...prev,
        logs: result.data ?? [],
        total: result.total ?? 0,
        totalPages: result.totalPages ?? 0,
        loading: false,
        isConnected: true,
        error: null,
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load activity logs';
      setState(prev => ({
        ...prev,
        loading: false,
        isConnected: false,
        error: `BFF not reachable: ${msg}`,
        logs: [],
      }));
    }
  }, []);

  const fetchStats = useCallback(async () => {
    setState(prev => ({ ...prev, statsLoading: true }));
    try {
      const result = await bffClient.get<{ data: BffActivityLogStats }>('/api/activity-logs/stats');
      setState(prev => ({
        ...prev,
        stats: result.data ?? EMPTY_STATS,
        statsLoading: false,
      }));
    } catch {
      setState(prev => ({
        ...prev,
        stats: EMPTY_STATS,
        statsLoading: false,
      }));
    }
  }, []);

  const setFilter = useCallback((partial: Partial<ActivityLogFilter>) => {
    setState(prev => {
      const next = { ...prev.filter, ...partial, page: 1 };
      if (partial.page !== undefined) next.page = partial.page;
      fetchLogs(next);
      return { ...prev, filter: next };
    });
  }, [fetchLogs]);

  const setPage = useCallback((page: number) => {
    setFilter({ page });
  }, [setFilter]);

  const refresh = useCallback(() => {
    fetchLogs(state.filter);
    fetchStats();
  }, [fetchLogs, fetchStats, state.filter]);

  // Initial load + auto-refresh
  useEffect(() => {
    fetchLogs(DEFAULT_FILTER);
    fetchStats();
  }, []);// eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (autoRefreshSec <= 0) return;
    const id = setInterval(() => fetchLogs(state.filter), autoRefreshSec * 1000);
    return () => clearInterval(id);
  }, [autoRefreshSec, fetchLogs, state.filter]);

  return {
    ...state,
    setFilter,
    setPage,
    refresh,
  };
}
