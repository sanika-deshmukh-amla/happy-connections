import { useState } from 'react';
import { Store } from '@/types/publish';
import { mockStores } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Store as StoreIcon, Clock, Globe, Rocket } from 'lucide-react';
import { format } from 'date-fns';

interface StorePublishFormProps {
  onPublish: (storeId: string) => void;
  disabled?: boolean;
}

export function StorePublishForm({ onPublish, disabled }: StorePublishFormProps) {
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  
  const selectedStoreData = mockStores.find(s => s.id === selectedStore);

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Select Store
        </label>
        <div className="grid grid-cols-1 gap-3">
          {mockStores.map((store) => (
            <StoreItem
              key={store.id}
              store={store}
              selected={selectedStore === store.id}
              onSelect={() => setSelectedStore(store.id)}
              disabled={disabled}
            />
          ))}
        </div>
      </div>

      {selectedStoreData && (
        <div className="p-4 rounded-lg bg-accent/50 border border-border animate-slide-up">
          <h4 className="text-sm font-medium text-foreground mb-3">Publish Summary</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Store:</span>
              <p className="font-medium text-foreground">{selectedStoreData.name}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Domain:</span>
              <p className="font-medium text-foreground">{selectedStoreData.domain}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Est. Duration:</span>
              <p className="font-medium text-foreground">~8-12 min</p>
            </div>
            <div>
              <span className="text-muted-foreground">Operations:</span>
              <p className="font-medium text-foreground">Config + Themes + Pricing</p>
            </div>
          </div>
        </div>
      )}

      <Button
        variant="glow"
        size="lg"
        className="w-full"
        onClick={() => selectedStore && onPublish(selectedStore)}
        disabled={!selectedStore || disabled}
      >
        <Rocket className="w-5 h-5" />
        Start Store Publish
      </Button>
    </div>
  );
}

function StoreItem({ 
  store, 
  selected, 
  onSelect, 
  disabled 
}: { 
  store: Store; 
  selected: boolean; 
  onSelect: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        "flex items-center justify-between p-4 rounded-lg border transition-all",
        "hover:border-primary/50 hover:bg-accent/30",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        selected 
          ? "border-primary bg-primary/5" 
          : "border-border bg-card"
      )}
    >
      <div className="flex items-center gap-4">
        <div className={cn(
          "p-2 rounded-lg",
          selected ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
        )}>
          <StoreIcon className="w-4 h-4" />
        </div>
        <div className="text-left">
          <h4 className="font-medium text-foreground">{store.name}</h4>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Globe className="w-3 h-3" />
              {store.domain}
            </span>
            {store.lastPublished && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {format(new Date(store.lastPublished), 'MMM d, HH:mm')}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!store.lastPublished && (
          <Badge variant="warning">Never Published</Badge>
        )}
        <div className={cn(
          "w-4 h-4 rounded-full border-2 transition-all",
          selected 
            ? "border-primary bg-primary" 
            : "border-muted-foreground"
        )}>
          {selected && (
            <div className="w-full h-full flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" />
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
