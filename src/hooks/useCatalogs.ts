import { useState, useEffect } from 'react';
import { Catalog } from '@/types/publish';
import { apiClient } from '@/lib/api-client';

interface UseCatalogsResult {
  catalogs: Catalog[];
  loading: boolean;
  error: string | null;
}

/**
 * Hook to fetch catalogs from the API
 * Falls back to empty array on error
 */
export function useCatalogs(): UseCatalogsResult {
  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCatalogs = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Znode API endpoint for catalogs
        let data = await apiClient.get<any>('/Catalog/List', {
          additionalProp1: '',
          additionalProp2: '',
          additionalProp3: '',
        });
        
        // Parse JSON string if response is a string
        if (typeof data === 'string') {
          data = JSON.parse(data);
        }
        
        // Extract catalog list from response - API wraps it in Catalogs property
        const catalogList = Array.isArray(data) ? data : (data?.Catalogs || []);
        
        // Map API response to Catalog interface
        const mappedCatalogs = (Array.isArray(catalogList) ? catalogList : []).map((item: any) => ({
          id: String(item.PimCatalogId || item.CatalogId || ''),
          name: item.CatalogName || '',
          productCount: item.PublishProductCount || 0,
          lastPublished: item.PublishModifiedDate || item.ModifiedDate || item.lastPublished,
        }));
        
        setCatalogs(mappedCatalogs);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch catalogs';
        console.error('Error fetching catalogs:', errorMessage);
        setError(errorMessage);
        setCatalogs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCatalogs();
  }, []);

  return { catalogs, loading, error };
}
