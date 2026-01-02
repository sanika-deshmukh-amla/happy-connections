import { useState } from 'react';
import { Portal } from '@/types/publish';
import { mockPortals, mockStores } from '@/data/mockData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { FileText, Clock, Store, Rocket, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

interface CMSPublishFormProps {
  onPublish: (portalId: string) => void;
  disabled?: boolean;
}

export function CMSPublishForm({ onPublish, disabled }: CMSPublishFormProps) {
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [selectedPortal, setSelectedPortal] = useState<string | null>(null);
  
  const filteredPortals = mockPortals.filter(p => p.storeId === selectedStore);
  const selectedPortalData = mockPortals.find(p => p.id === selectedPortal);

  const handleStoreChange = (storeId: string) => {
    setSelectedStore(storeId);
    setSelectedPortal(null);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Store Selection */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          1. Select Store
        </label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {mockStores.map((store) => (
            <button
              key={store.id}
              onClick={() => handleStoreChange(store.id)}
              disabled={disabled}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg border transition-all text-left",
                "hover:border-primary/50 hover:bg-accent/30",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                selectedStore === store.id 
                  ? "border-primary bg-primary/5" 
                  : "border-border bg-card"
              )}
            >
              <div className={cn(
                "p-2 rounded-lg",
                selectedStore === store.id ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              )}>
                <Store className="w-4 h-4" />
              </div>
              <span className="font-medium text-foreground">{store.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Portal Selection */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          2. Select Portal
        </label>
        {!selectedStore ? (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-warning/10 border border-warning/30 text-warning">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">Please select a store first to view available portals</span>
          </div>
        ) : filteredPortals.length === 0 ? (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-muted border border-border text-muted-foreground">
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">No portals available for this store</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredPortals.map((portal) => (
              <PortalItem
                key={portal.id}
                portal={portal}
                selected={selectedPortal === portal.id}
                onSelect={() => setSelectedPortal(portal.id)}
                disabled={disabled}
              />
            ))}
          </div>
        )}
      </div>

      {selectedPortalData && (
        <div className="p-4 rounded-lg bg-accent/50 border border-border animate-slide-up">
          <h4 className="text-sm font-medium text-foreground mb-3">Publish Summary</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Portal:</span>
              <p className="font-medium text-foreground">{selectedPortalData.name}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Store:</span>
              <p className="font-medium text-foreground">{selectedPortalData.storeName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Est. Duration:</span>
              <p className="font-medium text-foreground">~3-5 min</p>
            </div>
            <div>
              <span className="text-muted-foreground">Operations:</span>
              <p className="font-medium text-foreground">CMS Content + Templates</p>
            </div>
          </div>
        </div>
      )}

      <Button
        variant="glow"
        size="lg"
        className="w-full"
        onClick={() => selectedPortal && onPublish(selectedPortal)}
        disabled={!selectedPortal || disabled}
      >
        <Rocket className="w-5 h-5" />
        Start CMS Publish
      </Button>
    </div>
  );
}

function PortalItem({ 
  portal, 
  selected, 
  onSelect, 
  disabled 
}: { 
  portal: Portal; 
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
          <FileText className="w-4 h-4" />
        </div>
        <div className="text-left">
          <h4 className="font-medium text-foreground">{portal.name}</h4>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Store className="w-3 h-3" />
              {portal.storeName}
            </span>
            {portal.lastPublished && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {format(new Date(portal.lastPublished), 'MMM d, HH:mm')}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!portal.lastPublished && (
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
