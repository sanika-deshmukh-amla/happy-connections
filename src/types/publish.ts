export type PublishType = 'catalog' | 'store' | 'cms';

export type PublishStatus = 'idle' | 'queued' | 'in_progress' | 'completed' | 'failed' | 'cancelled' | 'retrying';

// ─── Core Publish Entities ────────────────────────────────────────────────────

export interface Catalog {
  id: string;
  name: string;
  productCount: number;
  lastPublished?: string;
}

export interface Store {
  PortalId: string;
  StoreCode: string;
  name: string;
  StoreName: string;
  lastPublished?: string;
}

export interface Portal {
  StoreCode: string;
  name: string;
  PortalId: string;
  storeName: string;
  lastPublished?: string;
}

export interface PublishProgress {
  stage: string;
  percent: number;
  message: string;
  details?: {
    totalProducts?: number;
    indexedProducts?: number;
    remainingProducts?: number;
    estimatedTime?: string;
    actualTime?: string;
    indexSizeBytes?: number;
  };
}

export interface PublishLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  details?: string;
}

export interface PublishOptions {
  revisionType?: 'ProductionAndPreview' | 'PreviewOnly';
  publishDraftOnly?: boolean;
  targetPublishState?: 'Production' | 'Preview';
  publishContent?: 'All' | 'CMS' | 'Theme';
  takeFromDraftFirst?: boolean;
  portalId?: string;
  /** Max retries on failure (default 2) */
  maxRetries?: number;
  /** Seconds of no progress before marking stuck (default 120) */
  stuckTimeoutSec?: number;
}

export interface PublishJob {
  id: string;
  type: PublishType;
  status: PublishStatus;
  targetId: string;
  targetName: string;
  startTime: string;
  endTime?: string;
  progress: PublishProgress;
  logs: PublishLog[];
  apiJobId?: string;
  retryCount?: number;
  maxRetries?: number;
  lastProgressAt?: number; // ms epoch – for stuck detection
  options?: PublishOptions;
  error?: {
    message: string;
    stage: string;
    correlationId: string;
    errorType?: 'elasticsearch' | 'memory' | 'timeout' | 'network' | 'process' | 'unknown';
    stackTrace?: string;
  };
}

export interface PublishHistory {
  id: string;
  type: PublishType;
  targetName: string;
  username?: string;
  status: PublishStatus;
  startTime: string;
  endTime: string;
  duration: string;
  error?: {
    message: string;
    stage: string;
    correlationId: string;
  };
  logs: PublishLog[];
  details?: {
    totalRecords: number;
    processedRecords: number;
    failedRecords?: number;
    durationMs?: number;
  };
  rawData?: Record<string, unknown>;
}

export interface ZnodeProgressNotification {
  PublishProgressNotifierEntityId: number;
  VersionId: number;
  JobId: string;
  JobName: string;
  ProgressMark: number;
  IsCompleted: boolean;
  IsFailed: boolean;
  ExceptionMessage?: string;
  StartedBy: number;
  StartedByFriendlyName: string;
  RemainingTimeEstimate?: number;
  JobType: string;
  CreatedDate: string;
  PayloadData?: Record<string, unknown>;
}

// ─── Pre-Publish Health ───────────────────────────────────────────────────────

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'unknown' | 'checking';

export interface ServiceHealth {
  name: string;
  status: HealthStatus;
  message: string;
  latencyMs?: number;
  checkedAt: string;
  details?: Record<string, unknown>;
}

export interface PrePublishHealth {
  overall: HealthStatus;
  checkedAt: string;
  services: {
    database: ServiceHealth;
    elasticsearch: ServiceHealth;
    publishApi: ServiceHealth;
    apiGateway: ServiceHealth;
  };
  canProceed: boolean;
  blockers: string[];
  warnings: string[];
}

// ─── AI Insights ─────────────────────────────────────────────────────────────

export interface AIPublishInsight {
  successProbability: number;       // 0-100
  estimatedDurationMin: number;
  estimatedDurationMax: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendations: string[];
  warnings: string[];
  configSuggestions: {
    label: string;
    current: string;
    suggested: string;
    reason: string;
  }[];
  basedOn: {
    historicalRuns: number;
    avgDurationMin: number;
    avgSuccessRate: number;
    lastRunStatus: PublishStatus | null;
  };
  generatedAt: string;
}

// ─── Job Queue ────────────────────────────────────────────────────────────────

export interface QueuedPublishRequest {
  id: string;
  type: PublishType;
  targetId: string;
  targetName: string;
  options?: PublishOptions;
  queuedAt: string;
}


export interface Catalog {
  id: string;
  name: string;
  productCount: number;
  lastPublished?: string;
}

export interface Store {
  PortalId: string; // numeric portal ID needed for Store Publish API
  StoreCode: string;
  name: string;
  StoreName: string;
  lastPublished?: string;
}

export interface Portal {
  StoreCode: string;
  name: string;
  PortalId: string;
  storeName: string;
  lastPublished?: string;
}

export interface PublishProgress {
  stage: string;
  percent: number;
  message: string;
  details?: {
    totalProducts?: number;
    indexedProducts?: number;
    remainingProducts?: number;
    estimatedTime?: string;
    actualTime?: string;
    indexSizeBytes?: number;
  };
}

export interface PublishLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  details?: string;
}

/** Options forwarded from publish forms to the publish hook */
export interface PublishOptions {
  revisionType?: 'ProductionAndPreview' | 'PreviewOnly';
  publishDraftOnly?: boolean;
  targetPublishState?: 'Production' | 'Preview';
  publishContent?: 'All' | 'CMS' | 'Theme';
  takeFromDraftFirst?: boolean;
  portalId?: string;
  maxRetries?: number;
  stuckTimeoutSec?: number;
}

export interface PublishJob {
  id: string;
  type: PublishType;
  status: PublishStatus;
  targetId: string;
  targetName: string;
  startTime: string;
  endTime?: string;
  progress: PublishProgress;
  logs: PublishLog[];
  apiJobId?: string;
  retryCount?: number;
  maxRetries?: number;
  lastProgressAt?: number;
  options?: PublishOptions;
  error?: {
    message: string;
    stage: string;
    correlationId: string;
    errorType?: 'elasticsearch' | 'memory' | 'timeout' | 'network' | 'process' | 'unknown';
    stackTrace?: string;
  };
}

export interface PublishHistory {
  id: string;
  type: PublishType;
  targetName: string;
  username?: string;
  status: PublishStatus;
  startTime: string;
  endTime: string;
  duration: string;
  error?: {
    message: string;
    stage: string;
    correlationId: string;
  };
  logs: PublishLog[];
  details?: {
    totalRecords: number;
    processedRecords: number;
    failedRecords?: number;
    durationMs?: number;
  };
  rawData?: Record<string, unknown>;
}

/** Shape of a single entry from GET /ProgressNotification/GetProgressNotifications */
export interface ZnodeProgressNotification {
  PublishProgressNotifierEntityId: number;
  VersionId: number;
  JobId: string; // UUID
  JobName: string;
  ProgressMark: number; // 0-100
  IsCompleted: boolean;
  IsFailed: boolean;
  ExceptionMessage?: string;
  StartedBy: number;
  StartedByFriendlyName: string;
  RemainingTimeEstimate?: number; // seconds
  JobType: string; // e.g. "CATALOG", "STORE", "CMS", "PRODUCT", "RECREATE"
  CreatedDate: string;
  PayloadData?: Record<string, unknown>;
}
