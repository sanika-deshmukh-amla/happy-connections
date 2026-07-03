import { useState, useEffect, useCallback, useRef } from 'react';
import { bffClient, BffIndexInformation } from '@/lib/bff-client';

export interface IndexInformationState {
  data: BffIndexInformation | null;
  loading: boolean;
  error: string | null;
}

export function useIndexInformation(indexName: string | null) {
  const [state, setState] = useState<IndexInformationState>({ data: null, loading: false, error: null });
  const requestIdRef = useRef(0);

  const fetch = useCallback(() => {
    if (!indexName) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    const requestId = ++requestIdRef.current;
    setState(prev => ({ ...prev, loading: true, error: null }));

    bffClient
      .get<BffIndexInformation>(`/api/elasticsearch/index-mapping/${encodeURIComponent(indexName)}`)
      .then(data => {
        if (requestIdRef.current !== requestId) return; // stale response for a since-changed index
        setState({ data, loading: false, error: null });
      })
      .catch(err => {
        if (requestIdRef.current !== requestId) return;
        setState({
          data: null,
          loading: false,
          error: err instanceof Error ? err.message : 'Failed to load index information',
        });
      });
  }, [indexName]);

  useEffect(() => { fetch(); }, [fetch]);

  return { ...state, refresh: fetch };
}
