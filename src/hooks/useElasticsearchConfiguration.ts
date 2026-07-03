import { useState, useEffect, useCallback } from 'react';
import { bffClient, BffElasticsearchConfiguration } from '@/lib/bff-client';

export interface ElasticsearchConfigurationState {
  config: BffElasticsearchConfiguration | null;
  loading: boolean;
  error: string | null;
  isConnected: boolean;
  lastFetched: Date | null;
}

export function useElasticsearchConfiguration() {
  const [state, setState] = useState<ElasticsearchConfigurationState>({
    config: null,
    loading: false,
    error: null,
    isConnected: false,
    lastFetched: null,
  });

  const fetch = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const config = await bffClient.get<BffElasticsearchConfiguration>('/api/elasticsearch/configuration');
      setState({
        config,
        loading: false,
        error: null,
        isConnected: true,
        lastFetched: new Date(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load Elasticsearch configuration';
      setState(prev => ({
        ...prev,
        loading: false,
        isConnected: false,
        error: `Cannot reach Elasticsearch via the BFF: ${msg}.`,
      }));
    }
  }, []);

  useEffect(() => { fetch(); }, []);// eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, refresh: fetch };
}
