import { useState, useMemo } from 'react';
import { Catalog, PublishOptions } from '@/types/publish';
import { useCatalogs } from '@/hooks/useCatalogs';
import { usePublishSummary } from '@/hooks/usePublishSummary';
import { SearchIndexData, useSearchIndexData } from '@/hooks/useSearchIndexData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import {
  Package, Clock, Hash, Rocket, Search, AlertCircle, Loader2,
  ChevronLeft, Info, HardDrive, Cpu, Database, Activity, Server,
  MemoryStick, Layers, TrendingUp, CheckCircle2, AlertTriangle,
  XCircle, WifiOff, RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';

// ── Helpers ───────────────────────────────────────────────────────────────────

function clusterStatusColor(s: string) {
  if (s === 'green')  return 'text-success';
  if (s === 'yellow') return 'text-warning';
  if (s === 'red')    return 'text-destructive';
  return 'text-muted-foreground';
}

function clusterStatusIcon(s: string) {
  if (s === 'green')  return <CheckCircle2 className="w-4 h-4 text-success" />;
  if (s === 'yellow') return <AlertTriangle className="w-4 h-4 text-warning" />;
  if (s === 'red')    return <XCircle className="w-4 h-4 text-destructive" />;
  return <Activity className="w-4 h-4 text-muted-foreground" />;
}

function heapColor(pct: number) {
  if (pct < 60) return 'text-success';
  if (pct < 80) return 'text-warning';
  return 'text-destructive';
}

// Collapsible section
function Section({ title, icon: Icon, children, defaultOpen = true }: {
  title: string; icon: React.ElementType; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <button
        className="w-full flex items-center justify-between px-3 py-2 bg-accent/20 hover:bg-accent/30 transition-colors text-left"
        onClick={() => setOpen(o => !o)}
      >
        <div className="flex items-center gap-2">
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs font-semibold text-foreground uppercase tracking-wide">{title}</span>
        </div>
        <span className="text-muted-foreground text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="p-3 space-y-2">{children}</div>}
    </div>
  );
}

// Two-column info row
function InfoRow({ label, value, mono = false, color }: {
  label: string; value: React.ReactNode; mono?: boolean; color?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-2 py-0.5 border-b border-border/30 last:border-0">
      <span className="text-xs text-muted-foreground shrink-0 min-w-[120px]">{label}</span>
      <span className={cn('text-xs text-right break-all', mono ? 'font-mono text-foreground/80' : 'text-foreground', color)}>
        {value}
      </span>
    </div>
  );
}

// Metric card
function MetricCard({ icon: Icon, label, value, sub, color = 'text-primary' }: {
  icon: React.ElementType; label: string; value: string; sub?: string; color?: string;
}) {
  return (
    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/50">
      <Icon className={cn('w-4 h-4 shrink-0', color)} />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground truncate">{label}</p>
        <p className={cn('text-sm font-semibold', color)}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </div>
  );
}

// ── Main form ─────────────────────────────────────────────────────────────────

interface CatalogPublishFormProps {
  onPublish: (catalogId: string, catalogName: string, options?: PublishOptions) => void;
  disabled?: boolean;
}

export function CatalogPublishForm({ onPublish, disabled }: CatalogPublishFormProps) {
  const { catalogs, loading, error } = useCatalogs();
  const [selectedCatalog, setSelectedCatalog] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPublishOptions, setShowPublishOptions] = useState(false);
  const [revisionType, setRevisionType] = useState<'ProductionAndPreview' | 'PreviewOnly'>('ProductionAndPreview');
  const [publishDraftOnly, setPublishDraftOnly] = useState(false);

  const selectedCatalogData = catalogs.find(c => c.id === selectedCatalog);

  const { summary, loading: summaryLoading, error: summaryError, isConnected, refresh } =
    usePublishSummary(selectedCatalog, selectedCatalogData?.productCount ?? 0);
  const {
    indexData,
    loading: indexLoading,
    error: indexError,
    refresh: refreshIndexData,
  } = useSearchIndexData(selectedCatalog);

  const filteredCatalogs = useMemo(() => {
    if (!searchQuery.trim()) return catalogs;
    const q = searchQuery.toLowerCase();
    return catalogs.filter(c => c.name.toLowerCase().includes(q));
  }, [searchQuery, catalogs]);

  return (
    <div className="space-y-6 animate-slide-up">
      {showPublishOptions ? (
        <PublishOptionsView
          catalog={selectedCatalogData!}
          revisionType={revisionType}
          publishDraftOnly={publishDraftOnly}
          disabled={disabled}
          onRevisionChange={setRevisionType}
          onDraftChange={setPublishDraftOnly}
          onBack={() => setShowPublishOptions(false)}
          onProceed={() => {
            if (selectedCatalog && selectedCatalogData) {
              onPublish(selectedCatalog, selectedCatalogData.name, { revisionType, publishDraftOnly });
              setShowPublishOptions(false);
            }
          }}
        />
      ) : (
        <>
          {/* ── Catalog list ─────────────────────────────────────────────── */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-3">Select Catalog</label>

            {loading && (
              <div className="flex items-center justify-center p-8 border border-dashed border-border rounded-lg bg-muted/30">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mr-2" />
                <p className="text-sm text-muted-foreground">Loading catalogs...</p>
              </div>
            )}

            {error && !loading && (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                <div>
                  <h5 className="font-medium text-destructive">Failed to load catalogs</h5>
                  <p className="text-sm text-destructive/80 mt-1">{error}</p>
                </div>
              </div>
            )}

            {!loading && !error && (
              <>
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search catalogs..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="pl-9"
                    disabled={disabled}
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto">
                  {filteredCatalogs.length > 0 ? (
                    filteredCatalogs.map(catalog => (
                      <CatalogItem
                        key={catalog.id}
                        catalog={catalog}
                        selected={selectedCatalog === catalog.id}
                        onSelect={() => setSelectedCatalog(catalog.id)}
                        disabled={disabled}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      {catalogs.length === 0 ? 'No catalogs available' : `No catalogs found matching "${searchQuery}"`}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {/* ── Publish Summary ──────────────────────────────────────────── */}
          {selectedCatalogData && (
            <PublishSummaryPanel
              catalog={selectedCatalogData}
              summary={summary}
              loading={summaryLoading || indexLoading}
              error={summaryError}
              indexError={indexError}
              isConnected={isConnected}
              indexData={indexData}
              onRefresh={() => {
                refresh();
                refreshIndexData();
              }}
            />
          )}

          <Button
            variant="glow"
            size="lg"
            className="w-full"
            onClick={() => setShowPublishOptions(true)}
            disabled={!selectedCatalog || disabled || loading}
          >
            <Rocket className="w-5 h-5" />
            Start Catalog Publish
          </Button>
        </>
      )}
    </div>
  );
}

// ── Publish Summary Panel ─────────────────────────────────────────────────────

function PublishSummaryPanel({
  catalog, summary, loading, error, indexError, isConnected, indexData, onRefresh,
}: {
  catalog: Catalog;
  summary: ReturnType<typeof usePublishSummary>['summary'];
  loading: boolean;
  error: string | null;
  indexError: string | null;
  isConnected: boolean;
  indexData: SearchIndexData | null;
  onRefresh: () => void;
}) {
  return (
    <div className="space-y-3 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Layers className="w-4 h-4 text-primary" />
          Publish Summary
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
        </h4>
        <div className="flex items-center gap-2">
          {isConnected
            ? <Badge variant="success" className="text-xs">Live data</Badge>
            : <Badge variant="muted" className="text-xs flex items-center gap-1"><WifiOff className="w-2.5 h-2.5" />Estimated</Badge>}
          <button onClick={onRefresh} disabled={loading} className="text-muted-foreground hover:text-foreground transition-colors">
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {error && !isConnected && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground p-2 rounded bg-muted/30 border border-border">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>BFF offline — showing calculated estimates. {error}</span>
        </div>
      )}

      {indexError && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground p-2 rounded bg-muted/30 border border-border">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Search index endpoint unavailable. {indexError}</span>
        </div>
      )}

      {/* ── 1. Basic info ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <MetricCard icon={Package}    label="Selected Catalog"  value={catalog.name}   color="text-foreground" />
        <MetricCard icon={Hash}       label="Products to Index" value={(summary?.productCount ?? catalog.productCount).toLocaleString()} />
        <MetricCard icon={Clock}      label="Est. Duration"     value={summary?.estimatedDuration ?? `~${Math.ceil(catalog.productCount / 2000) + 3} min`} />
        <MetricCard icon={Activity}   label="Operations"        value={`${summary?.operations.length ?? 3} steps`} />
      </div>

      {summary && (
        <>
          {/* Duration basis note */}
          {summary.durationBasis && (
            <p className="text-xs text-muted-foreground italic px-1">{summary.durationBasis}</p>
          )}

          {/* Operations list */}
          <div className="flex flex-wrap gap-1.5">
            {summary.operations.map(op => (
              <span key={op} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">{op}</span>
            ))}
          </div>

          {/* ── 2. Index Information ───────────────────────────────────── */}
          <Section title="Index Information" icon={Database}>
            {indexData ? (
              <>
                <InfoRow label="Index Name" value={indexData.indexName} mono />
                <InfoRow label="Publish Catalog Id" value={String(indexData.publishCatalogId)} />
                <InfoRow label="Catalog Index Id" value={String(indexData.catalogIndexId)} />
                <InfoRow label="Revision Type" value={indexData.revisionType} />
                <InfoRow
                  label="Created"
                  value={indexData.createdDate ? format(new Date(indexData.createdDate), 'MMM d, yyyy HH:mm') : '—'}
                />
                <InfoRow
                  label="Modified"
                  value={indexData.modifiedDate ? format(new Date(indexData.modifiedDate), 'MMM d, yyyy HH:mm') : '—'}
                />
              </>
            ) : summary.indexFound ? (
              <>
                <InfoRow label="Index Name"     value={summary.indexName} mono />
                <InfoRow label="Current Size"   value={summary.indexSize} />
                <InfoRow label="Current Docs"   value={summary.indexDocCount.toLocaleString()} />
                <InfoRow label="Shards / Replicas" value={`${summary.indexShards} / ${summary.indexReplicas}`} />
                <InfoRow label="Health" value={
                  <span className={cn('font-medium capitalize', clusterStatusColor(summary.indexHealth))}>
                    {summary.indexHealth}
                  </span>
                } />
              </>
            ) : (
              <p className="text-xs text-muted-foreground">No index data found for selected catalog.</p>
            )}
            <div className="mt-1 pt-2 border-t border-border/30">
              <InfoRow
                label="Estimated New Size"
                value={<span className="font-semibold text-primary">{summary.estimatedNewSize}</span>}
              />
              <InfoRow
                label="Estimated Growth"
                value={
                  <span className="flex items-center gap-1 text-warning">
                    <TrendingUp className="w-3 h-3" />
                    {summary.estimatedGrowth}
                  </span>
                }
              />
            </div>
          </Section>

          {/* ── 3. Current Elasticsearch Config (cluster + nodes) ──────── */}
          <Section title="Current Elasticsearch Configuration" icon={Activity} defaultOpen>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div className="flex items-center gap-1.5 p-2 rounded bg-muted/30">
                {clusterStatusIcon(summary.clusterStatus)}
                <div>
                  <p className="text-xs text-muted-foreground">Cluster</p>
                  <p className={cn('text-sm font-semibold capitalize', clusterStatusColor(summary.clusterStatus))}>
                    {summary.clusterStatus}
                  </p>
                </div>
              </div>
              <MetricCard icon={Server}      label="Nodes"          value={String(summary.clusterNodes || '—')} color="text-foreground" />
              <MetricCard icon={Layers}      label="Active Shards"  value={String(summary.activeShards || '—')} color="text-foreground" />
              {summary.unassignedShards > 0 && (
                <MetricCard icon={AlertTriangle} label="Unassigned" value={String(summary.unassignedShards)} color="text-warning" />
              )}
            </div>

            {summary.nodeStats.available && (
              <div className="mt-2 space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Node Resources ({summary.nodeStats.nodeCount} nodes)</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <MetricCard
                    icon={MemoryStick}
                    label="JVM Heap"
                    value={`${summary.nodeStats.totalHeapUsedMb.toLocaleString()} MB`}
                    sub={`of ${summary.nodeStats.totalHeapMaxMb.toLocaleString()} MB`}
                    color={heapColor(summary.nodeStats.heapUsagePercent)}
                  />
                  <MetricCard
                    icon={Cpu}
                    label="Heap Usage"
                    value={`${summary.nodeStats.heapUsagePercent}%`}
                    color={heapColor(summary.nodeStats.heapUsagePercent)}
                  />
                  <MetricCard
                    icon={HardDrive}
                    label="Disk Available"
                    value={`${summary.nodeStats.availableDiskGb} GB`}
                    sub={`of ${summary.nodeStats.totalDiskGb} GB`}
                    color="text-foreground"
                  />
                </div>
              </div>
            )}

            {summary.esK8sResources.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium text-muted-foreground mb-1.5">K8s Resource Limits (ES Pods)</p>
                <div className="overflow-x-auto rounded border border-border/50">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/20">
                        <th className="text-left px-2 py-1.5 text-muted-foreground font-medium">Pod</th>
                        <th className="text-left px-2 py-1.5 text-muted-foreground font-medium">CPU Req/Limit</th>
                        <th className="text-left px-2 py-1.5 text-muted-foreground font-medium">Mem Req/Limit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.esK8sResources.map(r => (
                        <tr key={r.podName} className="border-b border-border/30 last:border-0">
                          <td className="px-2 py-1.5 font-mono truncate max-w-[140px]">{r.podName}</td>
                          <td className="px-2 py-1.5">{r.cpuRequest} / {r.cpuLimit}</td>
                          <td className="px-2 py-1.5">{r.memoryRequest} / {r.memoryLimit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Section>

          {/* ── 4. Recommended Elasticsearch Configuration ─────────────── */}
          <Section title="Recommended Elasticsearch Configuration" icon={Server} defaultOpen>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <MetricCard icon={Layers}      label="Shards"    value={String(summary.recommended.shards)} />
              <MetricCard icon={Activity}    label="Replicas"  value={String(summary.recommended.replicas)} />
              <MetricCard icon={MemoryStick} label="JVM Heap"  value={summary.recommended.jvmHeap} />
              <MetricCard icon={HardDrive}   label="Storage"   value={summary.recommended.storage} />
              <MetricCard icon={Server}      label="Min Nodes" value={String(summary.recommended.minNodes)} />
            </div>
            {summary.recommended.reasoning && (
              <p className="text-xs text-muted-foreground mt-1 italic">{summary.recommended.reasoning}</p>
            )}
          </Section>

          {/* ── 5. All ES indices (collapsed by default) ───────────────── */}
          {summary.allIndices.length > 0 && (
            <Section title={`All ES Indices (${summary.allIndices.length})`} icon={Database} defaultOpen={false}>
              <div className="overflow-x-auto rounded border border-border/50">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border/50 bg-muted/20">
                      <th className="text-left px-2 py-1.5 text-muted-foreground font-medium">Index</th>
                      <th className="text-left px-2 py-1.5 text-muted-foreground font-medium">Health</th>
                      <th className="text-right px-2 py-1.5 text-muted-foreground font-medium">Docs</th>
                      <th className="text-right px-2 py-1.5 text-muted-foreground font-medium">Size</th>
                      <th className="text-right px-2 py-1.5 text-muted-foreground font-medium">S/R</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.allIndices.map(idx => (
                      <tr
                        key={idx.indexName}
                        className={cn(
                          'border-b border-border/30 last:border-0',
                          idx.indexName === summary.indexName && 'bg-primary/5',
                        )}
                      >
                        <td className="px-2 py-1.5 font-mono truncate max-w-[180px]" title={idx.indexName}>
                          {idx.indexName === summary.indexName && <span className="mr-1 text-primary">★</span>}
                          {idx.indexName}
                        </td>
                        <td className="px-2 py-1.5">
                          <span className={cn('capitalize font-medium', clusterStatusColor(idx.health))}>{idx.health}</span>
                        </td>
                        <td className="px-2 py-1.5 text-right">{idx.documentCount.toLocaleString()}</td>
                        <td className="px-2 py-1.5 text-right">{idx.indexSize}</td>
                        <td className="px-2 py-1.5 text-right">{idx.shardCount}/{idx.replicaCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  );
}

// ── Publish Options View ──────────────────────────────────────────────────────

function PublishOptionsView({
  catalog, revisionType, publishDraftOnly, disabled,
  onRevisionChange, onDraftChange, onBack, onProceed,
}: {
  catalog: Catalog;
  revisionType: 'ProductionAndPreview' | 'PreviewOnly';
  publishDraftOnly: boolean;
  disabled?: boolean;
  onRevisionChange: (v: 'ProductionAndPreview' | 'PreviewOnly') => void;
  onDraftChange: (v: boolean) => void;
  onBack: () => void;
  onProceed: () => void;
}) {
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ChevronLeft className="w-4 h-4" />
        Back to Catalog Selection
      </button>

      <div className="p-6 rounded-lg border border-border bg-card space-y-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Confirm Publish — {catalog.name}</h3>
          <p className="text-sm text-muted-foreground">
            Select publish option and click "Proceed" to start catalog publish.
          </p>
        </div>

        {/* Revision type */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground">Publish Option</label>
          <div className="space-y-2">
            {(['ProductionAndPreview', 'PreviewOnly'] as const).map(v => (
              <label
                key={v}
                className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer hover:bg-accent/30 transition-colors"
                style={{
                  borderColor: revisionType === v ? 'hsl(var(--primary))' : undefined,
                  backgroundColor: revisionType === v ? 'hsl(var(--primary)/0.05)' : undefined,
                }}
              >
                <input
                  type="radio" name="revision" value={v}
                  checked={revisionType === v}
                  onChange={() => onRevisionChange(v)}
                  className="w-4 h-4"
                />
                <span className="font-medium text-foreground">
                  {v === 'ProductionAndPreview' ? 'Preview & Production' : 'Preview Only'}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Draft products */}
        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground">Products to Publish</label>
          <label className="flex items-center gap-3 p-3 rounded-lg border border-border cursor-pointer hover:bg-accent/30 transition-colors">
            <input
              type="checkbox" checked={publishDraftOnly}
              onChange={e => onDraftChange(e.target.checked)}
              className="w-4 h-4"
            />
            <span className="font-medium text-foreground">Publish Draft Products Only</span>
          </label>
        </div>

        <div className="p-4 rounded-lg bg-info/10 border border-info/20 flex gap-3">
          <Info className="w-5 h-5 text-info shrink-0 mt-0.5" />
          <p className="text-sm text-info">
            Upon clicking "Proceed", catalog publish will be performed for all published stores and all available locales.
          </p>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onBack} disabled={disabled}>Cancel</Button>
          <Button variant="glow" onClick={onProceed} disabled={disabled} className="flex-1">
            <Rocket className="w-4 h-4" />
            Proceed to Publish
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Catalog list item ─────────────────────────────────────────────────────────

function CatalogItem({ catalog, selected, onSelect, disabled }: {
  catalog: Catalog; selected: boolean; onSelect: () => void; disabled?: boolean;
}) {
  return (
    <button
      onClick={onSelect}
      disabled={disabled}
      className={cn(
        'flex items-center justify-between p-4 rounded-lg border transition-all text-left',
        'hover:border-primary/50 hover:bg-accent/30',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        selected ? 'border-primary bg-primary/5' : 'border-border bg-card',
      )}
    >
      <div className="flex items-center gap-4">
        <div className={cn('p-2 rounded-lg', selected ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground')}>
          <Package className="w-4 h-4" />
        </div>
        <div>
          <h4 className="font-medium text-foreground">{catalog.name}</h4>
          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Hash className="w-3 h-3" />{catalog.productCount.toLocaleString()} products</span>
            {catalog.lastPublished && (
              <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{format(new Date(catalog.lastPublished), 'MMM d, HH:mm')}</span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!catalog.lastPublished && <Badge variant="warning">Never Published</Badge>}
        <div className={cn('w-4 h-4 rounded-full border-2 transition-all', selected ? 'border-primary bg-primary' : 'border-muted-foreground')}>
          {selected && <div className="w-full h-full flex items-center justify-center"><div className="w-1.5 h-1.5 rounded-full bg-primary-foreground" /></div>}
        </div>
      </div>
    </button>
  );
}
