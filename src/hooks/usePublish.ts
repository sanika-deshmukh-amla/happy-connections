import { useState, useCallback, useRef } from 'react';
import { PublishType, PublishJob, PublishStatus, PublishLog } from '@/types/publish';
import { mockCatalogs, mockStores, mockPortals } from '@/data/mockData';

const generateId = () => Math.random().toString(36).substring(2, 9);

const getTargetName = (type: PublishType, targetId: string): string => {
  switch (type) {
    case 'catalog':
      return mockCatalogs.find(c => c.id === targetId)?.name || 'Unknown';
    case 'store':
      return mockStores.find(s => s.id === targetId)?.name || 'Unknown';
    case 'cms':
      return mockPortals.find(p => p.id === targetId)?.name || 'Unknown';
  }
};

const catalogStages = [
  { stage: 'Initializing Catalog Publish', message: 'Preparing publish pipeline...', maxPercent: 10 },
  { stage: 'Validating Catalog Data', message: 'Checking product data integrity...', maxPercent: 20 },
  { stage: 'Syncing Product Data', message: 'Syncing products to database...', maxPercent: 40 },
  { stage: 'Creating Elasticsearch Index', message: 'Initializing search index...', maxPercent: 50 },
  { stage: 'Indexing Products', message: 'Indexing products to Elasticsearch...', maxPercent: 90 },
  { stage: 'Finalizing', message: 'Completing publish process...', maxPercent: 100 },
];

const storeStages = [
  { stage: 'Initializing Store Publish', message: 'Preparing store workflow...', maxPercent: 15 },
  { stage: 'Syncing Configurations', message: 'Updating store configurations...', maxPercent: 35 },
  { stage: 'Applying Themes', message: 'Syncing theme files...', maxPercent: 55 },
  { stage: 'Updating Pricing', message: 'Processing pricing rules...', maxPercent: 75 },
  { stage: 'Syncing Dependencies', message: 'Finalizing dependencies...', maxPercent: 90 },
  { stage: 'Completing', message: 'Store publish complete...', maxPercent: 100 },
];

const cmsStages = [
  { stage: 'Initializing CMS Publish', message: 'Preparing CMS pipeline...', maxPercent: 20 },
  { stage: 'Processing Templates', message: 'Compiling page templates...', maxPercent: 45 },
  { stage: 'Publishing Content', message: 'Syncing content to CDN...', maxPercent: 70 },
  { stage: 'Invalidating Cache', message: 'Clearing cached content...', maxPercent: 90 },
  { stage: 'Completing', message: 'CMS publish complete...', maxPercent: 100 },
];

export function usePublish() {
  const [currentJob, setCurrentJob] = useState<PublishJob | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const addLog = useCallback((level: PublishLog['level'], message: string, details?: string) => {
    setCurrentJob(prev => {
      if (!prev) return null;
      return {
        ...prev,
        logs: [
          ...prev.logs,
          { timestamp: new Date().toISOString(), level, message, details }
        ]
      };
    });
  }, []);

  const startPublish = useCallback((type: PublishType, targetId: string) => {
    const stages = type === 'catalog' ? catalogStages : type === 'store' ? storeStages : cmsStages;
    const catalog = mockCatalogs.find(c => c.id === targetId);
    const totalProducts = catalog?.productCount || 0;

    const job: PublishJob = {
      id: generateId(),
      type,
      status: 'queued',
      targetId,
      targetName: getTargetName(type, targetId),
      startTime: new Date().toISOString(),
      progress: {
        stage: 'Queued',
        percent: 0,
        message: 'Waiting to start...',
      },
      logs: [
        { timestamp: new Date().toISOString(), level: 'info', message: `${type.charAt(0).toUpperCase() + type.slice(1)} publish job queued` }
      ],
    };

    setCurrentJob(job);

    // Simulate progress
    let stageIndex = 0;
    let currentPercent = 0;
    let indexedProducts = 0;

    setTimeout(() => {
      setCurrentJob(prev => prev ? { ...prev, status: 'in_progress' } : null);
      addLog('info', 'Publish process started');

      intervalRef.current = setInterval(() => {
        setCurrentJob(prev => {
          if (!prev || prev.status !== 'in_progress') return prev;

          const stage = stages[stageIndex];
          if (!stage) {
            // Complete
            if (intervalRef.current) clearInterval(intervalRef.current);
            return {
              ...prev,
              status: 'completed',
              endTime: new Date().toISOString(),
              progress: { stage: 'Completed', percent: 100, message: 'Publish completed successfully!' },
              logs: [
                ...prev.logs,
                { timestamp: new Date().toISOString(), level: 'success', message: 'Publish completed successfully' }
              ]
            };
          }

          // Simulate random failure (5% chance)
          if (Math.random() < 0.02 && currentPercent > 30) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return {
              ...prev,
              status: 'failed',
              endTime: new Date().toISOString(),
              error: {
                message: 'Connection timeout while syncing data',
                stage: stage.stage,
                correlationId: `ERR-${generateId().toUpperCase()}`,
              },
              logs: [
                ...prev.logs,
                { timestamp: new Date().toISOString(), level: 'error', message: 'Publish failed', details: 'Connection timeout while syncing data' }
              ]
            };
          }

          // Progress within stage
          const increment = Math.random() * 5 + 2;
          currentPercent = Math.min(currentPercent + increment, stage.maxPercent);

          if (currentPercent >= stage.maxPercent) {
            stageIndex++;
            if (stages[stageIndex]) {
              return {
                ...prev,
                progress: {
                  stage: stages[stageIndex].stage,
                  percent: Math.round(currentPercent),
                  message: stages[stageIndex].message,
                  details: type === 'catalog' && stageIndex >= 4 ? {
                    totalProducts,
                    indexedProducts: Math.min(indexedProducts += Math.floor(totalProducts / 10), totalProducts),
                    remainingProducts: Math.max(totalProducts - indexedProducts, 0),
                    estimatedTime: `${Math.ceil((totalProducts - indexedProducts) / 1000)}m`,
                  } : undefined,
                },
                logs: [
                  ...prev.logs,
                  { timestamp: new Date().toISOString(), level: 'info', message: stages[stageIndex].stage }
                ]
              };
            }
          }

          return {
            ...prev,
            progress: {
              ...prev.progress,
              percent: Math.round(currentPercent),
              details: type === 'catalog' && stageIndex >= 4 ? {
                totalProducts,
                indexedProducts: Math.min(indexedProducts += Math.floor(Math.random() * 500), totalProducts),
                remainingProducts: Math.max(totalProducts - indexedProducts, 0),
                estimatedTime: `${Math.ceil((totalProducts - indexedProducts) / 1000)}m`,
              } : undefined,
            }
          };
        });
      }, 500);
    }, 1000);
  }, [addLog]);

  const cancelPublish = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
    setCurrentJob(prev => {
      if (!prev) return null;
      return {
        ...prev,
        status: 'failed',
        endTime: new Date().toISOString(),
        error: {
          message: 'Publish cancelled by user',
          stage: prev.progress.stage,
          correlationId: `CAN-${generateId().toUpperCase()}`,
        },
        logs: [
          ...prev.logs,
          { timestamp: new Date().toISOString(), level: 'warning', message: 'Publish cancelled by user' }
        ]
      };
    });
  }, []);

  const resetJob = useCallback(() => {
    setCurrentJob(null);
  }, []);

  return {
    currentJob,
    startPublish,
    cancelPublish,
    resetJob,
  };
}
