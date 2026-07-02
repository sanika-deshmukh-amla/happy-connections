import { useState, useCallback, useEffect, useRef } from 'react';
import {
  bffClient,
  BffPodsResponse,
  BffElasticHealth,
  BffEnvironment,
  BffPodHealth,
} from '@/lib/bff-client';

export type HealthStatus = 'loading' | 'healthy' | 'degraded' | 'critical' | 'unknown' | 'unavailable';

export interface SystemHealthState {
  status: HealthStatus;
  environments: BffEnvironment[];
  selectedEnv: string;
  pods: BffPodsResponse | null;
  elasticHealth: BffElasticHealth | null;
  serviceAvailable: boolean;
  lastRefreshed: Date | null;
  error: string | null;
  loading: boolean;
}

function deriveOverallStatus(pods: BffPodsResponse | null): HealthStatus {
  if (!pods) return 'unknown';
  const { running, failed, degraded, total } = pods.summary;
  if (total === 0) return 'unknown';
  if (failed > 0) return 'critical';
  if (degraded > 0) return 'degraded';
  if (running === total) return 'healthy';
  return 'degraded';
}

export function useSystemHealth(autoRefreshSec = 0) {
  const [state, setState] = useState<SystemHealthState>({
    status: 'unknown',
    environments: [],
    selectedEnv: '',
    pods: null,
    elasticHealth: null,
    serviceAvailable: false,
    lastRefreshed: null,
    error: null,
    loading: false,
  });

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Check if health service is available
  const checkAvailability = useCallback(async () => {
    try {
      const result = await bffClient.get<{ available: boolean; message: string }>('/api/system-health/status');
      return result.available;
    } catch {
      return false;
    }
  }, []);

  // Load available environments
  const loadEnvironments = useCallback(async (): Promise<string[]> => {
    try {
      const envs = await bffClient.get<BffEnvironment[] | { data?: BffEnvironment[] }>('/api/system-health/environments');
      const list: BffEnvironment[] = Array.isArray(envs) ? envs : (envs as { data?: BffEnvironment[] }).data ?? [];
      return list.map(e => e.name ?? String(e));
    } catch {
      return [];
    }
  }, []);

  const refresh = useCallback(async (env?: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    const available = await checkAvailability();
    if (!available) {
      setState(prev => ({
        ...prev,
        loading: false,
        serviceAvailable: false,
        status: 'unavailable',
        error: 'Health service is not available. Ensure publish_health service is running and VITE_BFF_URL is configured.',
      }));
      return;
    }

    const envNames = await loadEnvironments();
    const targetEnv = env || state.selectedEnv || envNames[0] || '';

    if (!targetEnv) {
      setState(prev => ({
        ...prev,
        loading: false,
        serviceAvailable: true,
        environments: envNames.map(n => ({ name: n })),
        error: 'No Kubernetes environments found',
        status: 'unknown',
      }));
      return;
    }

    try {
      const [podsResult, elasticResult] = await Promise.allSettled([
        bffClient.get<BffPodsResponse>(`/api/system-health/pods/${encodeURIComponent(targetEnv)}`),
        bffClient.get<BffElasticHealth>(`/api/system-health/elastic/${encodeURIComponent(targetEnv)}`),
      ]);

      const pods = podsResult.status === 'fulfilled' ? podsResult.value : null;
      const elasticHealth = elasticResult.status === 'fulfilled' ? elasticResult.value : null;
      const status = deriveOverallStatus(pods);

      setState(prev => ({
        ...prev,
        loading: false,
        serviceAvailable: true,
        environments: envNames.map(n => ({ name: n })),
        selectedEnv: targetEnv,
        pods,
        elasticHealth,
        status,
        lastRefreshed: new Date(),
        error: pods === null ? 'Failed to load pod data' : null,
      }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        loading: false,
        serviceAvailable: true,
        error: err instanceof Error ? err.message : 'Failed to load health data',
        status: 'unknown',
      }));
    }
  }, [checkAvailability, loadEnvironments, state.selectedEnv]);

  const selectEnv = useCallback((env: string) => {
    setState(prev => ({ ...prev, selectedEnv: env }));
    refresh(env);
  }, [refresh]);

  // Auto-refresh
  useEffect(() => {
    if (autoRefreshSec > 0) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = setInterval(() => refresh(), autoRefreshSec * 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefreshSec, refresh]);

  // Helpers
  const podsByCategory = useCallback((category: string): BffPodHealth[] => {
    return (state.pods?.pods ?? []).filter(p => p.category === category);
  }, [state.pods]);

  return { ...state, refresh, selectEnv, podsByCategory };
}
