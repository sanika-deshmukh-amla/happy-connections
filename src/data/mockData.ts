import { Catalog, Store, Portal, PublishHistory } from '@/types/publish';

export const mockCatalogs: Catalog[] = [
  { id: 'cat-1', name: 'Main Product Catalog', productCount: 15420, lastPublished: '2024-01-15T10:30:00Z' },
  { id: 'cat-2', name: 'Seasonal Collection', productCount: 3250, lastPublished: '2024-01-14T15:45:00Z' },
  { id: 'cat-3', name: 'B2B Wholesale Catalog', productCount: 8900, lastPublished: '2024-01-12T09:00:00Z' },
  { id: 'cat-4', name: 'Clearance Items', productCount: 1200, lastPublished: '2024-01-10T14:20:00Z' },
  { id: 'cat-5', name: 'New Arrivals 2024', productCount: 580 },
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
  },
  {
    id: 'hist-2',
    type: 'store',
    targetName: 'US Flagship Store',
    status: 'completed',
    startTime: '2024-01-15T08:00:00Z',
    endTime: '2024-01-15T08:12:00Z',
    duration: '12m 45s',
  },
  {
    id: 'hist-3',
    type: 'cms',
    targetName: 'Main Website',
    status: 'failed',
    startTime: '2024-01-14T16:00:00Z',
    endTime: '2024-01-14T16:05:00Z',
    duration: '5m 12s',
    error: 'Template rendering failed: Missing asset reference',
  },
  {
    id: 'hist-4',
    type: 'catalog',
    targetName: 'Seasonal Collection',
    status: 'completed',
    startTime: '2024-01-14T15:45:00Z',
    endTime: '2024-01-14T15:52:00Z',
    duration: '7m 18s',
  },
  {
    id: 'hist-5',
    type: 'store',
    targetName: 'EU Store',
    status: 'completed',
    startTime: '2024-01-14T12:00:00Z',
    endTime: '2024-01-14T12:08:00Z',
    duration: '8m 32s',
  },
];
