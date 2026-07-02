import { useState, useEffect, useRef } from 'react';
import { bffClient, BffPublishSummary } from '@/lib/bff-client';

export interface UsePublishSummaryReturn {
  summary: BffPublishSummary | null;
  loading: boolean;
  error: string | null;
  /** true when BFF responded (even if health service unavailable) */
  isConnected: boolean;
  refresh: () => void;
}

const DEFAULT_ENV = 'aks-z10-st'; // Stage kubeconfig — initial environment

export function usePublishSummary(
  catalogId: string | null,
  productCount: number,
  env: string = DEFAULT_ENV,
): UsePublishSummaryReturn {
  const [summary, setSummary] = useState<BffPublishSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetch = () => {
    if (!catalogId) {
      setSummary(null);
      setLoading(false);
      setError(null);
      return;
    }

    // Cancel any in-flight request for a previous catalog
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    bffClient
      .get<BffPublishSummary>(
        `/api/elasticsearch/publish-summary/${encodeURIComponent(env)}/${encodeURIComponent(catalogId)}`,
        { productCount },
      )
      .then(data => {
        setSummary(data);
        setIsConnected(true);
        setError(null);
      })
      .catch(err => {
        if (err?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Failed to load publish summary');
        setIsConnected(false);
        // Build a lightweight fallback so the UI is never empty
        setSummary(buildFallback(catalogId, env, productCount));
      })
      .finally(() => setLoading(false));
  };

  // Fetch whenever catalogId or productCount changes
  useEffect(() => {
    fetch();
    return () => abortRef.current?.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogId, productCount, env]);

  return { summary, loading, error, isConnected, refresh: fetch };
}

// ── Offline fallback — calculated estimates only ─────────────────────────────

function buildFallback(catalogId: string, env: string, productCount: number): BffPublishSummary {
  const indexSizeGb = (productCount / 40_000) * 4;
  const estMin = Math.ceil(productCount / 2_000) + 3;
  const shards = Math.max(1, Math.ceil(indexSizeGb / 30));
  const jvmGb = Math.min(Math.ceil(indexSizeGb * 1.5), 30);
  const storageGb = indexSizeGb * 2 * 1.2;

  const fmt = (gb: number) => gb >= 1 ? `${gb.toFixed(2)} GB` : `${(gb * 1024).toFixed(1)} MB`;

  return {
    catalogId,
    environment: env,
    productCount,
    operations: ['Catalog data sync', 'Elasticsearch index build', 'Preview & Production revision'],
    estimatedMinutes: estMin,
    estimatedDuration: estMin < 60 ? `~${estMin} min` : `~${Math.floor(estMin / 60)}h ${estMin % 60}min`,
    durationBasis: 'Estimated (BFF offline) — based on 2 000 products/min',
    indexFound: false,
    indexName: '',
    indexSize: '—',
    indexSizeGb: 0,
    indexDocCount: 0,
    indexShards: 0,
    indexReplicas: 0,
    indexHealth: 'unknown',
    estimatedNewSizeGb: indexSizeGb,
    estimatedNewSize: fmt(indexSizeGb),
    estimatedGrowthGb: indexSizeGb,
    estimatedGrowth: fmt(indexSizeGb),
    allIndices: [],
    clusterStatus: 'unknown',
    clusterNodes: 0,
    activeShards: 0,
    unassignedShards: 0,
    nodeStats: { available: false, nodeCount: 0, totalHeapMaxMb: 0, totalHeapUsedMb: 0, heapUsagePercent: 0, totalRamMb: 0, totalDiskGb: 0, availableDiskGb: 0 },
    esK8sResources: [],
    recommended: {
      shards,
      replicas: 1,
      jvmHeapGb: jvmGb,
      jvmHeap: `${jvmGb} GB`,
      storageGb,
      storage: fmt(storageGb),
      minNodes: 3,
      reasoning: `Index ~${fmt(indexSizeGb)} | ${shards} shard(s) × 30 GB limit | JVM capped at 30 GB`,
    },
  };
}
