using System.ComponentModel.DataAnnotations;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents a product catalog in Znode
/// </summary>
public class Catalog
{
    [Key]
    public int CatalogId { get; set; }
    
    [Required]
    [MaxLength(200)]
    public string CatalogName { get; set; } = string.Empty;
    
    [MaxLength(500)]
    public string? Description { get; set; }
    
    public int ProductCount { get; set; }
    
    public bool IsActive { get; set; } = true;
    
    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
    
    public DateTime? ModifiedDate { get; set; }
    
    public DateTime? LastPublishedDate { get; set; }
    
    public string? LastPublishedBy { get; set; }
    
    // Navigation properties
    public virtual ICollection<PublishJob> PublishJobs { get; set; } = new List<PublishJob>();
}
