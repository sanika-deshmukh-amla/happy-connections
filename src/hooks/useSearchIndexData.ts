import { useEffect, useRef, useState } from 'react';

interface SearchIndexResponse {
  PortalIndex?: {
    IndexName?: string;
    CatalogIndexId?: number;
    PublishCatalogId?: number;
    RevisionType?: string;
    CreatedDate?: string;
    ModifiedDate?: string;
  } | null;
}

export interface SearchIndexData {
  indexName: string;
  catalogIndexId: number;
  publishCatalogId: number;
  revisionType: string;
  createdDate: string | null;
  modifiedDate: string | null;
}

interface UseSearchIndexDataResult {
  indexData: SearchIndexData | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useSearchIndexData(catalogId: string | null): UseSearchIndexDataResult {
  const [indexData, setIndexData] = useState<SearchIndexData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchIndexData = () => {
    if (!catalogId) {
      setIndexData(null);
      setError(null);
      setLoading(false);
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);
    const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
    const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
    const url = `${API_BASE_URL}/Search/GetSearchIndexData?${new URLSearchParams({
      filter: `publishcatalogid~eq~${catalogId}`,
    }).toString()}`;

    const headers: Record<string, string> = {
      Accept: 'text/plain',
      'Znode-UserId': '3',
    };
    if (API_AUTH_TOKEN) {
      headers.Authorization = `Basic ${API_AUTH_TOKEN}`;
      headers.Token = API_AUTH_TOKEN;
    }

    window.fetch(url, {
      method: 'GET',
      headers,
      signal: abortRef.current.signal,
    })
      .then(async response => {
        if (!response.ok) {
          throw new Error(`API Error ${response.status}: ${response.statusText}`);
        }

        const payloadText = await response.text();
        if (!payloadText) return null;

        try {
          return JSON.parse(payloadText) as SearchIndexResponse;
        } catch {
          throw new Error('Invalid Search index response payload');
        }
      })
      .then(raw => {
        const portalIndex = raw?.PortalIndex;
        if (!portalIndex || !portalIndex.IndexName) {
          setIndexData(null);
          return;
        }

        setIndexData({
          indexName: portalIndex.IndexName,
          catalogIndexId: Number(portalIndex.CatalogIndexId ?? 0),
          publishCatalogId: Number(portalIndex.PublishCatalogId ?? 0),
          revisionType: String(portalIndex.RevisionType ?? 'unknown'),
          createdDate: portalIndex.CreatedDate ?? null,
          modifiedDate: portalIndex.ModifiedDate ?? null,
        });
      })
      .catch(err => {
        if (err?.name === 'AbortError') return;
        setIndexData(null);
        setError(err instanceof Error ? err.message : 'Failed to load search index data');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchIndexData();
    return () => abortRef.current?.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogId]);

  return { indexData, loading, error, refresh: fetchIndexData };
}
