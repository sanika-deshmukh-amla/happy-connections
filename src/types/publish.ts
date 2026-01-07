export type PublishType = 'catalog' | 'store' | 'cms';

export type PublishStatus = 'idle' | 'queued' | 'in_progress' | 'completed' | 'failed';

export interface Catalog {
  id: string;
  name: string;
  productCount: number;
  lastPublished?: string;
}

export interface Store {
  id: string;
  name: string;
  domain: string;
  lastPublished?: string;
}

export interface Portal {
  id: string;
  name: string;
  storeId: string;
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
  };
}

export interface PublishLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error' | 'success';
  message: string;
  details?: string;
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
  error?: {
    message: string;
    stage: string;
    correlationId: string;
  };
}

export interface PublishHistory {
  id: string;
  type: PublishType;
  targetName: string;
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
  };
}
