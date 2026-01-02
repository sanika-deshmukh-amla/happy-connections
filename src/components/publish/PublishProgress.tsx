import { PublishJob, PublishLog } from '@/types/publish';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { 
  CheckCircle2, 
  XCircle, 
  Loader2, 
  Clock, 
  AlertTriangle,
  RotateCw,
  X,
  Info,
  Package,
  Database
} from 'lucide-react';
import { format } from 'date-fns';

interface PublishProgressProps {
  job: PublishJob;
  onRetry: () => void;
  onCancel: () => void;
}

export function PublishProgress({ job, onRetry, onCancel }: PublishProgressProps) {
  const statusConfig = {
    idle: { icon: Clock, color: 'text-muted-foreground', badge: 'muted' as const },
    queued: { icon: Clock, color: 'text-warning', badge: 'warning' as const },
    in_progress: { icon: Loader2, color: 'text-primary', badge: 'info' as const },
    completed: { icon: CheckCircle2, color: 'text-success', badge: 'success' as const },
    failed: { icon: XCircle, color: 'text-destructive', badge: 'destructive' as const },
  };

  const config = statusConfig[job.status];
  const StatusIcon = config.icon;

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Status Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-lg",
            job.status === 'in_progress' && "bg-primary/20",
            job.status === 'completed' && "bg-success/20",
            job.status === 'failed' && "bg-destructive/20",
            job.status === 'queued' && "bg-warning/20"
          )}>
            <StatusIcon className={cn(
              "w-5 h-5",
              config.color,
              job.status === 'in_progress' && "animate-spin"
            )} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{job.targetName}</h3>
            <p className="text-sm text-muted-foreground capitalize">{job.type} Publish</p>
          </div>
        </div>
        <Badge variant={config.badge} className="capitalize">
          {job.status.replace('_', ' ')}
        </Badge>
      </div>

      {/* Progress Bar */}
      {(job.status === 'in_progress' || job.status === 'queued') && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{job.progress.stage}</span>
            <span className="font-medium text-foreground">{job.progress.percent}%</span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div 
              className={cn(
                "h-full rounded-full transition-all duration-500 ease-out",
                job.status === 'in_progress' 
                  ? "bg-primary progress-striped" 
                  : "bg-warning"
              )}
              style={{ width: `${job.progress.percent}%` }}
            />
          </div>
          <p className="text-sm text-muted-foreground">{job.progress.message}</p>
        </div>
      )}

      {/* Indexing Details */}
      {job.progress.details && job.status === 'in_progress' && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-lg bg-accent/50 border border-border">
          <StatCard 
            icon={Package} 
            label="Total Products" 
            value={job.progress.details.totalProducts?.toLocaleString() || '-'} 
          />
          <StatCard 
            icon={CheckCircle2} 
            label="Indexed" 
            value={job.progress.details.indexedProducts?.toLocaleString() || '-'} 
            color="text-success"
          />
          <StatCard 
            icon={Database} 
            label="Remaining" 
            value={job.progress.details.remainingProducts?.toLocaleString() || '-'} 
            color="text-warning"
          />
          <StatCard 
            icon={Clock} 
            label="Est. Time" 
            value={job.progress.details.estimatedTime || '-'} 
          />
        </div>
      )}

      {/* Error Display */}
      {job.status === 'failed' && job.error && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-medium text-destructive">Publish Failed</h4>
              <p className="text-sm text-destructive/80">{job.error.message}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>Stage: <span className="text-foreground">{job.error.stage}</span></span>
            <span>Correlation ID: <code className="font-mono text-foreground">{job.error.correlationId}</code></span>
          </div>
        </div>
      )}

      {/* Completed Status */}
      {job.status === 'completed' && (
        <div className="p-4 rounded-lg bg-success/10 border border-success/30">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-success" />
            <div>
              <h4 className="font-medium text-success">Publish Completed Successfully</h4>
              <p className="text-sm text-success/80">
                Completed at {format(new Date(job.endTime || ''), 'MMM d, yyyy HH:mm:ss')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Time Info */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          Started: {format(new Date(job.startTime), 'HH:mm:ss')}
        </span>
        {job.endTime && (
          <span>
            Duration: {calculateDuration(job.startTime, job.endTime)}
          </span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        {job.status === 'failed' && (
          <Button onClick={onRetry} variant="glow" className="flex-1">
            <RotateCw className="w-4 h-4" />
            Retry Publish
          </Button>
        )}
        {(job.status === 'in_progress' || job.status === 'queued') && (
          <Button onClick={onCancel} variant="destructive" className="flex-1">
            <X className="w-4 h-4" />
            Cancel
          </Button>
        )}
      </div>

      {/* Logs Section */}
      <div className="space-y-3">
        <h4 className="text-sm font-medium text-foreground">Activity Log</h4>
        <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-border bg-card p-3">
          {job.logs.map((log, index) => (
            <LogEntry key={index} log={log} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  color = 'text-foreground' 
}: { 
  icon: React.ElementType; 
  label: string; 
  value: string;
  color?: string;
}) {
  return (
    <div className="text-center">
      <Icon className={cn("w-4 h-4 mx-auto mb-1", color)} />
      <p className={cn("text-lg font-semibold", color)}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function LogEntry({ log }: { log: PublishLog }) {
  const iconConfig = {
    info: { icon: Info, color: 'text-primary' },
    warning: { icon: AlertTriangle, color: 'text-warning' },
    error: { icon: XCircle, color: 'text-destructive' },
    success: { icon: CheckCircle2, color: 'text-success' },
  };

  const config = iconConfig[log.level];
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-2 text-sm">
      <Icon className={cn("w-4 h-4 shrink-0 mt-0.5", config.color)} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground font-mono text-xs">
            {format(new Date(log.timestamp), 'HH:mm:ss')}
          </span>
          <span className="text-foreground">{log.message}</span>
        </div>
        {log.details && (
          <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
        )}
      </div>
    </div>
  );
}

function calculateDuration(start: string, end: string): string {
  const diff = new Date(end).getTime() - new Date(start).getTime();
  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${minutes}m ${seconds}s`;
}
