import { useState, useMemo } from 'react';
import { PublishHistory as PublishHistoryType } from '@/types/publish';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Package, Store, FileText, CheckCircle2, XCircle, Clock, Search } from 'lucide-react';
import { format } from 'date-fns';
import { PublishHistoryDetail } from './PublishHistoryDetail';

interface PublishHistoryProps {
  history: PublishHistoryType[];
}

export function PublishHistory({ history }: PublishHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<PublishHistoryType | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const typeIcons = {
    catalog: Package,
    store: Store,
    cms: FileText,
  };

  const filteredHistory = useMemo(() => {
    if (!searchQuery.trim()) return history;
    const query = searchQuery.toLowerCase();
    return history.filter(item => 
      item.targetName.toLowerCase().includes(query) ||
      item.type.toLowerCase().includes(query) ||
      item.status.toLowerCase().includes(query)
    );
  }, [history, searchQuery]);

  const handleViewDetails = (item: PublishHistoryType) => {
    setSelectedItem(item);
    setDetailOpen(true);
  };

  return (
    <>
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
          <Clock className="w-4 h-4 text-muted-foreground" />
          Recent Publish History
        </h3>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search history..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {filteredHistory.length > 0 ? (
            filteredHistory.map((item) => {
              const Icon = typeIcons[item.type];
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleViewDetails(item)}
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
                      {item.username && (
                        <p className="text-xs text-muted-foreground mt-0.5">By: {item.username}</p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground capitalize">{item.type}</span>
                </button>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No history found matching "{searchQuery}"
            </p>
          )}
        </div>
      </div>

      <PublishHistoryDetail
        item={selectedItem}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </>
  );
}
