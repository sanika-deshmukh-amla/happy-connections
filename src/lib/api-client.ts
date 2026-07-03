/**
 * API Client – covers both the Znode API Gateway and (optionally)
 * the ZnodePublishUtility.API BFF layer.
 *
 * Configuration via env vars:
 *   VITE_API_URL              – Znode API Gateway base URL
 *   VITE_API_AUTH_TOKEN       – Basic-auth token for the gateway
 *   VITE_PUBLISH_API_URL      – znode10-publish-api base URL, reached through the same
 *                               gateway under the "utility" Ocelot key (…/utility)
 *   VITE_DEFAULT_ELASTIC_URL  – Elasticsearch URL required by znode10-publish-api payloads
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
export const PUBLISH_API_URL = import.meta.env.VITE_PUBLISH_API_URL || '';
export const DEFAULT_ELASTIC_URL = import.meta.env.VITE_DEFAULT_ELASTIC_URL || '';
/** Znode user id header used across the app — no auth/session system supplies a real one yet. */
export const ZNODE_USER_ID = 3;

function buildHeaders(contentType = 'application/json'): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Accept': 'application/json',
    'Znode-UserId': '3',
  };
  if (API_AUTH_TOKEN) {
    headers['Authorization'] = `Basic ${API_AUTH_TOKEN}`;
    headers['Token'] = API_AUTH_TOKEN;
  }
  return headers;
}

function parseResult<T>(result: unknown): T {
  if (result && typeof result === 'object') {
    const r = result as Record<string, unknown>;
    if (r.success === false) {
      throw new Error((r.message as string) || 'API returned unsuccessful response');
    }
    // Return .data if present, otherwise the full object
    return ((r.data !== undefined ? r.data : r) as T);
  }
  return result as T;
}

export const apiClient = {
  async get<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
    let url = `${API_BASE_URL}${endpoint}`;
    if (params) {
      const valid = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
      );
      if (Object.keys(valid).length > 0) {
        url += `?${new URLSearchParams(valid).toString()}`;
      }
    }
    try {
      const response = await fetch(url, { method: 'GET', headers: buildHeaders() });
      if (!response.ok) throw new Error(`API Error ${response.status}: ${response.statusText}`);
      const result = await response.json();
      return parseResult<T>(result);
    } catch (error) {
      console.error(`[API GET] ${endpoint}`, error);
      throw error;
    }
  },

  async post<T>(endpoint: string, body: unknown): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`API Error ${response.status}: ${response.statusText}`);
      const result = await response.json();
      return parseResult<T>(result);
    } catch (error) {
      console.error(`[API POST] ${endpoint}`, error);
      throw error;
    }
  },

  async delete<T>(endpoint: string): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    try {
      const response = await fetch(url, { method: 'DELETE', headers: buildHeaders() });
      if (!response.ok) throw new Error(`API Error ${response.status}: ${response.statusText}`);
      const result = await response.json();
      return parseResult<T>(result);
    } catch (error) {
      console.error(`[API DELETE] ${endpoint}`, error);
      throw error;
    }
  },

  /** Download logs from znode10-publish-api as a CSV Blob (GET /api/v1/publish/logs/download) */
  async downloadPublishLogs(jobId: string, date?: string): Promise<Blob | null> {
    if (!PUBLISH_API_URL) return null;
    try {
      const params = new URLSearchParams({ uuid: jobId });
      if (date) params.set('date', date);
      const url = `${PUBLISH_API_URL}/api/v1/publish/logs/download?${params.toString()}`;
      const response = await fetch(url, { method: 'GET', headers: buildHeaders() });
      if (!response.ok) return null;
      return response.blob();
    } catch {
      return null;
    }
  },
};

// ── znode10-publish-api (Python) ─────────────────────────────────────────────
// Reached through the gateway's "utility" Ocelot route (PUBLISH_API_URL already
// includes the /utility prefix). Real routes confirmed from app/main.py + app/api/v1/publish/*:
//   POST   /api/v1/publish/catalog
//   POST   /api/v1/publish/product
//   POST   /api/v1/publish/custom/catalog
//   POST   /api/v1/publish/custom/product
//   POST   /api/v1/publish/recreateindex
//   DELETE /api/v1/publish/common/clear?userid={id}
//   GET    /api/v1/publish/logs/download?uuid={jobId}&date={date}
//   GET    /            (no dedicated /health route exists — used as a reachability probe)

export interface PublishUtilityCatalogRequest {
  catalogids: number[];
  revisiontype: string;
  isdraftonly: boolean;
  userid: number;
  jobid: string;
  elasticurl: string;
}

export interface PublishUtilityProductRequest {
  productids: number[];
  revisiontype: string;
  userid: number;
  jobid: string;
  elasticurl: string;
}

export interface PublishUtilityCustomCatalogRequest {
  catalogids: number[];
  revisiontype: string;
  isdraftonly: boolean;
  userid: number;
  elasticurl: string;
}

export interface PublishUtilityCustomProductRequest {
  productids: number[];
  revisiontype: string;
  userid: number;
  elasticurl: string;
}

export interface PublishUtilityCatalogResponse {
  Status: boolean;
  CatalogIds: number[];
  ErrorCode: string;
  ErrorMessage: string;
  HasError: boolean;
  jobid: string;
}

export interface PublishUtilityProductResponse {
  Status: boolean;
  ProductIds: number[];
  ErrorCode: string;
  ErrorMessage: string;
  HasError: boolean;
  jobid: string;
}

export interface RecreateIndexRequest {
  catalogids: number[];
  indexname: string;
  userid: number;
  elasticurl: string;
}

export interface RecreateIndexResponse {
  Status: boolean;
  IndexName: string;
  ErrorCode: string;
  ErrorMessage: string;
  HasError: boolean;
  jobid: string;
}

async function publishUtilityRequest<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: unknown): Promise<T> {
  if (!PUBLISH_API_URL) throw new Error('VITE_PUBLISH_API_URL is not configured');
  const response = await fetch(`${PUBLISH_API_URL}${path}`, {
    method,
    headers: buildHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Publish API Error ${response.status}: ${text || response.statusText}`);
  }
  return response.json() as Promise<T>;
}

export const publishUtilityClient = {
  triggerCatalogPublish: (req: PublishUtilityCatalogRequest) =>
    publishUtilityRequest<PublishUtilityCatalogResponse>('POST', '/api/v1/publish/catalog', req),

  triggerProductPublish: (req: PublishUtilityProductRequest) =>
    publishUtilityRequest<PublishUtilityProductResponse>('POST', '/api/v1/publish/product', req),

  triggerCustomCatalogPublish: (req: PublishUtilityCustomCatalogRequest) =>
    publishUtilityRequest<PublishUtilityCatalogResponse>('POST', '/api/v1/publish/custom/catalog', req),

  triggerCustomProductPublish: (req: PublishUtilityCustomProductRequest) =>
    publishUtilityRequest<PublishUtilityProductResponse>('POST', '/api/v1/publish/custom/product', req),

  recreateElasticIndex: (req: RecreateIndexRequest) =>
    publishUtilityRequest<RecreateIndexResponse>('POST', '/api/v1/publish/recreateindex', req),

  clearQueue: (userId: number) =>
    publishUtilityRequest<{ success: boolean; message: string }>('DELETE', `/api/v1/publish/common/clear?userid=${userId}`),

  /** No dedicated /health route exists on znode10-publish-api — GET / is the only always-on endpoint. */
  async checkReachable(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now();
    try {
      const res = await fetch(`${PUBLISH_API_URL}/`, { method: 'GET', headers: buildHeaders() });
      return { ok: res.ok, latencyMs: Date.now() - start };
    } catch {
      return { ok: false, latencyMs: Date.now() - start };
    }
  },
};
