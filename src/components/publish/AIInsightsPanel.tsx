import { AIPublishInsight, PublishType } from '@/types/publish';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Sparkles, AlertTriangle, CheckCircle2, Clock, TrendingUp,
  Lightbulb, Settings, Loader2, BarChart2, RefreshCw,
} from 'lucide-react';

interface AIInsightsPanelProps {
  type: PublishType;
  insight: AIPublishInsight | null;
  loading: boolean;
  onGenerate: () => void;
}

function ProbabilityRing({ value }: { value: number }) {
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (value / 100) * circ;
  const color = value >= 80 ? '#22c55e' : value >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 72 72" width="80" height="80">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="currentColor" strokeWidth="6" className="text-muted/30" />
        <circle
          cx="36" cy="36" r={radius} fill="none"
          stroke={color} strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="text-center z-10">
        <p className="text-xl font-bold leading-none" style={{ color }}>{value}%</p>
        <p className="text-xs text-muted-foreground mt-0.5">Success</p>
      </div>
    </div>
  );
}

export function AIInsightsPanel({ type, insight, loading, onGenerate }: AIInsightsPanelProps) {
  const riskColor = {
    low: 'text-success',
    medium: 'text-warning',
    high: 'text-destructive',
  };
  const riskBadge = {
    low: 'success' as const,
    medium: 'warning' as const,
    high: 'destructive' as const,
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-md bg-primary/15">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">AI Insights</h3>
            <p className="text-xs text-muted-foreground capitalize">{type} publish analysis</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onGenerate} disabled={loading} className="h-8 px-2 gap-1.5 text-xs">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          {insight ? 'Refresh' : 'Analyse'}
        </Button>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center gap-3 p-4 rounded-lg border border-border bg-primary/5 animate-pulse">
          <Sparkles className="w-5 h-5 text-primary animate-spin" />
          <div>
            <p className="text-sm font-medium text-foreground">Analysing publish conditions…</p>
            <p className="text-xs text-muted-foreground">Reviewing history, health metrics &amp; configuration</p>
          </div>
        </div>
      )}

      {/* No insight yet */}
      {!loading && !insight && (
        <div className="p-4 rounded-lg border border-dashed border-border text-center space-y-2">
          <Sparkles className="w-8 h-8 text-muted-foreground mx-auto" />
          <p className="text-sm text-muted-foreground">Click "Analyse" to get AI-powered recommendations for this publish.</p>
          <Button variant="outline" size="sm" onClick={onGenerate} className="gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            Generate Insights
          </Button>
        </div>
      )}

      {/* Insight content */}
      {!loading && insight && (
        <div className="space-y-4">
          {/* Probability + Risk */}
          <div className="flex items-center gap-4 p-4 rounded-lg border border-border bg-card">
            <ProbabilityRing value={insight.successProbability} />
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">Risk Level</span>
                <Badge variant={riskBadge[insight.riskLevel]} className="capitalize">{insight.riskLevel}</Badge>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                <span>Est. {insight.estimatedDurationMin}–{insight.estimatedDurationMax} min</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BarChart2 className="w-3.5 h-3.5" />
                <span>Based on {insight.basedOn.historicalRuns} historical runs · {insight.basedOn.avgSuccessRate}% avg success</span>
              </div>
            </div>
          </div>

          {/* Warnings */}
          {insight.warnings.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-warning uppercase tracking-wide flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" /> Warnings
              </p>
              <ul className="space-y-1.5">
                {insight.warnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2 p-2 rounded-md bg-warning/10 border border-warning/20 text-xs text-warning/90">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommendations */}
          {insight.recommendations.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-primary uppercase tracking-wide flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" /> Recommendations
              </p>
              <ul className="space-y-1.5">
                {insight.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 p-2 rounded-md bg-primary/5 border border-primary/15 text-xs text-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Config Suggestions */}
          {insight.configSuggestions.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5" /> Configuration Suggestions
              </p>
              <div className="space-y-2">
                {insight.configSuggestions.map((s, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border bg-card space-y-1">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-xs font-semibold text-foreground">{s.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pl-5">
                      <span>Current: <span className="text-foreground font-medium">{s.current}</span></span>
                      <span>Suggested: <span className="text-primary font-medium">{s.suggested}</span></span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-5">{s.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground text-right">
            Generated at {new Date(insight.generatedAt).toLocaleTimeString()}
          </p>
        </div>
      )}
    </div>
  );
}
