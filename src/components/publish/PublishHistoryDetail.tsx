import { PublishHistory } from '@/types/publish';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { LogViewer } from './LogViewer';
import { Package, Store, FileText, CheckCircle2, XCircle, Clock, Database, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface PublishHistoryDetailProps {
  item: PublishHistory | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PublishHistoryDetail({ item, open, onOpenChange }: PublishHistoryDetailProps) {
  if (!item) return null;

  const typeIcons = {
    catalog: Package,
    store: Store,
    cms: FileText,
  };

  const Icon = typeIcons[item.type];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className={cn(
              "p-2 rounded-lg",
              item.status === 'completed' ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
            )}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-lg">{item.targetName}</span>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={item.status === 'completed' ? 'success' : 'destructive'}>
                  {item.status === 'completed' ? (
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                  ) : (
                    <XCircle className="w-3 h-3 mr-1" />
                  )}
                  {item.status}
                </Badge>
                <span className="text-xs text-muted-foreground capitalize">{item.type} publish</span>
                {item.username && (
                  <span className="text-xs text-muted-foreground">By: {item.username}</span>
                )}
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {/* Time Information */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Clock className="w-3 h-3" />
                Start Time
              </div>
              <p className="text-sm font-medium">{format(new Date(item.startTime), 'MMM d, yyyy HH:mm:ss')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Clock className="w-3 h-3" />
                End Time
              </div>
              <p className="text-sm font-medium">{format(new Date(item.endTime), 'MMM d, yyyy HH:mm:ss')}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Clock className="w-3 h-3" />
                Duration
              </div>
              <p className="text-sm font-medium">{item.duration}</p>
            </div>
          </div>

          {/* Record Statistics - Show for completed */}
          {item.status === 'completed' && item.details && (
            <div className="p-4 rounded-lg bg-success/5 border border-success/20">
              <div className="flex items-center gap-2 mb-3">
                <Database className="w-4 h-4 text-success" />
                <h4 className="font-medium text-success">Processing Summary</h4>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-2xl font-bold text-foreground">{item.details.totalRecords.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Total Records</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-success">{item.details.processedRecords.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Successfully Processed</p>
                </div>
                {item.details.failedRecords !== undefined && item.details.failedRecords > 0 && (
                  <div>
                    <p className="text-2xl font-bold text-warning">{item.details.failedRecords.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Skipped/Warnings</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Error Details - Show for failed */}
          {item.status === 'failed' && item.error && (
            <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/20">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                <h4 className="font-medium text-destructive">Error Details</h4>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-xs text-muted-foreground">Error Message</p>
                  <p className="text-sm font-medium text-destructive">{item.error.message}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Failed Stage</p>
                    <p className="text-sm font-medium">{item.error.stage}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Correlation ID</p>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{item.error.correlationId}</code>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Logs */}
          <LogViewer logs={item.logs} title="Publish Logs" />

          {/* Raw JSON Details */}
          {item.rawData && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-foreground">Record JSON Details</h4>
              <pre className="text-xs bg-muted/50 border rounded-lg p-3 overflow-auto whitespace-pre-wrap break-all">
                {JSON.stringify(item.rawData, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
