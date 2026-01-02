import { PublishHistory as PublishHistoryType } from '@/types/publish';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Package, Store, FileText, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface PublishHistoryProps {
  history: PublishHistoryType[];
  onViewDetails?: (id: string) => void;
}

export function PublishHistory({ history, onViewDetails }: PublishHistoryProps) {
  const typeIcons = {
    catalog: Package,
    store: Store,
    cms: FileText,
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
        <Clock className="w-4 h-4 text-muted-foreground" />
        Recent Publish History
      </h3>
      
      <div className="space-y-2">
        {history.map((item) => {
          const Icon = typeIcons[item.type];
          
          return (
            <button
              key={item.id}
              onClick={() => onViewDetails?.(item.id)}
              className={cn(
                "w-full flex items-center justify-between p-3 rounded-lg border transition-all text-left",
                "hover:border-primary/50 hover:bg-accent/30",
                "border-border bg-card"
              )}
            >
              <div className="flex items-center gap-3">
                <div className={cn(
                  "p-2 rounded-lg",
                  item.status === 'completed' ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                )}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-foreground text-sm">{item.targetName}</h4>
                    <Badge variant={item.status === 'completed' ? 'success' : 'destructive'} className="text-xs">
                      {item.status === 'completed' ? (
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                      ) : (
                        <XCircle className="w-3 h-3 mr-1" />
                      )}
                      {item.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(new Date(item.startTime), 'MMM d, HH:mm')} · {item.duration}
                  </p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground capitalize">{item.type}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
