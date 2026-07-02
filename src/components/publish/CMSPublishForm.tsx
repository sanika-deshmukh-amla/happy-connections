import { useState } from 'react';
import { Portal, PublishOptions } from '@/types/publish';
import { useStores } from '@/hooks/useStores';
import { usePortals } from '@/hooks/usePortals';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { FileText, Clock, Store, Rocket, AlertCircle, Loader2, ChevronLeft, Info } from 'lucide-react';
import { format } from 'date-fns';

interface CMSPublishFormProps {
  onPublish: (portalId: string, portalName: string, options?: PublishOptions) => void;
  disabled?: boolean;
}

export function CMSPublishForm({ onPublish, disabled }: CMSPublishFormProps) {
  const { stores, loading: storesLoading, error: storesError } = useStores();
  const { portals, loading: portalsLoading, error: portalsError } = usePortals();
  const [selectedStore, setSelectedStore] = useState<string | null>(null);
  const [selectedPortal, setSelectedPortal] = useState<string | null>(null);
  const [showPublishOptions, setShowPublishOptions] = useState(false);
  const [targetPublishState, setTargetPublishState] = useState<'Production' | 'Preview'>('Production');
  const [publishContent, setPublishContent] = useState<'All' | 'CMS' | 'Theme'>('All');
  const [takeFromDraftFirst, setTakeFromDraftFirst] = useState(false);
  
  const filteredPortals = portals.filter(p => p.StoreCode === selectedStore);
  const selectedPortalData = portals.find(p => p.PortalId === selectedPortal);

  const handleStoreChange = (storeId: string) => {
    setSelectedStore(storeId);
    setSelectedPortal(null);
  };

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
            Back to Portal Selection
          </button>

          <div className="p-6 rounded-lg border border-border bg-card space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Are you sure you want to publish?</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Please select publish options &amp; click "Proceed" to perform CMS publish.
              </p>
            </div>

            {/* Target Publish State */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Target Publish State</label>
              <div className="space-y-2">
                {(['Production', 'Preview'] as const).map((state) => (
                  <label key={state} className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors"
                    style={{ borderColor: targetPublishState === state ? 'hsl(var(--primary))' : undefined, backgroundColor: targetPublishState === state ? 'hsl(var(--primary)/0.05)' : undefined }}>
                    <input type="radio" name="cmsTargetState" value={state} checked={targetPublishState === state} onChange={() => setTargetPublishState(state)} className="w-4 h-4" />
                    <span className="font-medium text-foreground">{state === 'Production' ? 'Production & Preview' : 'Preview Only'}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Publish Content */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Publish Content</label>
              <div className="space-y-2">
                {([['All', 'All Content'], ['CMS', 'CMS Only'], ['Theme', 'Theme Only']] as const).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors"
                    style={{ borderColor: publishContent === value ? 'hsl(var(--primary))' : undefined, backgroundColor: publishContent === value ? 'hsl(var(--primary)/0.05)' : undefined }}>
                    <input type="radio" name="cmsPublishContent" value={value} checked={publishContent === value} onChange={() => setPublishContent(value)} className="w-4 h-4" />
                    <span className="font-medium text-foreground">{label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Take From Draft First */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-foreground">Draft Options</label>
              <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors">
                <input type="checkbox" checked={takeFromDraftFirst} onChange={(e) => setTakeFromDraftFirst(e.target.checked)} className="w-4 h-4" />
                <span className="font-medium text-foreground">Take From Draft First</span>
              </label>
            </div>

            {/* Note */}
            <div className="p-4 rounded-lg bg-info/10 border border-info/20 flex gap-3">
              <Info className="w-5 h-5 text-info flex-shrink-0 mt-0.5" />
              <p className="text-sm text-info">CMS publish will update page templates, content, and theme files for the selected portal.</p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowPublishOptions(false)} disabled={disabled}>Cancel</Button>
              <Button variant="glow" className="flex-1" disabled={disabled}
                onClick={() => {
                  if (selectedPortal && selectedPortalData) {
                    onPublish(selectedPortal, selectedPortalData.name, {
                      targetPublishState, publishContent, takeFromDraftFirst,
                      portalId: selectedPortalData.PortalId,
                    });
                    setShowPublishOptions(false);
                  }
                }}
              >
                <Rocket className="w-4 h-4" />
                Proceed to Publish
              </Button>
            </div>
          </div>
        </div>
      ) : (
        // Store + Portal Selection View
        <>
      {/* Store Selection */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          1. Select Store
        </label>
        
        {/* Loading State */}
        {storesLoading && (
          <div className="flex items-center justify-center p-8 border border-dashed border-border rounded-lg bg-muted/30">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
            <p className="text-sm text-muted-foreground">Loading stores...</p>
          </div>
        )}

        {/* Error State */}
        {storesError && !storesLoading && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <h5 className="font-medium text-destructive">Failed to load stores</h5>
              <p className="text-sm text-destructive/80 mt-1">{storesError}</p>
              <p className="text-xs text-muted-foreground mt-2">Make sure the API is running at the configured endpoint.</p>
            </div>
          </div>
        )}

        {/* Stores List */}
        {!storesLoading && !storesError && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {stores.length > 0 ? (
              stores.map((store) => (
                <button
                  key={store.StoreCode}
                  onClick={() => handleStoreChange(store.StoreCode)}
                  disabled={disabled}
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-lg border transition-all text-left",
                    "hover:border-primary/50 hover:bg-accent/30",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    selectedStore === store.StoreCode 
                      ? "border-primary bg-primary/5" 
                      : "border-border bg-card"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-lg",
                    selectedStore === store.StoreCode ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                  )}>
                    <Store className="w-4 h-4" />
                  </div>
                  <span className="font-medium text-foreground">{store.name}</span>
                </button>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No stores available</p>
            )}
          </div>
        )}
      </div>

      {/* Portal Selection */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-3">
          2. Select Portal
        </label>
        
        {/* Loading State */}
        {portalsLoading && (
          <div className="flex items-center justify-center p-8 border border-dashed border-border rounded-lg bg-muted/30">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
            <p className="text-sm text-muted-foreground">Loading portals...</p>
          </div>
        )}

        {/* Error State */}
        {portalsError && !portalsLoading && (
          <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <h5 className="font-medium text-destructive">Failed to load portals</h5>
              <p className="text-sm text-destructive/80 mt-1">{portalsError}</p>
              <p className="text-xs text-muted-foreground mt-2">Make sure the API is running at the configured endpoint.</p>
            </div>
          </div>
        )}

        {/* Portals List */}
        {!portalsLoading && !portalsError && (
          <>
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
                    key={portal.PortalId}
                    portal={portal}
                    selected={selectedPortal === portal.PortalId}
                    onSelect={() => setSelectedPortal(portal.PortalId)}
                    disabled={disabled}
                  />
                ))}
              </div>
            )}
          </>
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
        onClick={() => selectedPortal && selectedPortalData && setShowPublishOptions(true)}
        disabled={!selectedPortal || disabled || storesLoading || portalsLoading}
      >
        <Rocket className="w-5 h-5" />
        Start CMS Publish
      </Button>
        </>
      )}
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
