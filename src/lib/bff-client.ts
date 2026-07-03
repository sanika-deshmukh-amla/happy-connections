/**
 * BFF API Client — ZnodePublishUtility.API
 *
 * Used for:
 *   - Activity log persistence (POST /api/activity-logs)
 *   - Publish log persistence  (POST /api/publish-logs/bulk)
 *   - Configuration display    (GET  /api/configuration)
 *   - System health proxy      (GET  /api/system-health/pods/{env})
 *   - Publish history (MongoDB)(GET  /api/publishhistory)
 */

const BFF_BASE_URL = import.meta.env.VITE_BFF_URL || 'http://localhost:5100';

function buildBffHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
}

export const bffClient = {
  async get<T>(path: string, params?: Record<string, string | number | boolean | undefined>): Promise<T> {
    let url = `${BFF_BASE_URL}${path}`;
    if (params) {
      const valid = Object.fromEntries(
        Object.entries(params)
          .filter(([, v]) => v !== undefined && v !== null && v !== '')
          .map(([k, v]) => [k, String(v)]),
      );
      if (Object.keys(valid).length > 0) {
        url += `?${new URLSearchParams(valid).toString()}`;
      }
    }
    const response = await fetch(url, { method: 'GET', headers: buildBffHeaders() });
    if (!response.ok) throw new Error(`BFF Error ${response.status}: ${response.statusText}`);
    return response.json() as Promise<T>;
  },

  async post<T>(path: string, body: unknown): Promise<T> {
    const response = await fetch(`${BFF_BASE_URL}${path}`, {
      method: 'POST',
      headers: buildBffHeaders(),
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`BFF Error ${response.status}: ${response.statusText}`);
    return response.json() as Promise<T>;
  },

  /** Fire-and-forget: POST without awaiting, errors are silently swallowed */
  fireAndForget(path: string, body: unknown): void {
    fetch(`${BFF_BASE_URL}${path}`, {
      method: 'POST',
      headers: buildBffHeaders(),
      body: JSON.stringify(body),
    }).catch(() => { /* intentionally silent */ });
  },
};

// ── Typed wrappers ─────────────────────────────────────────────────────────────

export interface BffActivityLog {
  id: string;
  timestamp: string;
  level: string;
  source: string;
  action: string;
  message: string;
  details?: string;
  jobId?: string;
  targetName?: string;
  targetId?: string;
  durationMs?: number;
  errorMessage?: string;
  correlationId?: string;
  metadata?: Record<string, string>;
}

export interface BffActivityLogStats {
  totalLogs: number;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  successCount: number;
  publishStartedToday: number;
  publishCompletedToday: number;
  publishFailedToday: number;
  bySource: Record<string, number>;
  lastActivity?: string;
}

export interface BffPublishLog {
  id: string;
  jobId: string;
  timestamp: string;
  level: string;
  message: string;
  details?: string;
}

export interface BffConfiguration {
  environment: string;
  server: {
    machineName: string;
    osVersion: string;
    processorCount: number;
    runtime: string;
    workingSetMb: number;
  };
  mongodb: {
    connectionString: string;
    databaseName: string;
    isConfigured: boolean;
  };
  znodeApi: {
    baseUrl: string;
    userId: string;
    hasAuthToken: boolean;
    tokenPreview: string;
  };
  healthService: {
    baseUrl: string;
    isConfigured: boolean;
  };
  publishApi: {
    baseUrl: string;
    isConfigured: boolean;
  };
  cors: {
    allowedOrigins: string[];
  };
  logging: {
    defaultLevel: string;
    aspNetCoreLevel: string;
  };
  features: {
    mongoDbEnabled: boolean;
    healthServiceEnabled: boolean;
    publishApiEnabled: boolean;
  };
}

export interface BffPodHealth {
  name: string;
  status: string;
  ipAddress: string;
  nodeName: string;
  restartCount: number;
  ageDays: number;
  totalContainers: number;
  readyContainers: number;
  containerReason: string;
  cpu: string;
  memory: string;
  cpuCores: number;
  memoryMi: number;
  category: string; // database | elastic | publish | other
}

export interface BffPodsResponse {
  environment: string;
  lastRefreshed: string;
  summary: {
    total: number;
    running: number;
    degraded: number;
    failed: number;
    pending: number;
  };
  pods: BffPodHealth[];
}

export interface BffElasticHealth {
  clusterName?: string;
  status?: string; // green | yellow | red
  numberOfNodes?: number;
  numberOfDataNodes?: number;
  activePrimaryShards?: number;
  activeShards?: number;
  unassignedShards?: number;
}

// ── Elasticsearch configuration discovery (GET /api/elasticsearch/configuration) ─

export interface BffElasticsearchConfiguration {
  clusterName: string;
  version: string;
  status: string; // green | yellow | red
  nodeCount: number;
  activeShardCount: number;
  heapUsedBytes: number;
  heapMaxBytes: number;
  heapUsedPercent: number;
}

// ── Index information (GET /api/elasticsearch/index-mapping/{indexName}) ────────
// Fetched directly from Elasticsearch (_cat/indices + _mapping), not via the
// Kubernetes-exec HealthService proxy used by /api/elasticsearch/publish-summary.

export interface BffIndexInformation {
  indexName: string;
  health: string;
  status: string;
  documentCount: number;
  indexSizeBytes: number;
  indexSize: string;
  mapping: Record<string, unknown>;
}

export interface BffEnvironment {
  name: string;
  displayName?: string;
  description?: string;
}

// ── Elasticsearch publish-summary types ───────────────────────────────────────

export interface BffEsIndex {
  indexName: string;
  status: string;
  health: string;
  documentCount: number;
  shardCount: number;
  replicaCount: number;
  indexSize: string;
  indexSizeGb: number;
}

export interface BffEsNodeStats {
  available: boolean;
  nodeCount: number;
  totalHeapMaxMb: number;
  totalHeapUsedMb: number;
  heapUsagePercent: number;
  totalRamMb: number;
  totalDiskGb: number;
  availableDiskGb: number;
}

export interface BffEsK8sResource {
  podName: string;
  cpuRequest: string;
  cpuLimit: string;
  memoryRequest: string;
  memoryLimit: string;
}

export interface BffRecommendedEsConfig {
  shards: number;
  replicas: number;
  jvmHeap: string;
  jvmHeapGb: number;
  storage: string;
  storageGb: number;
  minNodes: number;
  reasoning: string;
}

export interface BffPublishSummary {
  catalogId: string;
  environment: string;
  productCount: number;
  operations: string[];

  estimatedMinutes: number;
  estimatedDuration: string;
  durationBasis: string;

  indexFound: boolean;
  indexName: string;
  indexSize: string;
  indexSizeGb: number;
  indexDocCount: number;
  indexShards: number;
  indexReplicas: number;
  indexHealth: string;

  estimatedNewSizeGb: number;
  estimatedNewSize: string;
  estimatedGrowthGb: number;
  estimatedGrowth: string;

  allIndices: BffEsIndex[];

  clusterStatus: string;
  clusterNodes: number;
  activeShards: number;
  unassignedShards: number;

  nodeStats: BffEsNodeStats;
  esK8sResources: BffEsK8sResource[];
  recommended: BffRecommendedEsConfig;
}

// ── Activity log helpers ───────────────────────────────────────────────────────

export function logActivity(
  source: string,
  action: string,
  message: string,
  extra?: Partial<Omit<BffActivityLog, 'id' | 'timestamp' | 'source' | 'action' | 'message'>>,
): void {
  bffClient.fireAndForget('/api/activity-logs', {
    level: extra?.level ?? 'info',
    source,
    action,
    message,
    ...extra,
  });
}
