import React, { useState } from 'react';
import { useActivityLogs } from '@/hooks/useActivityLogs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  RefreshCw,
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Info,
  AlertTriangle,
  Loader2,
  WifiOff,
  Activity,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { BffActivityLog } from '@/lib/bff-client';

// ── Level helpers ─────────────────────────────────────────────────────────────

const LEVEL_CONFIG = {
  info:    { icon: Info,         color: 'text-primary',     bg: 'bg-primary/10',     badge: 'info' as const },
  warning: { icon: AlertTriangle,color: 'text-warning',     bg: 'bg-warning/10',     badge: 'warning' as const },
  error:   { icon: AlertCircle,  color: 'text-destructive', bg: 'bg-destructive/10', badge: 'destructive' as const },
  success: { icon: CheckCircle2, color: 'text-success',     bg: 'bg-success/10',     badge: 'success' as const },
};

const SOURCES = ['', 'catalog', 'store', 'cms', 'system', 'api', 'health'];
const LEVELS  = ['', 'info', 'warning', 'error', 'success'];

function getLevelCfg(level: string) {
  return LEVEL_CONFIG[level as keyof typeof LEVEL_CONFIG] ?? LEVEL_CONFIG.info;
}

// ── Log row ───────────────────────────────────────────────────────────────────

function LogRow({ log, expanded, onToggle }: { log: BffActivityLog; expanded: boolean; onToggle: () => void }) {
  const cfg = getLevelCfg(log.level);
  const LevelIcon = cfg.icon;

  return (
    <div
      className={cn(
        'border-b border-border/50 hover:bg-accent/20 cursor-pointer transition-colors',
        expanded && 'bg-accent/30',
      )}
      onClick={onToggle}
    >
      <div className="flex items-start gap-3 px-4 py-2.5">
        <LevelIcon className={cn('w-4 h-4 shrink-0 mt-0.5', cfg.color)} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground font-mono shrink-0">
              {format(parseISO(log.timestamp), 'MMM dd HH:mm:ss')}
            </span>
            {log.source && (
              <Badge variant="muted" className="text-xs px-1.5 py-0 h-4">{log.source}</Badge>
            )}
            {log.action && (
              <span className="text-xs text-muted-foreground">{log.action.replace(/_/g, ' ')}</span>
            )}
            {log.targetName && (
              <span className="text-xs font-medium text-foreground/80">{log.targetName}</span>
            )}
          </div>
          <p className="text-sm text-foreground mt-0.5 truncate">{log.message}</p>
        </div>
        <Badge variant={cfg.badge} className="text-xs capitalize shrink-0">{log.level}</Badge>
      </div>

      {expanded && (
        <div className="px-4 pb-3 pl-11 space-y-1.5 text-xs">
          {log.details && (
            <div className="p-2 rounded bg-muted/40 font-mono text-muted-foreground whitespace-pre-wrap">{log.details}</div>
          )}
          {log.errorMessage && (
            <div className="p-2 rounded bg-destructive/10 font-mono text-destructive">{log.errorMessage}</div>
          )}
          <div className="flex flex-wrap gap-4 text-muted-foreground mt-1">
            {log.jobId && <span>Job: <code className="text-foreground">{log.jobId}</code></span>}
            {log.targetId && <span>Target ID: <code className="text-foreground">{log.targetId}</code></span>}
            {log.correlationId && <span>Correlation: <code className="text-foreground">{log.correlationId}</code></span>}
            {log.durationMs && <span>Duration: <span className="text-foreground">{log.durationMs}ms</span></span>}
          </div>
          {log.metadata && Object.keys(log.metadata).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(log.metadata).map(([k, v]) => (
                <span key={k} className="px-1.5 py-0.5 rounded bg-muted text-foreground">
                  {k}: {v}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ActivityLogsViewer() {
  const { logs, total, totalPages, stats, loading, error, filter, isConnected, setFilter, setPage, refresh } =
    useActivityLogs(30);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');

  const handleSearch = () => setFilter({ search: searchInput || undefined });
  const handleKeyDown = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleSearch(); };

  const downloadLogs = () => {
    const csv = [
      'Timestamp,Level,Source,Action,Message,Details,JobId,TargetName',
      ...logs.map(l =>
        [l.timestamp, l.level, l.source, l.action, `"${l.message}"`, `"${l.details || ''}"`, l.jobId || '', l.targetName || ''].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Activity Logs</h2>
          {isConnected
            ? <Badge variant="success" className="text-xs">MongoDB</Badge>
            : <Badge variant="muted" className="text-xs">Offline</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadLogs} disabled={logs.length === 0} className="gap-1.5">
            <Download className="w-3.5 h-3.5" /> Export
          </Button>
          <Button variant="outline" size="sm" onClick={refresh} disabled={loading} className="gap-1.5">
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <StatBadge label="Total" value={stats.totalLogs} color="text-foreground" />
          <StatBadge label="Errors" value={stats.errorCount} color="text-destructive" />
          <StatBadge label="Warnings" value={stats.warningCount} color="text-warning" />
          <StatBadge label="Publishes Today" value={stats.publishStartedToday} color="text-primary" />
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        {/* Search */}
        <div className="flex items-center gap-1 flex-1 min-w-[200px] max-w-sm border border-border rounded-md px-2">
          <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <input
            className="flex-1 bg-transparent text-sm py-1.5 outline-none text-foreground placeholder:text-muted-foreground"
            placeholder="Search logs…"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>

        {/* Level filter */}
        <select
          className="text-xs border border-border bg-background text-foreground rounded px-2 py-1.5"
          value={filter.level ?? ''}
          onChange={e => setFilter({ level: e.target.value || undefined })}
        >
          <option value="">All Levels</option>
          {LEVELS.filter(Boolean).map(l => <option key={l} value={l}>{l}</option>)}
        </select>

        {/* Source filter */}
        <select
          className="text-xs border border-border bg-background text-foreground rounded px-2 py-1.5"
          value={filter.source ?? ''}
          onChange={e => setFilter({ source: e.target.value || undefined })}
        >
          <option value="">All Sources</option>
          {SOURCES.filter(Boolean).map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Date range */}
        <input
          type="date"
          className="text-xs border border-border bg-background text-foreground rounded px-2 py-1.5"
          onChange={e => setFilter({ from: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
        />
        <span className="text-xs text-muted-foreground">to</span>
        <input
          type="date"
          className="text-xs border border-border bg-background text-foreground rounded px-2 py-1.5"
          onChange={e => setFilter({ to: e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : undefined })}
        />

        {/* Clear */}
        {(filter.level || filter.source || filter.search || filter.from || filter.to) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilter({ level: undefined, source: undefined, search: undefined, from: undefined, to: undefined }); setSearchInput(''); }}>
            <Filter className="w-3.5 h-3.5 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Offline banner */}
      {!isConnected && !loading && (
        <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-center gap-2 text-sm text-muted-foreground">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{error || 'Cannot connect to BFF API. Activity log history will be empty until the backend is running.'}</span>
        </div>
      )}

      {/* Log list */}
      <div className="rounded-lg border border-border overflow-hidden">
        {loading && logs.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading logs…</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">
            No activity logs found.
            {!isConnected && ' Start the BFF API and it will start recording publish events.'}
          </div>
        ) : (
          logs.map(log => (
            <LogRow
              key={log.id}
              log={log}
              expanded={expandedId === log.id}
              onToggle={() => setExpandedId(expandedId === log.id ? null : log.id)}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{total} total entries · Page {filter.page} of {totalPages}</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={(filter.page ?? 1) <= 1} onClick={() => setPage((filter.page ?? 1) - 1)}>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="sm" disabled={(filter.page ?? 1) >= totalPages} onClick={() => setPage((filter.page ?? 1) + 1)}>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}


function StatBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="px-3   rounded-lg py-2 border border-border bg-card text-center">
      <p className={cn('text-xl font-bold', color)}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}


