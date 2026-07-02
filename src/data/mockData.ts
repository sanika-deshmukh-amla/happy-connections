import { Catalog, Store, Portal, PublishHistory } from '@/types/publish';

export const mockCatalogs: Catalog[] = [
  { id: 'cat-1', name: 'Main Product Catalog', productCount: 15420, lastPublished: '2024-01-15T10:30:00Z' },
  { id: 'cat-2', name: 'Seasonal Collection', productCount: 3250, lastPublished: '2024-01-14T15:45:00Z' },
  { id: 'cat-3', name: 'B2B Wholesale Catalog', productCount: 8900, lastPublished: '2024-01-12T09:00:00Z' },
  { id: 'cat-4', name: 'Clearance Items', productCount: 1200, lastPublished: '2024-01-10T14:20:00Z' },
  { id: 'cat-5', name: 'New Arrivals 2024', productCount: 580 },
  { id: 'maxwells-hardware', name: 'MaxwellsHardware2', productCount: 40000, lastPublished: '2024-01-15T14:30:00Z' },
];

export const mockStores: Store[] = [
  { id: 'store-1', name: 'US Flagship Store', domain: 'us.example.com', lastPublished: '2024-01-15T08:00:00Z' },
  { id: 'store-2', name: 'EU Store', domain: 'eu.example.com', lastPublished: '2024-01-14T12:00:00Z' },
  { id: 'store-3', name: 'UK Store', domain: 'uk.example.com', lastPublished: '2024-01-13T16:30:00Z' },
  { id: 'store-4', name: 'APAC Store', domain: 'apac.example.com' },
];

export const mockPortals: Portal[] = [
  { id: 'portal-1', name: 'Main Website', storeId: 'store-1', storeName: 'US Flagship Store', lastPublished: '2024-01-15T11:00:00Z' },
  { id: 'portal-2', name: 'Customer Portal', storeId: 'store-1', storeName: 'US Flagship Store', lastPublished: '2024-01-14T09:30:00Z' },
  { id: 'portal-3', name: 'Partner Portal', storeId: 'store-2', storeName: 'EU Store' },
  { id: 'portal-4', name: 'Mobile Landing', storeId: 'store-3', storeName: 'UK Store', lastPublished: '2024-01-12T14:00:00Z' },
];

export const mockPublishHistory: PublishHistory[] = [
  {
    id: 'hist-1',
    type: 'catalog',
    targetName: 'Main Product Catalog',
    status: 'completed',
    startTime: '2024-01-15T10:30:00Z',
    endTime: '2024-01-15T10:45:00Z',
    duration: '15m 23s',
    details: {
      totalRecords: 15420,
      processedRecords: 15420,
      failedRecords: 0,
    },
    logs: [
      { timestamp: '2024-01-15T10:30:00Z', level: 'info', message: 'Starting catalog publish for Main Product Catalog' },
      { timestamp: '2024-01-15T10:30:05Z', level: 'info', message: 'Validating catalog structure', details: '15,420 products detected' },
      { timestamp: '2024-01-15T10:32:00Z', level: 'info', message: 'Building product index' },
      { timestamp: '2024-01-15T10:38:00Z', level: 'info', message: 'Indexing to Elasticsearch', details: 'Batch size: 500' },
      { timestamp: '2024-01-15T10:44:00Z', level: 'success', message: 'Elasticsearch indexing completed', details: '15,420 products indexed successfully' },
      { timestamp: '2024-01-15T10:45:00Z', level: 'success', message: 'Catalog publish completed successfully' },
    ],
  },
  {
    id: 'hist-2',
    type: 'store',
    targetName: 'US Flagship Store',
    status: 'completed',
    startTime: '2024-01-15T08:00:00Z',
    endTime: '2024-01-15T08:12:00Z',
    duration: '12m 45s',
    details: {
      totalRecords: 245,
      processedRecords: 245,
      failedRecords: 0,
    },
    logs: [
      { timestamp: '2024-01-15T08:00:00Z', level: 'info', message: 'Starting store publish for US Flagship Store' },
      { timestamp: '2024-01-15T08:01:00Z', level: 'info', message: 'Syncing store configurations', details: '45 configurations found' },
      { timestamp: '2024-01-15T08:05:00Z', level: 'info', message: 'Publishing theme assets', details: '200 assets' },
      { timestamp: '2024-01-15T08:10:00Z', level: 'info', message: 'Invalidating CDN cache' },
      { timestamp: '2024-01-15T08:12:00Z', level: 'success', message: 'Store publish completed successfully' },
    ],
  },
  {
    id: 'hist-3',
    type: 'cms',
    targetName: 'Main Website',
    status: 'failed',
    startTime: '2024-01-14T16:00:00Z',
    endTime: '2024-01-14T16:05:00Z',
    duration: '5m 12s',
    error: {
      message: 'Template rendering failed: Missing asset reference in header.html line 45',
      stage: 'Template Rendering',
      correlationId: 'err-cms-20240114-160512',
    },
    logs: [
      { timestamp: '2024-01-14T16:00:00Z', level: 'info', message: 'Starting CMS publish for Main Website' },
      { timestamp: '2024-01-14T16:01:00Z', level: 'info', message: 'Loading portal templates', details: '12 templates found' },
      { timestamp: '2024-01-14T16:02:00Z', level: 'info', message: 'Validating content blocks' },
      { timestamp: '2024-01-14T16:04:00Z', level: 'warning', message: 'Asset reference check', details: 'header-logo.png not found in asset library' },
      { timestamp: '2024-01-14T16:05:00Z', level: 'error', message: 'Template rendering failed', details: 'Missing asset reference in header.html at line 45. Asset "header-logo.png" does not exist.' },
    ],
  },
  {
    id: 'hist-4',
    type: 'catalog',
    targetName: 'Seasonal Collection',
    status: 'completed',
    startTime: '2024-01-14T15:45:00Z',
    endTime: '2024-01-14T15:52:00Z',
    duration: '7m 18s',
    details: {
      totalRecords: 3250,
      processedRecords: 3248,
      failedRecords: 2,
    },
    logs: [
      { timestamp: '2024-01-14T15:45:00Z', level: 'info', message: 'Starting catalog publish for Seasonal Collection' },
      { timestamp: '2024-01-14T15:46:00Z', level: 'info', message: 'Validating catalog structure', details: '3,250 products detected' },
      { timestamp: '2024-01-14T15:48:00Z', level: 'warning', message: 'Product validation warning', details: '2 products skipped due to missing required fields (SKU-12345, SKU-12346)' },
      { timestamp: '2024-01-14T15:50:00Z', level: 'info', message: 'Indexing to Elasticsearch' },
      { timestamp: '2024-01-14T15:52:00Z', level: 'success', message: 'Catalog publish completed', details: '3,248 products indexed, 2 skipped' },
    ],
  },
  {
    id: 'hist-5',
    type: 'store',
    targetName: 'EU Store',
    status: 'completed',
    startTime: '2024-01-14T12:00:00Z',
    endTime: '2024-01-14T12:08:00Z',
    duration: '8m 32s',
    details: {
      totalRecords: 180,
      processedRecords: 180,
      failedRecords: 0,
    },
    logs: [
      { timestamp: '2024-01-14T12:00:00Z', level: 'info', message: 'Starting store publish for EU Store' },
      { timestamp: '2024-01-14T12:02:00Z', level: 'info', message: 'Syncing store configurations' },
      { timestamp: '2024-01-14T12:05:00Z', level: 'info', message: 'Publishing theme assets', details: '135 assets' },
      { timestamp: '2024-01-14T12:08:00Z', level: 'success', message: 'Store publish completed successfully' },
    ],
  },
];
