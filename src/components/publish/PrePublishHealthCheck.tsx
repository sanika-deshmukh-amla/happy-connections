import { PrePublishHealth, HealthStatus } from '@/types/publish';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, AlertTriangle, RefreshCw, Loader2,
  Database, Search, Zap, Server, ShieldAlert, ShieldCheck, ShieldQuestion,
} from 'lucide-react';

interface PrePublishHealthCheckProps {
  health: PrePublishHealth | null;
  checking: boolean;
  onRunChecks: () => void;
  onProceed: () => void;
  onCancel: () => void;
}

const statusIcon = {
  healthy:   { icon: CheckCircle2,   color: 'text-success',          bg: 'bg-success/10' },
  degraded:  { icon: AlertTriangle,  color: 'text-warning',          bg: 'bg-warning/10' },
  unhealthy: { icon: XCircle,        color: 'text-destructive',      bg: 'bg-destructive/10' },
  unknown:   { icon: ShieldQuestion, color: 'text-muted-foreground', bg: 'bg-muted/30' },
  checking:  { icon: Loader2,        color: 'text-primary',          bg: 'bg-primary/10' },
};

const serviceIcon = {
  'API Gateway':   Zap,
  'Elasticsearch': Search,
  'Database':      Database,
  'Publish API':   Server,
};

function ServiceRow({ name, status, message, latencyMs }: { name: string; status: HealthStatus; message: string; latencyMs?: number }) {
  const cfg = statusIcon[status] ?? statusIcon.unknown;
  const Icon = cfg.icon;
  const SvcIcon = serviceIcon[name as keyof typeof serviceIcon] ?? Server;

  return (
    <div className={cn('flex items-start gap-3 p-3 rounded-lg border', {
      'border-success/30 bg-success/5': status === 'healthy',
      'border-warning/30 bg-warning/5': status === 'degraded',
      'border-destructive/30 bg-destructive/5': status === 'unhealthy',
      'border-border bg-muted/20': status === 'unknown' || status === 'checking',
    })}>
      <div className={cn('p-1.5 rounded-md shrink-0', cfg.bg)}>
        <SvcIcon className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground">{name}</span>
          <Badge variant={
            status === 'healthy' ? 'success' :
            status === 'degraded' ? 'warning' :
            status === 'unhealthy' ? 'destructive' : 'muted'
          } className="text-xs capitalize">
            {status}
          </Badge>
          {latencyMs !== undefined && (
            <span className="text-xs text-muted-foreground ml-auto">{latencyMs}ms</span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{message}</p>
      </div>
      <Icon className={cn('w-4 h-4 shrink-0 mt-0.5', cfg.color, status === 'checking' && 'animate-spin')} />
    </div>
  );
}

export function PrePublishHealthCheck({ health, checking, onRunChecks, onProceed, onCancel }: PrePublishHealthCheckProps) {
  const overallCfg = health ? (statusIcon[health.overall] ?? statusIcon.unknown) : statusIcon.unknown;
  const OverallIcon = overallCfg.icon;

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Title */}
      <div>
        <h3 className="text-lg font-semibold text-foreground">Pre-Publish Health Check</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Verify that all required services are available before starting the publish process.
        </p>
      </div>

      {/* Run button / overall status */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={onRunChecks} disabled={checking} className="gap-2">
          {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {checking ? 'Checking…' : health ? 'Re-check' : 'Run Health Checks'}
        </Button>
        {health && !checking && (
          <div className="flex items-center gap-2">
            <OverallIcon className={cn('w-4 h-4', overallCfg.color)} />
            <span className={cn('text-sm font-medium capitalize', overallCfg.color)}>
              System {health.overall}
            </span>
            <span className="text-xs text-muted-foreground">
              — checked {new Date(health.checkedAt).toLocaleTimeString()}
            </span>
          </div>
        )}
      </div>

      {/* Service rows */}
      {health && (
        <div className="space-y-2">
          <ServiceRow name="API Gateway" {...health.services.apiGateway} />
          <ServiceRow name="Database" {...health.services.database} />
          <ServiceRow name="Elasticsearch" {...health.services.elasticsearch} />
          <ServiceRow name="Publish API" {...health.services.publishApi} />
        </div>
      )}

      {/* Blockers */}
      {health && health.blockers.length > 0 && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-destructive" />
            <span className="text-sm font-semibold text-destructive">Blockers — publish cannot proceed</span>
          </div>
          <ul className="space-y-1">
            {health.blockers.map((b, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-destructive/90">
                <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {b}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Warnings */}
      {health && health.warnings.length > 0 && (
        <div className="p-4 rounded-lg bg-warning/10 border border-warning/30 space-y-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning" />
            <span className="text-sm font-semibold text-warning">Warnings</span>
          </div>
          <ul className="space-y-1">
            {health.warnings.map((w, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-warning/90">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* All clear */}
      {health && health.canProceed && health.blockers.length === 0 && !checking && (
        <div className="p-3 rounded-lg bg-success/10 border border-success/30 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-success" />
          <span className="text-sm text-success font-medium">All critical services are healthy — ready to publish.</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <Button variant="outline" onClick={onCancel}>
          Back
        </Button>
        <Button
          variant="glow"
          className="flex-1"
          onClick={onProceed}
          disabled={checking || (health != null && !health.canProceed)}
        >
          {health && !health.canProceed
            ? 'Cannot Proceed — Fix Blockers'
            : health
              ? 'Proceed to Publish'
              : 'Skip & Proceed'}
        </Button>
      </div>
    </div>
  );
}
