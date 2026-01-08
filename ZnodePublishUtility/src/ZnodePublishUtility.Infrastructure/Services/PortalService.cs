using Microsoft.EntityFrameworkCore;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.Infrastructure.Services;

/// <summary>
/// Service implementation for portal operations
/// </summary>
public class PortalService : IPortalService
{
    private readonly IUnitOfWork _unitOfWork;

    public PortalService(IUnitOfWork unitOfWork)
    {
        _unitOfWork = unitOfWork;
    }

    public async Task<List<PortalDto>> GetAllPortalsAsync(string? searchTerm = null, int? storeId = null)
    {
        var query = _unitOfWork.Portals.Query()
            .Include(p => p.Store)
            .Where(p => p.IsActive);

        if (storeId.HasValue)
        {
            query = query.Where(p => p.StoreId == storeId.Value);
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            searchTerm = searchTerm.ToLower();
            query = query.Where(p => 
                p.PortalName.ToLower().Contains(searchTerm) ||
                p.Store.StoreName.ToLower().Contains(searchTerm) ||
                (p.Description != null && p.Description.ToLower().Contains(searchTerm)));
        }

        return await query
            .OrderBy(p => p.PortalName)
            .Select(p => new PortalDto
            {
                PortalId = p.PortalId,
                PortalName = p.PortalName,
                Description = p.Description,
                StoreId = p.StoreId,
                StoreName = p.Store.StoreName,
                ThemeName = p.ThemeName,
                LocaleCode = p.LocaleCode,
                IsActive = p.IsActive,
                LastPublishedDate = p.LastPublishedDate,
                LastPublishedBy = p.LastPublishedBy
            })
            .ToListAsync();
    }

    public async Task<PortalDto?> GetPortalByIdAsync(int portalId)
    {
        var portal = await _unitOfWork.Portals.Query()
            .Include(p => p.Store)
            .FirstOrDefaultAsync(p => p.PortalId == portalId);

        if (portal == null) return null;

        return new PortalDto
        {
            PortalId = portal.PortalId,
            PortalName = portal.PortalName,
            Description = portal.Description,
            StoreId = portal.StoreId,
            StoreName = portal.Store.StoreName,
            ThemeName = portal.ThemeName,
            LocaleCode = portal.LocaleCode,
            IsActive = portal.IsActive,
            LastPublishedDate = portal.LastPublishedDate,
            LastPublishedBy = portal.LastPublishedBy
        };
    }

    public async Task<bool> ExistsAsync(int portalId)
    {
        return await _unitOfWork.Portals.ExistsAsync(p => p.PortalId == portalId);
    }
}
