import { useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { PublishType, PublishOptions, PublishJob } from '@/types/publish';
import { usePublishQueue } from '@/hooks/usePublishQueue';
import { usePublishHistory } from '@/hooks/usePublishHistory';
import { usePrePublishHealth } from '@/hooks/usePrePublishHealth';
import { useAIInsights } from '@/hooks/useAIInsights';
import { useCatalogs } from '@/hooks/useCatalogs';
import { PublishTypeSelector } from '@/components/publish/PublishTypeSelector';
import { CatalogPublishForm } from '@/components/publish/CatalogPublishForm';
import { StorePublishForm } from '@/components/publish/StorePublishForm';
import { CMSPublishForm } from '@/components/publish/CMSPublishForm';
import { PublishProgress } from '@/components/publish/PublishProgress';
import { PublishHistory } from '@/components/publish/PublishHistory';
import { JobQueuePanel } from '@/components/publish/JobQueuePanel';
import { PrePublishHealthCheck } from '@/components/publish/PrePublishHealthCheck';
import { AIInsightsPanel } from '@/components/publish/AIInsightsPanel';
import { SystemHealthDashboard } from '@/components/health/SystemHealthDashboard';
import { ActivityLogsViewer } from '@/components/logs/ActivityLogsViewer';
import { ConfigurationViewer } from '@/components/config/ConfigurationViewer';
import {
  Zap,
  Activity,
  History,
  Layers,
  Sparkles,
  ShieldCheck,
  ArrowLeft,
  Server,
  FileText,
  Settings,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { logActivity } from '@/lib/bff-client';

// ── Navigation ─────────────────────────────────────────────────────────────────
type NavTab = 'publish' | 'health' | 'logs' | 'config';
type SidebarTab = 'history' | 'queue' | 'ai';

const NAV_TABS: { id: NavTab; label: string; icon: React.ElementType }[] = [
  { id: 'publish', label: 'Publish',       icon: Zap },
  { id: 'health',  label: 'System Health', icon: Server },
  { id: 'logs',    label: 'Activity Logs', icon: FileText },
  { id: 'config',  label: 'Configuration', icon: Settings },
];

const Index = () => {
  const [navTab, setNavTab] = useState<NavTab>('publish');
  const [publishType, setPublishType] = useState<PublishType>('catalog');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('queue');
  const [view, setView] = useState<'form' | 'health' | 'progress'>('form');
  const [pendingPublish, setPendingPublish] = useState<{ targetId: string; targetName: string; options?: PublishOptions } | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const { jobs, enqueue, cancelJob, retryJob, clearCompleted, removeJob } = usePublishQueue();
  const { history, successfulToday, failedToday } = usePublishHistory();
  const { health, checking: healthChecking, runChecks } = usePrePublishHealth();
  const { insight, loading: aiLoading, generateInsight } = useAIInsights();
  const { catalogs } = useCatalogs();

  const activeJobs = jobs.filter(j => j.status === 'in_progress' || j.status === 'queued' || j.status === 'retrying');
  const isPublishing = activeJobs.length > 0;

  const selectedJob: PublishJob | null = selectedJobId
    ? jobs.find(j => j.id === selectedJobId) ?? null
    : jobs.find(j => j.status === 'in_progress') ?? null;

  const handlePublishRequest = useCallback((targetId: string, targetName: string, options?: PublishOptions) => {
    setPendingPublish({ targetId, targetName, options });
    setView('health');
    runChecks();
  }, [runChecks]);

  const handleProceedAfterHealth = useCallback(() => {
    if (!pendingPublish) return;
    enqueue(publishType, pendingPublish.targetId, pendingPublish.targetName, pendingPublish.options);
    // Log to MongoDB
    logActivity(publishType, 'publish_started', `${publishType} publish started for "${pendingPublish.targetName}"`, {
      targetId: pendingPublish.targetId,
      targetName: pendingPublish.targetName,
    });
    setPendingPublish(null);
    setView('progress');
    setSidebarTab('queue');
    setTimeout(() => { setSelectedJobId(null); }, 100);
  }, [pendingPublish, publishType, enqueue]);

  const handleRetry = useCallback((jobId?: string) => {
    if (jobId) retryJob(jobId);
    else if (selectedJob) retryJob(selectedJob.id);
  }, [retryJob, selectedJob]);

  const handleCancel = useCallback((jobId?: string) => {
    if (jobId) cancelJob(jobId);
    else if (selectedJob) cancelJob(selectedJob.id);
  }, [cancelJob, selectedJob]);

  const handleGenerateAI = useCallback(() => {
    const productCount = publishType === 'catalog' && pendingPublish
      ? catalogs.find(c => c.id === pendingPublish.targetId)?.productCount
      : undefined;
    generateInsight(publishType, history, health, productCount);
  }, [publishType, pendingPublish, catalogs, history, health, generateInsight]);

  const handleNavChange = useCallback((tab: NavTab) => {
    setNavTab(tab);
    if (tab === 'logs')   logActivity('system', 'log_viewed',    'Activity logs viewed');
    if (tab === 'config') logActivity('system', 'config_viewed', 'Configuration viewed');
    if (tab === 'health') logActivity('system', 'health_check',  'System health viewed');
  }, []);

  return (
    <>
      <Helmet>
        <title>Publish Management | Znode</title>
        <meta name="description" content="Unified publish management for Catalog, Store, and CMS operations in Znode" />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <header className="border-b border-border bg-header sticky top-0 z-50">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              {/* Brand */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded bg-primary">
                    <Zap className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <span className="text-lg font-semibold text-header-foreground">znode</span>
                </div>
                <div className="h-6 w-px bg-header-foreground/20" />
                <h1 className="text-sm font-medium text-header-foreground uppercase tracking-wide">Publish Management</h1>
              </div>

              {/* Top nav */}
              <nav className="hidden md:flex items-center gap-1 bg-header-foreground/10 rounded-lg p-1">
                {NAV_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => handleNavChange(id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md font-medium transition-colors ${
                      navTab === id
                        ? 'bg-header text-header-foreground shadow-sm'
                        : 'text-header-foreground/70 hover:text-header-foreground hover:bg-header-foreground/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                    {id === 'publish' && activeJobs.length > 0 && (
                      <span className="bg-primary text-primary-foreground text-xs rounded-full px-1 leading-none py-0.5">
                        {activeJobs.length}
                      </span>
                    )}
                  </button>
                ))}
              </nav>

              {/* Status indicator */}
              <div className="flex items-center gap-3">
                {activeJobs.length > 0 && (
                  <Badge variant="info" className="gap-1.5 text-xs">
                    <Activity className="w-3 h-3 animate-pulse" />
                    {activeJobs.length} running
                  </Badge>
                )}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded text-header-foreground text-sm">
                  <Activity className="w-4 h-4" />
                  <span>{isPublishing ? 'Publishing...' : 'Ready'}</span>
                  <span className={`w-2 h-2 rounded-full ${isPublishing ? 'bg-warning animate-pulse' : 'bg-success'}`} />
                </div>
              </div>
            </div>

            {/* Mobile nav */}
            <div className="flex md:hidden mt-2 gap-1 overflow-x-auto pb-1">
              {NAV_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => handleNavChange(id)}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs rounded-md font-medium shrink-0 transition-colors ${
                    navTab === id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-header-foreground/10 text-header-foreground/70 hover:text-header-foreground'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="container mx-auto px-4 py-8">

          {/* ── HEALTH TAB ──────────────────────────────────────────────── */}
          {navTab === 'health' && (
            <SystemHealthDashboard />
          )}

          {/* ── LOGS TAB ────────────────────────────────────────────────── */}
          {navTab === 'logs' && (
            <ActivityLogsViewer />
          )}

          {/* ── CONFIG TAB ──────────────────────────────────────────────── */}
          {navTab === 'config' && (
            <ConfigurationViewer />
          )}

          {/* ── PUBLISH TAB ─────────────────────────────────────────────── */}
          {navTab === 'publish' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

              {/* Main content */}
              <div className="lg:col-span-2 space-y-8">

                {/* Health check view */}
                {view === 'health' && (
                  <div className="space-y-4">
                    <Button variant="ghost" onClick={() => setView('form')} className="gap-2">
                      <ArrowLeft className="w-4 h-4" /> Back to Form
                    </Button>
                    <div className="p-6 rounded-xl border border-border bg-card">
                      <PrePublishHealthCheck
                        health={health}
                        checking={healthChecking}
                        onRunChecks={runChecks}
                        onProceed={handleProceedAfterHealth}
                        onCancel={() => { setPendingPublish(null); setView('form'); }}
                      />
                    </div>
                  </div>
                )}

                {/* Progress view */}
                {view === 'progress' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Button variant="ghost" onClick={() => setView('form')} className="gap-2">
                        <ArrowLeft className="w-4 h-4" /> Back to Publish
                      </Button>
                      {jobs.length > 1 && (
                        <span className="text-sm text-muted-foreground">{jobs.length} jobs total</span>
                      )}
                    </div>

                    {selectedJob ? (
                      <div className="p-6 rounded-xl border border-border bg-card">
                        <PublishProgress
                          job={selectedJob}
                          onRetry={() => handleRetry(selectedJob.id)}
                          onCancel={() => handleCancel(selectedJob.id)}
                        />
                      </div>
                    ) : (
                      <div className="p-8 text-center rounded-xl border border-border bg-card text-muted-foreground">
                        Select a job from the queue to view its progress.
                      </div>
                    )}
                  </div>
                )}

                {/* Publish form view */}
                {view === 'form' && (
                  <>
                    <section className="space-y-4">
                      <h2 className="text-lg font-medium text-foreground">Select Publish Type</h2>
                      <PublishTypeSelector
                        selected={publishType}
                        onSelect={(t) => { setPublishType(t); insight && setSidebarTab('ai'); }}
                        disabled={false}
                      />
                    </section>

                    <section className="p-6 rounded-xl border border-border bg-card">
                      <h2 className="text-lg font-medium text-foreground mb-6 capitalize">
                        {publishType} Publish Configuration
                      </h2>
                      {publishType === 'catalog' && (
                        <CatalogPublishForm
                          onPublish={handlePublishRequest}
                          disabled={false}
                        />
                      )}
                      {publishType === 'store' && <StorePublishForm onPublish={handlePublishRequest} disabled={false} />}
                      {publishType === 'cms' && <CMSPublishForm onPublish={handlePublishRequest} disabled={false} />}
                    </section>
                  </>
                )}
              </div>

              {/* Sidebar */}
              <aside className="space-y-4">
                {/* Quick Stats */}
                <div className="p-4 rounded-xl border border-border bg-card">
                  <div className="flex items-center gap-2 mb-3">
                    <History className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-medium text-foreground text-sm">Quick Stats</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                      <p className="text-2xl font-bold text-success">{successfulToday}</p>
                      <p className="text-xs text-muted-foreground">Successful Today</p>
                    </div>
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                      <p className="text-2xl font-bold text-destructive">{failedToday}</p>
                      <p className="text-xs text-muted-foreground">Failed Today</p>
                    </div>
                  </div>
                </div>

                {/* Sidebar tabs */}
                <div className="p-1 rounded-lg bg-muted/30 border border-border flex gap-1">
                  {([
                    { id: 'queue', label: 'Queue', icon: Layers, badge: activeJobs.length || null },
                    { id: 'history', label: 'History', icon: History, badge: null },
                    { id: 'ai', label: 'AI', icon: Sparkles, badge: null },
                  ] as const).map(({ id, label, icon: Icon, badge }) => (
                    <button
                      key={id}
                      onClick={() => setSidebarTab(id)}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs rounded-md font-medium transition-colors
                        ${sidebarTab === id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {label}
                      {badge != null && badge > 0 && (
                        <span className="bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 leading-none">{badge}</span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Sidebar content */}
                <div className="p-5 rounded-xl border border-border bg-card">
                  {sidebarTab === 'queue' && (
                    <JobQueuePanel
                      jobs={jobs}
                      activeJobId={jobs.find(j => j.status === 'in_progress')?.id}
                      onCancel={cancelJob}
                      onRetry={retryJob}
                      onRemove={removeJob}
                      onClearCompleted={clearCompleted}
                      onSelectJob={(job) => { setSelectedJobId(job.id); setView('progress'); }}
                      selectedJobId={selectedJobId}
                    />
                  )}
                  {sidebarTab === 'history' && <PublishHistory history={history} />}
                  {sidebarTab === 'ai' && (
                    <AIInsightsPanel
                      type={publishType}
                      insight={insight}
                      loading={aiLoading}
                      onGenerate={handleGenerateAI}
                    />
                  )}
                </div>

                {/* Health indicator → opens Health tab */}
                <button
                  onClick={() => handleNavChange('health')}
                  className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card hover:bg-accent/30 transition-colors text-sm"
                >
                  <ShieldCheck className={`w-4 h-4 ${
                    !health ? 'text-muted-foreground' :
                    health.overall === 'healthy' ? 'text-success' :
                    health.overall === 'degraded' ? 'text-warning' :
                    'text-destructive'
                  }`} />
                  <span className="text-foreground font-medium">System Health</span>
                  <span className={`ml-auto text-xs capitalize ${
                    !health ? 'text-muted-foreground' :
                    health.overall === 'healthy' ? 'text-success' :
                    health.overall === 'degraded' ? 'text-warning' :
                    'text-destructive'
                  }`}>
                    {healthChecking ? 'Checking…' : health?.overall ?? 'View pods →'}
                  </span>
                </button>

                {/* Quick links to new sections */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleNavChange('logs')}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card hover:bg-accent/30 transition-colors text-xs text-muted-foreground hover:text-foreground"
                  >
                    <FileText className="w-3.5 h-3.5" /> Activity Logs
                  </button>
                  <button
                    onClick={() => handleNavChange('config')}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card hover:bg-accent/30 transition-colors text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Settings className="w-3.5 h-3.5" /> Config
                  </button>
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>
    </>
  );
};

export default Index;
