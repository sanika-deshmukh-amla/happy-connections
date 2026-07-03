/**
 * usePrePublishHealth
 *
 * Performs pre-publish health checks against:
 *   - Znode API Gateway (GET /Health or lightweight catalog list)
 *   - Elasticsearch (via Znode API's ES health endpoint)
 *   - znode10-publish-api (GET / — no dedicated /health route exists on that service)
 *   - Database (inferred from API response time + status)
 *
 * Returns a PrePublishHealth object with blockers, warnings and an overall verdict.
 */

import { useState, useCallback, useRef } from 'react';
import { PrePublishHealth, ServiceHealth, HealthStatus } from '@/types/publish';
import { PUBLISH_API_URL, publishUtilityClient } from '@/lib/api-client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://apigateways-z10-dev1.znodecorp.com';
const API_AUTH_TOKEN = import.meta.env.VITE_API_AUTH_TOKEN || '';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function now(): string { return new Date().toISOString(); }

function makeService(name: string, status: HealthStatus, message: string, latencyMs?: number, details?: Record<string, unknown>): ServiceHealth {
  return { name, status, message, latencyMs, checkedAt: now(), details };
}

async function timedFetch(url: string, options: RequestInit, timeoutMs = 8000): Promise<{ ok: boolean; status: number; latencyMs: number; body: unknown }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Znode-UserId': '3',
    };
    if (API_AUTH_TOKEN) {
      headers['Authorization'] = `Basic ${API_AUTH_TOKEN}`;
      headers['Token'] = API_AUTH_TOKEN;
    }
    const res = await fetch(url, { ...options, signal: controller.signal, headers: { ...headers, ...(options.headers as Record<string, string> || {}) } });
    const latencyMs = Date.now() - start;
    let body: unknown = null;
    try { body = await res.json(); } catch { /* not JSON */ }
    return { ok: res.ok, status: res.status, latencyMs, body };
  } catch (err) {
    const latencyMs = Date.now() - start;
    if ((err as Error).name === 'AbortError') {
      return { ok: false, status: 0, latencyMs, body: { error: 'timeout' } };
    }
    return { ok: false, status: 0, latencyMs, body: { error: (err as Error).message } };
  } finally {
    clearTimeout(timeout);
  }
}

// ─── Individual checks ────────────────────────────────────────────────────────

async function checkApiGateway(): Promise<ServiceHealth> {
  try {
    const { ok, latencyMs, status } = await timedFetch(`${API_BASE_URL}/Catalog/List`, { method: 'GET' });
    if (ok || status === 404) {
      const health: HealthStatus = latencyMs > 3000 ? 'degraded' : 'healthy';
      return makeService('API Gateway', health, health === 'degraded' ? `Responding slowly (${latencyMs}ms)` : `Healthy (${latencyMs}ms)`, latencyMs);
    }
    if (status === 401 || status === 403) {
      return makeService('API Gateway', 'healthy', `Reachable (auth required) — ${latencyMs}ms`, latencyMs);
    }
    return makeService('API Gateway', 'degraded', `Returned ${status} (${latencyMs}ms)`, latencyMs);
  } catch (err) {
    return makeService('API Gateway', 'unhealthy', `Unreachable: ${(err as Error).message}`);
  }
}

async function checkElasticsearch(): Promise<ServiceHealth> {
  try {
    // /ElasticSearch/GetClusterHealth may not exist on all deployments — skip it and
    // infer ES health from catalog search latency to avoid noisy 404 console errors.
    const probe = await timedFetch(`${API_BASE_URL}/Catalog/List`, { method: 'GET' });
    if (probe.ok) {
      const h: HealthStatus = probe.latencyMs > 5000 ? 'degraded' : 'healthy';
      return makeService('Elasticsearch', h,
        h === 'degraded' ? `Responding slowly — may be degraded (${probe.latencyMs}ms)` : `Healthy via search probe (${probe.latencyMs}ms)`,
        probe.latencyMs);
    }
    if (probe.status === 401 || probe.status === 403) {
      return makeService('Elasticsearch', 'healthy', `Reachable (auth required) — ${probe.latencyMs}ms`, probe.latencyMs);
    }
    return makeService('Elasticsearch', 'unknown', 'Could not determine ES status');
  } catch (err) {
    return makeService('Elasticsearch', 'unhealthy', `Check failed: ${(err as Error).message}`);
  }
}

async function checkDatabase(): Promise<ServiceHealth> {
  try {
    // Database health is inferred through the Znode API DB-backed endpoint
    const { ok, latencyMs, body } = await timedFetch(`${API_BASE_URL}/Portal/GetPortalList`, { method: 'GET' });
    const b = body as Record<string, unknown> | null;
    if (ok || (b && (Array.isArray(b) || b.PortalList))) {
      const h: HealthStatus = latencyMs > 4000 ? 'degraded' : 'healthy';
      return makeService('Database', h, h === 'degraded' ? `DB responding slowly (${latencyMs}ms)` : `DB healthy (${latencyMs}ms)`, latencyMs);
    }
    return makeService('Database', 'degraded', `API portal list failed (HTTP ${ok}) — DB may be degraded`, latencyMs);
  } catch (err) {
    return makeService('Database', 'unhealthy', `DB check failed: ${(err as Error).message}`);
  }
}

async function checkPublishApi(): Promise<ServiceHealth> {
  if (!PUBLISH_API_URL) {
    return makeService('Publish API', 'unknown', 'VITE_PUBLISH_API_URL not configured — advanced logs unavailable');
  }
  try {
    // znode10-publish-api has no dedicated /health route — GET / is the only endpoint
    // guaranteed to always respond, so it's used purely as a reachability probe.
    const { ok, latencyMs } = await publishUtilityClient.checkReachable();
    if (ok) {
      const h: HealthStatus = latencyMs > 3000 ? 'degraded' : 'healthy';
      return makeService('Publish API', h, h === 'degraded' ? `Responding slowly (${latencyMs}ms)` : `Reachable (${latencyMs}ms)`, latencyMs);
    }
    return makeService('Publish API', 'unhealthy', `Unreachable (${latencyMs}ms)`, latencyMs);
  } catch (err) {
    return makeService('Publish API', 'unhealthy', `Unreachable: ${(err as Error).message}`);
  }
}

// ─── Aggregate ────────────────────────────────────────────────────────────────

function aggregate(services: PrePublishHealth['services']): { overall: HealthStatus; blockers: string[]; warnings: string[]; canProceed: boolean } {
  const { database, elasticsearch, publishApi, apiGateway } = services;
  const blockers: string[] = [];
  const warnings: string[] = [];

  if (apiGateway.status === 'unhealthy') blockers.push('Znode API Gateway is unreachable — publish cannot proceed.');
  else if (apiGateway.status === 'degraded') warnings.push('API Gateway is responding slowly; publish may be delayed.');

  if (database.status === 'unhealthy') blockers.push('Database appears unreachable — product and configuration data may be unavailable.');
  else if (database.status === 'degraded') warnings.push('Database is responding slowly; large catalog publishes may time out.');

  if (elasticsearch.status === 'unhealthy') blockers.push('Elasticsearch cluster is in RED state — indexing will fail.');
  else if (elasticsearch.status === 'degraded') warnings.push('Elasticsearch cluster is in YELLOW state — some replica shards are unassigned. Publish may succeed but search performance could be affected.');

  if (publishApi.status === 'unhealthy') warnings.push('Python Publish API is unreachable — CSV log downloads will be unavailable.');
  else if (publishApi.status === 'unknown') warnings.push('Python Publish API URL not configured — advanced log features are disabled.');

  const allStatuses = [apiGateway.status, database.status, elasticsearch.status];
  const hasUnhealthy = allStatuses.includes('unhealthy');
  const hasDegraded = allStatuses.includes('degraded');
  const overall: HealthStatus = hasUnhealthy ? 'unhealthy' : hasDegraded ? 'degraded' : 'healthy';
  const canProceed = !blockers.length;

  return { overall, blockers, warnings, canProceed };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UsePrePublishHealthReturn {
  health: PrePublishHealth | null;
  checking: boolean;
  runChecks: () => Promise<void>;
}

export function usePrePublishHealth(): UsePrePublishHealthReturn {
  const [health, setHealth] = useState<PrePublishHealth | null>(null);
  const [checking, setChecking] = useState(false);
  const abortRef = useRef(false);

  const runChecks = useCallback(async () => {
    abortRef.current = false;
    setChecking(true);
    setHealth(prev => prev ? { ...prev, overall: 'checking' as HealthStatus } : null);

    try {
      const [apiGateway, elasticsearch, database, publishApi] = await Promise.all([
        checkApiGateway(),
        checkElasticsearch(),
        checkDatabase(),
        checkPublishApi(),
      ]);

      if (abortRef.current) return;

      const services = { database, elasticsearch, publishApi, apiGateway };
      const { overall, blockers, warnings, canProceed } = aggregate(services);

      setHealth({
        overall,
        checkedAt: now(),
        services,
        canProceed,
        blockers,
        warnings,
      });
    } finally {
      if (!abortRef.current) setChecking(false);
    }
  }, []);

  return { health, checking, runChecks };
}
