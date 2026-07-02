import { useState, useMemo } from 'react';
import { Store, PublishOptions } from '@/types/publish';
import { useStores } from '@/hooks/useStores';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { Store as StoreIcon, Clock, Globe, Rocket, Search, AlertCircle, Loader2, ChevronLeft, Info } from 'lucide-react';
import { format } from 'date-fns';

interface StorePublishFormProps {
  onPublish: (storeId: string, storeName: string, options?: PublishOptions) => void;
  disabled?: boolean;
}

export function StorePublishForm({ onPublish, disabled }: StorePublishFormProps) {
  const { stores, loading, error } = useStores();
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPublishOptions, setShowPublishOptions] = useState(false);
  const [targetPublishState, setTargetPublishState] = useState<'Production' | 'Preview'>('Production');
  const [takeFromDraftFirst, setTakeFromDraftFirst] = useState(false);
  
  const selectedStoreData = stores.find(s => s.StoreCode === selectedStore);

  const filteredStores = useMemo(() => {
    if (!searchQuery.trim()) return stores;
    const query = searchQuery.toLowerCase();
    return stores.filter(store => 
      store.name.toLowerCase().includes(query) ||
      store.StoreCode.toLowerCase().includes(query)
    );
  }, [searchQuery, stores]);

  return (
    <div className="space-y-6 animate-slide-up">
      {showPublishOptions ? (
        // Publish Options Confirmation View
        <div className="space-y-6">
          <button
            onClick={() => setShowPublishOptions(false)}
            className="flex items-center gap-2 text-sm font-medium text-primary hover:underline mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Store Selection
          </button>

          <div className="p-6 rounded-lg border border-border bg-card space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Are you sure you want to publish?
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Please select publish options &amp; click "Proceed" to perform store publish.
              </p>
            </div>

            {/* Target Publish State */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Target Publish State</label>
              <div className="space-y-2">
                {(['Production', 'Preview'] as const).map((state) => (
                  <label
                    key={state}
                    className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors"
                    style={{
                      borderColor: targetPublishState === state ? 'hsl(var(--primary))' : undefined,
                      backgroundColor: targetPublishState === state ? 'hsl(var(--primary)/0.05)' : undefined,
                    }}
                  >
                    <input
                      type="radio"
                      name="storeTargetState"
                      value={state}
                      checked={targetPublishState === state}
                      onChange={() => setTargetPublishState(state)}
                      className="w-4 h-4"
                    />
                    <span className="font-medium text-foreground">{state === 'Production' ? 'Production & Preview' : 'Preview Only'}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Take From Draft First */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Draft Options</label>
              <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors">
                <input
                  type="checkbox"
                  checked={takeFromDraftFirst}
                  onChange={(e) => setTakeFromDraftFirst(e.target.checked)}
                  className="w-4 h-4"
                />
                <span className="font-medium text-foreground">Take From Draft First</span>
              </label>
            </div>

            {/* Note */}
            <div className="p-4 rounded-lg bg-info/10 border border-info/20 flex gap-3">
              <Info className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
              <p className="text-sm text-info">
                Store publish will update configurations, themes, and pricing rules for all locales.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowPublishOptions(false)} disabled={disabled}>
                Cancel
              </Button>
              <Button
                variant="glow"
                onClick={() => {
                  if (selectedStore && selectedStoreData) {
                    onPublish(selectedStore, selectedStoreData.name, {
                      targetPublishState,
                      takeFromDraftFirst,
                      portalId: selectedStoreData.PortalId,
                    });
                    setShowPublishOptions(false);
                  }
                }}
                disabled={disabled}
                className="flex-1"
              >
                <Rocket className="w-4 h-4" />
                Proceed to Publish
              </Button>
            </div>
          </div>
        </div>
      ) : (
        // Store Selection View
        <>
        <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          Select Store
        </label>

        {loading && (
          <div className="flex items-center justify-center p-8 border border-dashed border-border rounded-lg bg-muted/30">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
            <p className="text-sm text-muted-foreground">Loading stores...</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <h5 className="font-medium text-destructive">Failed to load stores</h5>
              <p className="text-sm text-destructive/80 mt-1">{error}</p>
              <p className="text-xs text-muted-foreground mt-2">Make sure the API is running at the configured endpoint.</p>
            </div>
          </div>
        )}

        {/* Stores List */}
        {!loading && !error && (
          <>
            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search stores..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                disabled={disabled}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto">
              {filteredStores.length > 0 ? (
                filteredStores.map((store) => (
                  <StoreItem
                    key={store.StoreCode}
                    store={store}
                    selected={selectedStore === store.StoreCode}
                    onSelect={() => setSelectedStore(store.StoreCode)}
                    disabled={disabled}
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {stores.length === 0 
                    ? 'No stores available' 
                    : `No stores found matching "${searchQuery}"`}
                </p>
              )}
            </div>
          </>
        )}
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
              <p className="font-medium text-foreground">{selectedStoreData.StoreCode}</p>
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
        onClick={() => selectedStore && selectedStoreData && setShowPublishOptions(true)}
        disabled={!selectedStore || disabled || loading}
      >
        <Rocket className="w-5 h-5" />
        Start Store Publish
      </Button>
        </>
      )}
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
              {store.StoreCode}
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
