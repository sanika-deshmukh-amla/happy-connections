import { PublishJob } from '@/types/publish';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  CheckCircle2, XCircle, Loader2, Clock, RotateCw, X,
  Package, Store, FileText, AlertTriangle, Layers, Trash2,
} from 'lucide-react';
import { format } from 'date-fns';

interface JobQueuePanelProps {
  jobs: PublishJob[];
  activeJobId?: string | null;
  onCancel: (jobId: string) => void;
  onRetry: (jobId: string) => void;
  onRemove: (jobId: string) => void;
  onClearCompleted: () => void;
  onSelectJob: (job: PublishJob) => void;
  selectedJobId?: string | null;
}

const typeIcon = { catalog: Package, store: Store, cms: FileText };

const statusConfig = {
  idle:       { icon: Clock,       color: 'text-muted-foreground', badge: 'muted' as const,       label: 'Idle' },
  queued:     { icon: Clock,       color: 'text-warning',          badge: 'warning' as const,      label: 'Queued' },
  in_progress:{ icon: Loader2,     color: 'text-primary',          badge: 'info' as const,         label: 'Running' },
  retrying:   { icon: RotateCw,    color: 'text-warning',          badge: 'warning' as const,      label: 'Retrying' },
  completed:  { icon: CheckCircle2,color: 'text-success',          badge: 'success' as const,      label: 'Done' },
  failed:     { icon: XCircle,     color: 'text-destructive',      badge: 'destructive' as const,  label: 'Failed' },
  cancelled:  { icon: XCircle,     color: 'text-muted-foreground', badge: 'muted' as const,        label: 'Cancelled' },
};

const errorTypeLabel: Record<string, string> = {
  elasticsearch: 'Elasticsearch',
  memory: 'Memory',
  timeout: 'Timeout / Stuck',
  network: 'Network',
  process: 'Process',
  unknown: 'Error',
};

export function JobQueuePanel({
  jobs,
  onCancel,
  onRetry,
  onRemove,
  onClearCompleted,
  onSelectJob,
  selectedJobId,
}: JobQueuePanelProps) {
  const hasCompleted = jobs.some(j => j.status === 'completed' || j.status === 'failed');
  const active = jobs.filter(j => j.status === 'in_progress' || j.status === 'queued' || j.status === 'retrying');
  const done = jobs.filter(j => j.status === 'completed' || j.status === 'failed');

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">Job Queue</h3>
          {active.length > 0 && (
            <Badge variant="info" className="text-xs">{active.length} active</Badge>
          )}
        </div>
        {hasCompleted && (
          <Button variant="ghost" size="sm" onClick={onClearCompleted} className="h-7 px-2 text-xs text-muted-foreground gap-1">
            <Trash2 className="w-3 h-3" />
            Clear done
          </Button>
        )}
      </div>

      {jobs.length === 0 && (
        <div className="py-6 text-center text-sm text-muted-foreground border border-dashed border-border rounded-lg">
          No jobs yet. Submit a publish to begin.
        </div>
      )}

      {/* Active Jobs */}
      {active.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active</p>
          {active.map(job => <JobRow key={job.id} job={job} isSelected={job.id === selectedJobId} onSelect={onSelectJob} onCancel={onCancel} onRetry={onRetry} onRemove={onRemove} />)}
        </div>
      )}

      {/* Completed Jobs */}
      {done.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Completed</p>
          {done.map(job => <JobRow key={job.id} job={job} isSelected={job.id === selectedJobId} onSelect={onSelectJob} onCancel={onCancel} onRetry={onRetry} onRemove={onRemove} />)}
        </div>
      )}
    </div>
  );
}

// ─── Single row ───────────────────────────────────────────────────────────────

function JobRow({
  job,
  isSelected,
  onSelect,
  onCancel,
  onRetry,
  onRemove,
}: {
  job: PublishJob;
  isSelected: boolean;
  onSelect: (j: PublishJob) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const sc = statusConfig[job.status] ?? statusConfig.idle;
  const StatusIcon = sc.icon;
  const TypeIcon = typeIcon[job.type] ?? Package;
  const isRunning = job.status === 'in_progress';
  const canCancel = job.status === 'in_progress' || job.status === 'queued' || job.status === 'retrying';
  const canRetry = job.status === 'failed';
  const canRemove = job.status === 'completed' || job.status === 'failed';

  return (
    <div
      onClick={() => onSelect(job)}
      className={cn(
        'relative flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all group',
        isSelected ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40 hover:bg-accent/20',
      )}
    >
      {/* Progress stripe */}
      {isRunning && (
        <div
          className="absolute bottom-0 left-0 h-0.5 bg-primary rounded-bl-lg transition-all duration-700"
          style={{ width: `${job.progress.percent}%` }}
        />
      )}

      <div className={cn('p-1.5 rounded-md mt-0.5 shrink-0',
        job.status === 'in_progress' && 'bg-primary/15',
        job.status === 'completed' && 'bg-success/15',
        job.status === 'failed' && 'bg-destructive/15',
        (job.status === 'queued' || job.status === 'retrying') && 'bg-warning/15',
      )}>
        <TypeIcon className="w-3.5 h-3.5 text-muted-foreground" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-foreground truncate">{job.targetName}</span>
          <Badge variant={sc.badge} className="text-xs capitalize shrink-0">{sc.label}</Badge>
          {job.retryCount != null && job.retryCount > 0 && (
            <span className="text-xs text-muted-foreground">retry #{job.retryCount}</span>
          )}
        </div>

        {isRunning && (
          <div className="mt-1">
            <p className="text-xs text-muted-foreground truncate">{job.progress.stage} — {job.progress.percent}%</p>
          </div>
        )}

        {job.status === 'failed' && job.error && (
          <div className="mt-1 flex items-center gap-1.5 text-xs text-destructive">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {job.error.errorType ? `[${errorTypeLabel[job.error.errorType]}] ` : ''}{job.error.message}
            </span>
          </div>
        )}

        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1 capitalize">
            <TypeIcon className="w-3 h-3" />{job.type}
          </span>
          <StatusIcon className={cn('w-3 h-3', sc.color, isRunning && 'animate-spin')} />
          <span>{format(new Date(job.startTime), 'HH:mm:ss')}</span>
          {job.endTime && (
            <span>{Math.round((new Date(job.endTime).getTime() - new Date(job.startTime).getTime()) / 1000)}s</span>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
        {canCancel && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => onCancel(job.id)} title="Cancel">
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
        {canRetry && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={() => onRetry(job.id)} title="Retry">
            <RotateCw className="w-3.5 h-3.5" />
          </Button>
        )}
        {canRemove && (
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => onRemove(job.id)} title="Remove">
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
