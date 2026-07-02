import { useState, useEffect, useCallback } from 'react';
import { bffClient, BffConfiguration } from '@/lib/bff-client';

export interface ConfigurationState {
  config: BffConfiguration | null;
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  lastFetched: Date | null;
}

export function useConfiguration() {
  const [state, setState] = useState<ConfigurationState>({
    config: null,
    loading: false,
    error: null,
    isConnected: false,
    lastFetched: null,
  });

  const fetch = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await bffClient.get<{ data: BffConfiguration }>('/api/configuration');
      setState({
        config: result.data,
        loading: false,
        error: null,
        isConnected: true,
        lastFetched: new Date(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load configuration';
      setState(prev => ({
        ...prev,
        loading: false,
        isConnected: false,
        error: `Cannot reach BFF API: ${msg}. Ensure ZnodePublishUtility.API is running at ${import.meta.env.VITE_BFF_URL || 'http://localhost:5100'}.`,
      }));
    }
  }, []);

  useEffect(() => { fetch(); }, []);// eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, refresh: fetch };
}
