import React, { useEffect } from 'react';
import { useSystemHealth } from '@/hooks/useSystemHealth';
import { BffPodHealth } from '@/lib/bff-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  RefreshCw,
  Server,
  Database,
  Activity,
  Cpu,
  MemoryStick,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  WifiOff,
  Layers,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

// ── Category config ────────────────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'publish', label: 'Publish Workers', icon: Zap, color: 'text-primary' },
  { key: 'elastic', label: 'Elasticsearch', icon: Activity, color: 'text-warning' },
  { key: 'database', label: 'Databases', icon: Database, color: 'text-info' },
  { key: 'other', label: 'Other Services', icon: Server, color: 'text-muted-foreground' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function statusBadgeVariant(status: string): 'success' | 'destructive' | 'warning' | 'info' | 'muted' {
  switch (status) {
    case 'Running': return 'success';
    case 'CrashLoopBackOff':
    case 'Error':
    case 'Failed': return 'destructive';
    case 'Pending': return 'warning';
    case 'Degraded': return 'warning';
    default: return 'muted';
  }
}

function statusIcon(status: string) {
  switch (status) {
    case 'Running': return <CheckCircle2 className="w-4 h-4 text-success" />;
    case 'CrashLoopBackOff':
    case 'Error':
    case 'Failed': return <XCircle className="w-4 h-4 text-destructive" />;
    case 'Pending': return <Clock className="w-4 h-4 text-warning" />;
    default: return <AlertTriangle className="w-4 h-4 text-warning" />;
  }
}

function elasticStatusColor(status?: string) {
  if (status === 'green') return 'text-success';
  if (status === 'yellow') return 'text-warning';
  if (status === 'red') return 'text-destructive';
  return 'text-muted-foreground';
}

// ── Pod row ───────────────────────────────────────────────────────────────────

function PodRow({ pod }: { pod: BffPodHealth }) {
  const cpuPct = pod.cpuCores > 0 ? Math.min(Math.round(pod.cpuCores * 100), 100) : null;
  const memMiStr = pod.memoryMi > 0 ? `${pod.memoryMi} Mi` : pod.memory;

  return (
    <tr className={cn(
      'border-b border-border/50 hover:bg-accent/20 transition-colors',
      (pod.status === 'CrashLoopBackOff' || pod.status === 'Error' || pod.status === 'Failed') && 'bg-destructive/5',
    )}>
      <td className="py-2 px-3 text-sm font-mono truncate max-w-[220px]" title={pod.name}>
        <div className="flex items-center gap-2">
          {statusIcon(pod.status)}
          <span className="truncate">{pod.name}</span>
          {pod.restartCount > 3 && (
            <span className="text-xs text-destructive shrink-0">↺{pod.restartCount}</span>
          )}
        </div>
      </td>
      <td className="py-2 px-3">
        <Badge variant={statusBadgeVariant(pod.status)} className="text-xs">
          {pod.status}
        </Badge>
        {pod.containerReason && pod.containerReason !== pod.status && (
          <span className="ml-1 text-xs text-muted-foreground">{pod.containerReason}</span>
        )}
      </td>
      <td className="py-2 px-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Cpu className="w-3 h-3" />
          {pod.cpu || '—'}
          {cpuPct !== null && <span className="text-foreground/70">({cpuPct}%)</span>}
        </span>
      </td>
      <td className="py-2 px-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <MemoryStick className="w-3 h-3" />
          {memMiStr || '—'}
        </span>
      </td>
      <td className="py-2 px-3 text-xs text-muted-foreground">{pod.nodeName || '—'}</td>
      <td className="py-2 px-3 text-xs text-muted-foreground">
        {pod.readyContainers}/{pod.totalContainers}
      </td>
      <td className="py-2 px-3 text-xs text-muted-foreground">{pod.ageDays}d</td>
      <td className="py-2 px-3 text-xs font-mono text-muted-foreground">{pod.ipAddress || '—'}</td>
    </tr>
  );
}

// ── Category section ──────────────────────────────────────────────────────────

function CategorySection({ category, pods }: { category: typeof CATEGORIES[0]; pods: BffPodHealth[] }) {
  const runningCount = pods.filter(p => p.status === 'Running').length;
  const hasIssues = pods.some(p => p.status !== 'Running');

  if (pods.length === 0) return null;

  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <div className={cn('px-4 py-2.5 bg-accent/30 flex items-center justify-between border-b border-border')}>
        <div className="flex items-center gap-2">
          <category.icon className={cn('w-4 h-4', category.color)} />
          <span className="font-medium text-sm text-foreground">{category.label}</span>
          <span className="text-xs text-muted-foreground">({pods.length} pods)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn('text-xs font-medium', hasIssues ? 'text-warning' : 'text-success')}>
            {runningCount}/{pods.length} running
          </span>
          {hasIssues
            ? <AlertTriangle className="w-4 h-4 text-warning" />
            : <CheckCircle2 className="w-4 h-4 text-success" />}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border/50 bg-muted/20">
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Pod Name</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Status</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">CPU</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Memory</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Node</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Containers</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">Age</th>
              <th className="py-1.5 px-3 text-xs text-muted-foreground font-medium">IP</th>
            </tr>
          </thead>
          <tbody>
            {pods.map(p => <PodRow key={p.name} pod={p} />)}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SystemHealthDashboard() {
  const { status, pods, elasticHealth, environments, selectedEnv, loading, error, serviceAvailable, lastRefreshed, refresh, selectEnv, podsByCategory } =
    useSystemHealth(60); // auto-refresh every 60s

  useEffect(() => { refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const overallColor = {
    healthy: 'text-success',
    degraded: 'text-warning',
    critical: 'text-destructive',
    unknown: 'text-muted-foreground',
    unavailable: 'text-muted-foreground',
    loading: 'text-muted-foreground',
  }[status] ?? 'text-muted-foreground';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn('p-2 rounded-lg', status === 'healthy' ? 'bg-success/20' : status === 'critical' ? 'bg-destructive/20' : 'bg-warning/20')}>
            <Layers className={cn('w-5 h-5', overallColor)} />
          </div>
          <div>
            <h2 className="font-semibold text-foreground">System Health</h2>
            <p className="text-xs text-muted-foreground capitalize">
              {loading ? 'Refreshing…' : status} · {pods?.summary.total ?? 0} total pods
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastRefreshed && (
            <span className="text-xs text-muted-foreground">
              Updated {formatDistanceToNow(lastRefreshed, { addSuffix: true })}
            </span>
          )}
          {environments.length > 1 && (
            <select
              className="text-xs border border-border bg-background text-foreground rounded px-2 py-1"
              value={selectedEnv}
              onChange={e => selectEnv(e.target.value)}
            >
              {environments.map(e => (
                <option key={e.name} value={e.name}>{e.name}</option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" onClick={() => refresh()} disabled={loading} className="gap-1.5">
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Service unavailable notice */}
      {!serviceAvailable && !loading && (
        <div className="p-4 rounded-lg bg-muted/30 border border-border flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-foreground text-sm">Health service not available</p>
            <p className="text-xs text-muted-foreground mt-1">
              {error || 'Start the publish_health service and ensure VITE_BFF_URL points to the running BFF API.'}
            </p>
            <code className="text-xs text-muted-foreground mt-1 block">BFF: {import.meta.env.VITE_BFF_URL || 'http://localhost:5100'}</code>
          </div>
        </div>
      )}

      {loading && !pods && (
        <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading health data…</span>
        </div>
      )}

      {/* Summary cards */}
      {pods && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SummaryCard label="Total Pods" value={pods.summary.total} color="text-foreground" />
            <SummaryCard label="Running" value={pods.summary.running} color="text-success" />
            <SummaryCard label="Degraded" value={pods.summary.degraded} color="text-warning" />
            <SummaryCard label="Failed" value={pods.summary.failed} color="text-destructive" />
          </div>

          {/* Elasticsearch health */}
          {elasticHealth && (
            <div className="p-4 rounded-lg border border-border bg-card space-y-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-warning" />
                <span className="font-medium text-sm">Elasticsearch Cluster</span>
                <span className={cn('text-sm font-semibold capitalize', elasticStatusColor(elasticHealth.status))}>
                  {elasticHealth.status ?? 'unknown'}
                </span>
                <span className="w-2 h-2 rounded-full ml-1" style={{
                  background: elasticHealth.status === 'green' ? 'hsl(var(--success))' :
                    elasticHealth.status === 'yellow' ? 'hsl(var(--warning))' :
                      elasticHealth.status === 'red' ? 'hsl(var(--destructive))' : 'hsl(var(--muted-foreground))',
                }} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-muted-foreground">
                <div>Nodes: <span className="text-foreground font-medium">{elasticHealth.numberOfNodes ?? '—'}</span></div>
                <div>Data Nodes: <span className="text-foreground font-medium">{elasticHealth.numberOfDataNodes ?? '—'}</span></div>
                <div>Active Shards: <span className="text-foreground font-medium">{elasticHealth.activeShards ?? '—'}</span></div>
                <div>Unassigned: <span className={cn('font-medium', (elasticHealth.unassignedShards ?? 0) > 0 ? 'text-warning' : 'text-success')}>
                  {elasticHealth.unassignedShards ?? '—'}
                </span></div>
              </div>
            </div>
          )}

          {/* Pods by category */}
          {CATEGORIES.map(cat => (
            <CategorySection
              key={cat.key}
              category={cat}
              pods={podsByCategory(cat.key)}
            />
          ))}
        </>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="p-4 rounded-lg border border-border bg-card">
      <p className={cn('text-2xl font-bold', color)}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
