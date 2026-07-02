/**
 * API Client – covers both the Znode API Gateway and (optionally)
 * the ZnodePublishUtility.API BFF layer.
 *
 * Configuration via env vars:
 *   VITE_API_URL            – Znode API Gateway base URL
 *   VITE_API_AUTH_TOKEN     – Basic-auth token for the gateway
 *   VITE_PUBLISH_API_URL    – Python Publish API base URL (for log downloads)
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';
export const PUBLISH_API_URL = import.meta.env.VITE_PUBLISH_API_URL || '';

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

  /** Download logs from the Python Publish API as a CSV Blob */
  async downloadPublishLogs(jobId: string): Promise<Blob | null> {
    if (!PUBLISH_API_URL) return null;
    try {
      const url = `${PUBLISH_API_URL}/api/v1/logs/download?uuid=${encodeURIComponent(jobId)}`;
      const response = await fetch(url, { method: 'GET', headers: buildHeaders() });
      if (!response.ok) return null;
      return response.blob();
    } catch {
      return null;
    }
  },
};
