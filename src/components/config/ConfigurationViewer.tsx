import React, { useState } from 'react';
import { useConfiguration } from '@/hooks/useConfiguration';
import { useElasticsearchConfiguration } from '@/hooks/useElasticsearchConfiguration';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  Database,
  Layers,
  Server,
  Activity,
  Settings,
  Globe,
  Shield,
  Cpu,
  MemoryStick,
  Loader2,
  WifiOff,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BffConfiguration, BffElasticsearchConfiguration } from '@/lib/bff-client';
import { format } from 'date-fns';

// ── Copy button ───────────────────────────────────────────────────────────────

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <button onClick={copy} className="p-0.5 rounded hover:bg-accent/50 text-muted-foreground hover:text-foreground transition-colors">
      {copied ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

// ── Config section ────────────────────────────────────────────────────────────

function ConfigSection({ title, icon: Icon, children, defaultOpen = true }: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-4 py-3 bg-accent/20 hover:bg-accent/30 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-muted-foreground" />
          <span className="font-medium text-sm">{title}</span>
        </div>
        {open ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>
      {open && <div className="p-4 space-y-2">{children}</div>}
    </div>
  );
}

function ConfigRow({ label, value, copyable = false, monospace = false, status }: {
  label: string;
  value: string | number | boolean | React.ReactNode;
  copyable?: boolean;
  monospace?: boolean;
  status?: 'ok' | 'warn' | 'error';
}) {
  const strValue = typeof value === 'object' && !React.isValidElement(value) ? String(value) : (value as string);
  return (
    <div className="flex items-start justify-between gap-4 py-1 border-b border-border/30 last:border-0">
      <span className="text-xs text-muted-foreground min-w-[140px] shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 flex-1 justify-end">
        {status && (
          status === 'ok' ? <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
          : status === 'warn' ? <Activity className="w-3.5 h-3.5 text-warning shrink-0" />
          : <XCircle className="w-3.5 h-3.5 text-destructive shrink-0" />
        )}
        {React.isValidElement(value) ? value : (
          <span className={cn('text-xs text-right break-all', monospace ? 'font-mono text-foreground/80' : 'text-foreground')}>
            {typeof value === 'boolean' ? (value ? 'true' : 'false') : String(value)}
          </span>
        )}
        {copyable && strValue && <CopyButton value={strValue} />}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ConfigurationViewer() {
  const { config, loading, error, isConnected, lastFetched, refresh } = useConfiguration();
  const es = useElasticsearchConfiguration();

  if (loading && !config) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Loading configuration…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">System Configuration</h2>
          {isConnected
            ? <Badge variant="success" className="text-xs">Live</Badge>
            : <Badge variant="muted" className="text-xs">Offline</Badge>}
        </div>
        <div className="flex items-center gap-2">
          {lastFetched && (
            <span className="text-xs text-muted-foreground">
              {format(lastFetched, 'HH:mm:ss')}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => { refresh(); es.refresh(); }}
            disabled={loading || es.loading}
            className="gap-1.5"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', (loading || es.loading) && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* Offline notice */}
      {!isConnected && (
        <div className="p-3 rounded-lg border border-border bg-muted/30 flex items-start gap-2 text-sm">
          <WifiOff className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <span className="text-muted-foreground">
            {error || 'Cannot connect to BFF API. Start ZnodePublishUtility.API to view live configuration.'}
          </span>
        </div>
      )}

      {/* Env banner */}
      {config && (
        <div className={cn(
          'px-4 py-2 rounded-lg border flex items-center gap-2 text-sm',
          config.environment === 'Development'
            ? 'border-primary/30 bg-primary/10 text-primary'
            : 'border-warning/30 bg-warning/10 text-warning',
        )}>
          <Shield className="w-4 h-4" />
          <span>Environment: <strong>{config.environment}</strong></span>
          {config.server && <span className="ml-auto text-xs opacity-70">{config.server.machineName}</span>}
        </div>
      )}

      {config && <ConfigSections config={config} />}

      <ElasticsearchSection
        config={es.config}
        loading={es.loading}
        error={es.error}
        isConnected={es.isConnected}
      />

      {!config && !loading && (
        <div className="py-12 text-center text-muted-foreground text-sm">
          No configuration available. Ensure the BFF API is running.
        </div>
      )}
    </div>
  );
}

function ConfigSections({ config }: { config: BffConfiguration }) {
  return (
    <>
      {/* Feature flags */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FeatureBadge label="MongoDB" enabled={config.features.mongoDbEnabled} />
        <FeatureBadge label="Health Service" enabled={config.features.healthServiceEnabled} />
        <FeatureBadge label="Publish API" enabled={config.features.publishApiEnabled} />
      </div>

      {/* Server */}
      <ConfigSection title="Server" icon={Server}>
        <ConfigRow label="Machine" value={config.server.machineName} />
        <ConfigRow label="OS" value={config.server.osVersion} />
        <ConfigRow label="Runtime" value={config.server.runtime} />
        <ConfigRow label="CPU Cores" value={config.server.processorCount} />
        <ConfigRow label="Working Set" value={`${config.server.workingSetMb} MB`} />
      </ConfigSection>

      {/* MongoDB */}
      <ConfigSection title="MongoDB" icon={Database}>
        <ConfigRow
          label="Status"
          value={config.mongodb.isConfigured ? 'Configured' : 'Not configured'}
          status={config.mongodb.isConfigured ? 'ok' : 'error'}
        />
        <ConfigRow label="Database" value={config.mongodb.databaseName || '—'} monospace />
        <ConfigRow
          label="Connection"
          value={config.mongodb.connectionString || '—'}
          monospace
          copyable={!!config.mongodb.connectionString}
        />
      </ConfigSection>

      {/* Znode API */}
      <ConfigSection title="Znode API Gateway" icon={Globe}>
        <ConfigRow label="Base URL" value={config.znodeApi.baseUrl} monospace copyable />
        <ConfigRow label="User ID" value={config.znodeApi.userId} monospace />
        <ConfigRow
          label="Auth Token"
          value={config.znodeApi.hasAuthToken
            ? (config.znodeApi.tokenPreview || '✓ Set')
            : 'Not set'}
          status={config.znodeApi.hasAuthToken ? 'ok' : 'warn'}
        />
      </ConfigSection>

      {/* Health Service */}
      <ConfigSection title="Health Service" icon={Activity} defaultOpen={false}>
        <ConfigRow
          label="Status"
          value={config.healthService.isConfigured ? 'Configured' : 'Not configured'}
          status={config.healthService.isConfigured ? 'ok' : 'warn'}
        />
        <ConfigRow label="Base URL" value={config.healthService.baseUrl || 'Not set'} monospace copyable={!!config.healthService.baseUrl} />
      </ConfigSection>

      {/* CORS */}
      <ConfigSection title="CORS & Security" icon={Shield} defaultOpen={false}>
        <ConfigRow label="Allowed Origins" value={
          <div className="flex flex-col gap-1 text-right">
            {config.cors.allowedOrigins.length
              ? config.cors.allowedOrigins.map(o => (
                  <span key={o} className="text-xs font-mono text-foreground/80">{o}</span>
                ))
              : <span className="text-xs text-muted-foreground">All origins (*)</span>}
          </div>
        } />
      </ConfigSection>

      {/* Logging */}
      <ConfigSection title="Logging" icon={Cpu} defaultOpen={false}>
        <ConfigRow label="Default Level" value={config.logging.defaultLevel} />
        <ConfigRow label="ASP.NET Core Level" value={config.logging.aspNetCoreLevel} />
      </ConfigSection>

      {/* Frontend env */}
      <ConfigSection title="Frontend Environment" icon={Settings} defaultOpen={false}>
        <ConfigRow label="BFF URL" value={import.meta.env.VITE_BFF_URL || 'http://localhost:5100'} monospace copyable />
        <ConfigRow label="Znode API URL" value={import.meta.env.VITE_API_URL || '(not set)'} monospace copyable />
        <ConfigRow label="Auth Token" value={import.meta.env.VITE_API_AUTH_TOKEN ? '✓ Set' : 'Not set'} status={import.meta.env.VITE_API_AUTH_TOKEN ? 'ok' : 'warn'} />
        <ConfigRow label="Mode" value={import.meta.env.MODE} />
        <ConfigRow label="Dev?" value={import.meta.env.DEV ? 'Yes' : 'No'} />
      </ConfigSection>
    </>
  );
}

// ── Elasticsearch configuration section ──────────────────────────────────────

function esStatusToRowStatus(status: string): 'ok' | 'warn' | 'error' | undefined {
  switch (status?.toLowerCase()) {
    case 'green': return 'ok';
    case 'yellow': return 'warn';
    case 'red': return 'error';
    default: return undefined;
  }
}

function heapUsageStatus(percent: number): 'ok' | 'warn' | 'error' {
  if (percent < 60) return 'ok';
  if (percent < 80) return 'warn';
  return 'error';
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function ElasticsearchSection({ config, loading, error, isConnected }: {
  config: BffElasticsearchConfiguration | null;
  loading: boolean;
  error: string | null;
  isConnected: boolean;
}) {
  return (
    <ConfigSection title="Elasticsearch Cluster" icon={Layers} defaultOpen={false}>
      {loading && !config && (
        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading cluster configuration…
        </div>
      )}
      {!isConnected && !loading && (
        <div className="flex items-start gap-2 py-1 text-xs text-muted-foreground">
          <WifiOff className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{error || 'Cannot reach the Elasticsearch configuration endpoint.'}</span>
        </div>
      )}
      {config && (
        <>
          <ConfigRow label="Status" value={config.status || 'unknown'} status={esStatusToRowStatus(config.status)} />
          <ConfigRow label="Cluster Name" value={config.clusterName || '—'} monospace copyable={!!config.clusterName} />
          <ConfigRow label="Version" value={config.version || '—'} monospace />
          <ConfigRow label="Nodes" value={config.nodeCount} />
          <ConfigRow label="Active Shards" value={config.activeShardCount} />
          <ConfigRow
            label="Heap Used"
            value={`${formatBytes(config.heapUsedBytes)} / ${formatBytes(config.heapMaxBytes)} (${config.heapUsedPercent.toFixed(1)}%)`}
            status={heapUsageStatus(config.heapUsedPercent)}
          />
        </>
      )}
    </ConfigSection>
  );
}

function FeatureBadge({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <div className={cn(
      'flex items-center gap-2 p-3 rounded-lg border',
      enabled ? 'border-success/30 bg-success/10' : 'border-border bg-muted/20',
    )}>
      {enabled
        ? <CheckCircle2 className="w-4 h-4 text-success" />
        : <XCircle className="w-4 h-4 text-muted-foreground" />}
      <span className={cn('text-sm font-medium', enabled ? 'text-success' : 'text-muted-foreground')}>{label}</span>
    </div>
  );
}
