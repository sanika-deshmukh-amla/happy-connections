using Microsoft.EntityFrameworkCore;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.Infrastructure.Services;

/// <summary>
/// Service implementation for store operations
/// </summary>
public class StoreService : IStoreService
{
    private readonly IUnitOfWork _unitOfWork;

    public StoreService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<StoreDto>> GetAllStoresAsync(string? searchTerm = null)
    {
        var query = _unitOfWork.Stores.Query()
            .Include(s => s.Catalog)
            .Include(s => s.Portals)
            .Where(s => s.IsActive);

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            searchTerm = searchTerm.ToLower();
            query = query.Where(s => 
                s.StoreName.ToLower().Contains(searchTerm) ||
                s.Domain.ToLower().Contains(searchTerm) ||
                (s.Description != null && s.Description.ToLower().Contains(searchTerm)));
        }

        return await query
            .OrderBy(s => s.StoreName)
            .Select(s => new StoreDto
            {
                StoreId = s.StoreId,
                StoreName = s.StoreName,
                Description = s.Description,
                Domain = s.Domain,
                AlternateDomain = s.AlternateDomain,
                CatalogId = s.CatalogId,
                CatalogName = s.Catalog != null ? s.Catalog.CatalogName : null,
                IsActive = s.IsActive,
                IsDefault = s.IsDefault,
                LastPublishedDate = s.LastPublishedDate,
                LastPublishedBy = s.LastPublishedBy,
                PortalCount = s.Portals.Count
            })
            .ToListAsync();
    }

    public async Task<StoreDto?> GetStoreByIdAsync(int storeId)
    {
        var store = await _unitOfWork.Stores.Query()
            .Include(s => s.Catalog)
            .Include(s => s.Portals)
            .FirstOrDefaultAsync(s => s.StoreId == storeId);

        if (store == null) return null;

        return new StoreDto
        {
            StoreId = store.StoreId,
            StoreName = store.StoreName,
            Description = store.Description,
            Domain = store.Domain,
            AlternateDomain = store.AlternateDomain,
            CatalogId = store.CatalogId,
            CatalogName = store.Catalog?.CatalogName,
            IsActive = store.IsActive,
            IsDefault = store.IsDefault,
            LastPublishedDate = store.LastPublishedDate,
            LastPublishedBy = store.LastPublishedBy,
            PortalCount = store.Portals.Count
        };
    }

    public async Task<bool> ExistsAsync(int storeId)
    {
        return await _unitOfWork.Stores.ExistsAsync(s => s.StoreId == storeId);
    }
}
