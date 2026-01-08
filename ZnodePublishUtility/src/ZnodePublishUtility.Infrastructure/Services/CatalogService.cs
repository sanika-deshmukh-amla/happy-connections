using Microsoft.EntityFrameworkCore;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.Infrastructure.Services;

/// <summary>
/// Service implementation for catalog operations
/// </summary>
public class CatalogService : ICatalogService
{
    private readonly IUnitOfWork _unitOfWork;

    public CatalogService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<CatalogDto>> GetAllCatalogsAsync(string? searchTerm = null)
    {
        var query = _unitOfWork.Catalogs.Query()
            .Where(c => c.IsActive);

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            searchTerm = searchTerm.ToLower();
            query = query.Where(c => 
                c.CatalogName.ToLower().Contains(searchTerm) ||
                (c.Description != null && c.Description.ToLower().Contains(searchTerm)));
        }

        return await query
            .OrderBy(c => c.CatalogName)
            .Select(c => new CatalogDto
            {
                CatalogId = c.CatalogId,
                CatalogName = c.CatalogName,
                Description = c.Description,
                ProductCount = c.ProductCount,
                IsActive = c.IsActive,
                LastPublishedDate = c.LastPublishedDate,
                LastPublishedBy = c.LastPublishedBy
            })
            .ToListAsync();
    }

    public async Task<CatalogDto?> GetCatalogByIdAsync(int catalogId)
    {
        var catalog = await _unitOfWork.Catalogs.GetByIdAsync(catalogId);
        if (catalog == null) return null;

        return new CatalogDto
        {
            CatalogId = catalog.CatalogId,
            CatalogName = catalog.CatalogName,
            Description = catalog.Description,
            ProductCount = catalog.ProductCount,
            IsActive = catalog.IsActive,
            LastPublishedDate = catalog.LastPublishedDate,
            LastPublishedBy = catalog.LastPublishedBy
        };
    }

    public async Task<bool> ExistsAsync(int catalogId)
    {
        return await _unitOfWork.Catalogs.ExistsAsync(c => c.CatalogId == catalogId);
    }
}
