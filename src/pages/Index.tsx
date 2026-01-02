import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { PublishType } from '@/types/publish';
import { mockPublishHistory } from '@/data/mockData';
import { usePublish } from '@/hooks/usePublish';
import { PublishTypeSelector } from '@/components/publish/PublishTypeSelector';
import { CatalogPublishForm } from '@/components/publish/CatalogPublishForm';
import { StorePublishForm } from '@/components/publish/StorePublishForm';
import { CMSPublishForm } from '@/components/publish/CMSPublishForm';
import { PublishProgress } from '@/components/publish/PublishProgress';
import { PublishHistory } from '@/components/publish/PublishHistory';
import { Zap, Activity, History, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const Index = () => {
  const [publishType, setPublishType] = useState<PublishType>('catalog');
  const { currentJob, startPublish, cancelPublish, resetJob } = usePublish();

  const isPublishing = currentJob && (currentJob.status === 'in_progress' || currentJob.status === 'queued');

  const handlePublish = (targetId: string) => {
    startPublish(publishType, targetId);
  };

  const handleRetry = () => {
    if (currentJob) {
      startPublish(currentJob.type, currentJob.targetId);
    }
  };

  return (
    <>
      <Helmet>
        <title>Publish Management | Znode</title>
        <meta name="description" content="Unified publish management for Catalog, Store, and CMS operations in Znode" />
      </Helmet>

      <div className="min-h-screen bg-background">
        {/* Background Glow Effect */}
        <div className="fixed inset-0 pointer-events-none" style={{ background: 'var(--gradient-glow)' }} />
        
        <div className="relative">
          {/* Header */}
          <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
            <div className="container mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <Zap className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h1 className="text-xl font-semibold text-foreground">Publish Management</h1>
                    <p className="text-sm text-muted-foreground">Unified control center for all publish operations</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-sm">
                    <Activity className="w-4 h-4" />
                    <span>{isPublishing ? 'Publishing...' : 'Ready'}</span>
                    <span className={`w-2 h-2 rounded-full ${isPublishing ? 'bg-primary animate-pulse' : 'bg-success'}`} />
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main className="container mx-auto px-4 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-8">
                {currentJob ? (
                  <div className="space-y-6">
                    <Button 
                      variant="ghost" 
                      onClick={resetJob}
                      disabled={isPublishing}
                      className="gap-2"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      Back to Publish
                    </Button>
                    
                    <div className="p-6 rounded-xl border border-border bg-card">
                      <PublishProgress 
                        job={currentJob} 
                        onRetry={handleRetry}
                        onCancel={cancelPublish}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Publish Type Selection */}
                    <section className="space-y-4">
                      <h2 className="text-lg font-medium text-foreground">Select Publish Type</h2>
                      <PublishTypeSelector 
                        selected={publishType} 
                        onSelect={setPublishType}
                        disabled={!!isPublishing}
                      />
                    </section>

                    {/* Publish Form */}
                    <section className="p-6 rounded-xl border border-border bg-card">
                      <h2 className="text-lg font-medium text-foreground mb-6 capitalize">
                        {publishType} Publish Configuration
                      </h2>
                      
                      {publishType === 'catalog' && (
                        <CatalogPublishForm onPublish={handlePublish} disabled={!!isPublishing} />
                      )}
                      {publishType === 'store' && (
                        <StorePublishForm onPublish={handlePublish} disabled={!!isPublishing} />
                      )}
                      {publishType === 'cms' && (
                        <CMSPublishForm onPublish={handlePublish} disabled={!!isPublishing} />
                      )}
                    </section>
                  </>
                )}
              </div>

              {/* Sidebar - History */}
              <aside className="space-y-6">
                <div className="p-5 rounded-xl border border-border bg-card">
                  <div className="flex items-center gap-2 mb-4">
                    <History className="w-4 h-4 text-muted-foreground" />
                    <h3 className="font-medium text-foreground">Quick Stats</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 rounded-lg bg-success/10 border border-success/20">
                      <p className="text-2xl font-bold text-success">24</p>
                      <p className="text-xs text-muted-foreground">Successful Today</p>
                    </div>
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                      <p className="text-2xl font-bold text-destructive">2</p>
                      <p className="text-xs text-muted-foreground">Failed Today</p>
                    </div>
                  </div>
                </div>

                <div className="p-5 rounded-xl border border-border bg-card">
                  <PublishHistory history={mockPublishHistory} />
                </div>
              </aside>
            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default Index;
