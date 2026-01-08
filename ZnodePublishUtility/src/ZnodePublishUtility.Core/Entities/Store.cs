using System.ComponentModel.DataAnnotations;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents a store in Znode
/// </summary>
public class Store
{
    [Key]
    public int StoreId { get; set; }
    
    [Required]
    [MaxLength(200)]
    public string StoreName { get; set; } = string.Empty;
    
    [MaxLength(500)]
    public string? Description { get; set; }
    
    [Required]
    [MaxLength(255)]
    public string Domain { get; set; } = string.Empty;
    
    [MaxLength(255)]
    public string? AlternateDomain { get; set; }
    
    public int? CatalogId { get; set; }
    
    public bool IsActive { get; set; } = true;
    
    public bool IsDefault { get; set; }
    
    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
    
    public DateTime? ModifiedDate { get; set; }
    
    public DateTime? LastPublishedDate { get; set; }
    
    public string? LastPublishedBy { get; set; }
    
    // Navigation properties
    public virtual Catalog? Catalog { get; set; }
    public virtual ICollection<Portal> Portals { get; set; } = new List<Portal>();
    public virtual ICollection<PublishJob> PublishJobs { get; set; } = new List<PublishJob>();
}
