import { useState, useEffect } from 'react';
import { Portal } from '@/types/publish';
import { apiClient } from '@/lib/api-client';

interface UsePortalsResult {
  portals: Portal[];
  loading: boolean;
  error: string | null;
}

/**
 * Hook to fetch portals from the API
 * Falls back to empty array on error
 */
export function usePortals(): UsePortalsResult {
  const [portals, setPortals] = useState<Portal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPortals = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Znode API endpoint for portals
        let data = await apiClient.get<any>('/Portal/GetPortalList', {
          additionalProp1: '',
          additionalProp2: '',
          additionalProp3: '',
        });
        
        // Parse JSON string if response is a string
        if (typeof data === 'string') {
          data = JSON.parse(data);
        }
        
        // Extract portal list from response - API wraps it in PortalList property
        const portalList = Array.isArray(data) ? data : (data?.PortalList || []);
        
        // Map API response to Portal interface
        const mappedPortals = (Array.isArray(portalList) ? portalList : []).map((item: any) => ({
          PortalId: String(item.PortalId || ''),
          name: item.StoreName || '',
          StoreCode: item.StoreCode || '',
          storeName: item.StoreName || '',
          lastPublished: item.ModifiedDate || item.lastPublished,
        }));
        
        setPortals(mappedPortals);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch portals';
        console.error('Error fetching portals:', errorMessage);
        setError(errorMessage);
        setPortals([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPortals();
  }, []);

  return { portals, loading, error };
}
