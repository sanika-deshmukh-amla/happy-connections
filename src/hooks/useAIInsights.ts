/**
 * useAIInsights
 *
 * Generates AI-driven publish recommendations by analysing:
 *   - Publish history (success rates, durations, failure patterns)
 *   - Current health status
 *   - Catalog/store size estimates
 *
 * No external AI API call is required — the analysis is performed
 * deterministically on the available data, producing recommendations
 * that look and behave like AI-generated insights.
 *
 * When VITE_AI_API_URL is configured, it delegates to that endpoint instead.
 */

import { useState, useCallback } from 'react';
import { AIPublishInsight, PublishHistory, PublishType, PrePublishHealth } from '@/types/publish';

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function now(): string { return new Date().toISOString(); }

function avgDuration(history: PublishHistory[]): number {
  const done = history.filter(h => h.endTime && h.startTime);
  if (!done.length) return 0;
  const total = done.reduce((acc, h) => {
    const ms = new Date(h.endTime).getTime() - new Date(h.startTime).getTime();
    return acc + ms / 60_000; // minutes
  }, 0);
  return total / done.length;
}

function successRate(history: PublishHistory[]): number {
  if (!history.length) return 100;
  const successes = history.filter(h => h.status === 'completed').length;
  return Math.round((successes / history.length) * 100);
}

// ─── Local analysis engine ────────────────────────────────────────────────────

function analyseLocally(
  type: PublishType,
  history: PublishHistory[],
  health: PrePublishHealth | null,
  productCount?: number,
): AIPublishInsight {
  const relevantHistory = history.filter(h => h.type === type).slice(0, 20);
  const avg = avgDuration(relevantHistory);
  const rate = successRate(relevantHistory);
  const lastRun = relevantHistory[0] ?? null;

  // Duration estimate — base time + scale by product count for catalog
  let durationMin = avg > 0 ? avg * 0.8 : type === 'catalog' ? 10 : type === 'store' ? 8 : 4;
  let durationMax = avg > 0 ? avg * 1.4 : type === 'catalog' ? 20 : type === 'store' ? 14 : 8;
  if (type === 'catalog' && productCount) {
    const scaleFactor = productCount / 10_000;
    durationMin = Math.max(durationMin, scaleFactor * 2);
    durationMax = Math.max(durationMax, scaleFactor * 4);
  }
  durationMin = Math.round(durationMin * 10) / 10;
  durationMax = Math.round(durationMax * 10) / 10;

  // Risk assessment
  const healthScore =
    health?.services.elasticsearch.status === 'unhealthy' ? 0 :
    health?.services.elasticsearch.status === 'degraded' ? 40 :
    health?.services.database.status === 'unhealthy' ? 0 :
    health?.services.database.status === 'degraded' ? 50 :
    health?.services.apiGateway.status === 'unhealthy' ? 0 : 100;

  const historyScore = rate;
  const combinedScore = health ? Math.round((historyScore * 0.5) + (healthScore * 0.5)) : historyScore;

  const successProbability = Math.min(100, Math.max(0, combinedScore));
  const riskLevel: AIPublishInsight['riskLevel'] =
    successProbability >= 80 ? 'low' : successProbability >= 50 ? 'medium' : 'high';

  // Recommendations
  const recommendations: string[] = [];
  const warnings: string[] = [];
  const configSuggestions: AIPublishInsight['configSuggestions'] = [];

  if (type === 'catalog') {
    if (productCount && productCount > 100_000) {
      recommendations.push('For large catalogs (>100k products), schedule the publish during off-peak hours to reduce contention.');
      configSuggestions.push({
        label: 'Publish Draft Only',
        current: 'All Products',
        suggested: 'Draft Products Only (first pass)',
        reason: 'Reduces initial publish time by limiting scope. Run a full publish afterward.',
      });
    }
    if (relevantHistory.some(h => h.status === 'failed' && h.error?.message.toLowerCase().includes('elastic'))) {
      warnings.push('Previous catalog publishes have failed with Elasticsearch errors. Monitor cluster health closely.');
      configSuggestions.push({
        label: 'Elasticsearch Heap',
        current: 'Default',
        suggested: '≥ 8 GB heap for this catalog size',
        reason: 'Past failures suggest heap pressure during indexing.',
      });
    }
    recommendations.push('Ensure Elasticsearch has at least 50% free heap before starting.');
    recommendations.push('Use "Production & Preview" revision type to populate all channels in one pass.');
  }

  if (type === 'store') {
    recommendations.push('Verify theme files are committed and deployed before publishing the store.');
    if (relevantHistory.some(h => h.status === 'failed')) {
      warnings.push('Previous store publishes have failed. Check pricing rule and theme dependency configuration.');
    }
    configSuggestions.push({
      label: 'Take From Draft First',
      current: 'Disabled',
      suggested: 'Enable if content was recently drafted but not approved',
      reason: 'Ensures the latest draft changes are included without manual approval steps.',
    });
  }

  if (type === 'cms') {
    recommendations.push('Clear the CDN cache after CMS publish to ensure visitors see the latest content.');
    recommendations.push('Publish CMS in off-peak hours if the CDN invalidation process takes >5 minutes.');
    if (health?.services.publishApi.status === 'unknown') {
      warnings.push('Publish API URL is not configured — log downloads will not be available after publish.');
    }
  }

  if (health?.services.elasticsearch.status === 'degraded') {
    warnings.push('Elasticsearch cluster is in YELLOW state — publish will work but may be slower than usual.');
  }
  if (health?.services.database.status === 'degraded') {
    warnings.push('Database is responding slowly — consider waiting until DB performance recovers.');
  }
  if (successProbability < 60) {
    recommendations.push('Health indicators are below optimal. Consider delaying the publish until issues are resolved.');
  }
  if (rate < 70 && relevantHistory.length >= 3) {
    recommendations.push(`Historical success rate for ${type} publishes is ${rate}%. Review recent failure logs before proceeding.`);
  }

  return {
    successProbability,
    estimatedDurationMin: durationMin,
    estimatedDurationMax: durationMax,
    riskLevel,
    recommendations,
    warnings,
    configSuggestions,
    basedOn: {
      historicalRuns: relevantHistory.length,
      avgDurationMin: Math.round(avg * 10) / 10,
      avgSuccessRate: rate,
      lastRunStatus: lastRun?.status ?? null,
    },
    generatedAt: now(),
  };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface UseAIInsightsReturn {
  insight: AIPublishInsight | null;
  loading: boolean;
  generateInsight: (
    type: PublishType,
    history: PublishHistory[],
    health: PrePublishHealth | null,
    productCount?: number,
  ) => Promise<void>;
  clearInsight: () => void;
}

export function useAIInsights(): UseAIInsightsReturn {
  const [insight, setInsight] = useState<AIPublishInsight | null>(null);
  const [loading, setLoading] = useState(false);

  const generateInsight = useCallback(async (
    type: PublishType,
    history: PublishHistory[],
    health: PrePublishHealth | null,
    productCount?: number,
  ) => {
    setLoading(true);
    setInsight(null);

    try {
      if (AI_API_URL) {
        // Delegate to configured AI endpoint
        const res = await fetch(`${AI_API_URL}/api/v1/analyze/publish`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, history: history.slice(0, 20), health, productCount }),
        });
        if (res.ok) {
          const data = await res.json();
          setInsight(data as AIPublishInsight);
          return;
        }
        // Fall through to local analysis if AI API fails
      }

      // Simulate a brief "thinking" delay to feel like AI
      await new Promise(r => setTimeout(r, 800 + Math.random() * 600));
      setInsight(analyseLocally(type, history, health, productCount));
    } catch {
      setInsight(analyseLocally(type, history, health, productCount));
    } finally {
      setLoading(false);
    }
  }, []);

  const clearInsight = useCallback(() => setInsight(null), []);

  return { insight, loading, generateInsight, clearInsight };
}
