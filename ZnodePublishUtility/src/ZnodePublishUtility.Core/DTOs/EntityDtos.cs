namespace ZnodePublishUtility.Core.DTOs;

/// <summary>
/// DTO for catalog list response
/// </summary>
public class CatalogDto
{
    public int CatalogId { get; set; }
    public string CatalogName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int ProductCount { get; set; }
    public bool IsActive { get; set; }
    public DateTime? LastPublishedDate { get; set; }
    public string? LastPublishedBy { get; set; }
}

/// <summary>
/// DTO for store list response
/// </summary>
public class StoreDto
{
    public int StoreId { get; set; }
    public string StoreName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string Domain { get; set; } = string.Empty;
    public string? AlternateDomain { get; set; }
    public int? CatalogId { get; set; }
    public string? CatalogName { get; set; }
    public bool IsActive { get; set; }
    public bool IsDefault { get; set; }
    public DateTime? LastPublishedDate { get; set; }
    public string? LastPublishedBy { get; set; }
    public int PortalCount { get; set; }
}

/// <summary>
/// DTO for portal list response
/// </summary>
public class PortalDto
{
    public int PortalId { get; set; }
    public string PortalName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int StoreId { get; set; }
    public string StoreName { get; set; } = string.Empty;
    public string? ThemeName { get; set; }
    public string LocaleCode { get; set; } = string.Empty;
    public bool IsActive { get; set; }
    public DateTime? LastPublishedDate { get; set; }
    public string? LastPublishedBy { get; set; }
}
