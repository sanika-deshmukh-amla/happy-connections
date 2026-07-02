import { useState, useEffect } from 'react';
import { Store } from '@/types/publish';
import { apiClient } from '@/lib/api-client';

interface UseStoresResult {
  stores: Store[];
  loading: boolean;
  error: string | null;
}

/**
 * Hook to fetch stores from the API
 * Falls back to empty array on error
 */
export function useStores(): UseStoresResult {
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStores = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Znode API endpoint for stores
        let data = await apiClient.get<any>('/Portal/GetPortalList', {
          additionalProp1: '',
          additionalProp2: '',
          additionalProp3: '',
        });
        
        // Parse JSON string if response is a string
        if (typeof data === 'string') {
          data = JSON.parse(data);
        }
        
        // Extract store list from response - API returns PortalList wrapper (same as Portal API)
        const storeList = Array.isArray(data) ? data : (data?.PortalList || data?.StoreList || []);
        
        // Map API response to Store interface
        const mappedStores = (Array.isArray(storeList) ? storeList : []).map((item: any) => ({
          PortalId: String(item.PortalId || ''),
          StoreCode: item.StoreCode || '',
          name: item.StoreName || '',
          StoreName: item.StoreName || '',
          lastPublished: item.ModifiedDate || item.lastPublished,
        }));
        
        setStores(mappedStores);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch stores';
        console.error('Error fetching stores:', errorMessage);
        setError(errorMessage);
        setStores([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStores();
  }, []);

  return { stores, loading, error };
}
