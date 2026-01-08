using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Entities;

namespace ZnodePublishUtility.Core.Interfaces;

/// <summary>
/// Service interface for catalog operations
/// </summary>
public interface ICatalogService
{
    Task<List<CatalogDto>> GetAllCatalogsAsync(string? searchTerm = null);
    Task<CatalogDto?> GetCatalogByIdAsync(int catalogId);
    Task<bool> ExistsAsync(int catalogId);
}

/// <summary>
/// Service interface for store operations
/// </summary>
public interface IStoreService
{
    Task<List<StoreDto>> GetAllStoresAsync(string? searchTerm = null);
    Task<StoreDto?> GetStoreByIdAsync(int storeId);
    Task<bool> ExistsAsync(int storeId);
}

/// <summary>
/// Service interface for portal operations
/// </summary>
public interface IPortalService
{
    Task<List<PortalDto>> GetAllPortalsAsync(string? searchTerm = null, int? storeId = null);
    Task<PortalDto?> GetPortalByIdAsync(int portalId);
    Task<bool> ExistsAsync(int portalId);
}
