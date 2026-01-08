using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents a CMS portal in Znode
/// </summary>
public class Portal
{
    [Key]
    public int PortalId { get; set; }
    
    [Required]
    [MaxLength(200)]
    public string PortalName { get; set; } = string.Empty;
    
    [MaxLength(500)]
    public string? Description { get; set; }
    
    [Required]
    public int StoreId { get; set; }
    
    [MaxLength(100)]
    public string? ThemeName { get; set; }
    
    [MaxLength(10)]
    public string LocaleCode { get; set; } = "en-US";
    
    public bool IsActive { get; set; } = true;
    
    public DateTime CreatedDate { get; set; } = DateTime.UtcNow;
    
    public DateTime? ModifiedDate { get; set; }
    
    public DateTime? LastPublishedDate { get; set; }
    
    public string? LastPublishedBy { get; set; }
    
    // Navigation properties
    [ForeignKey(nameof(StoreId))]
    public virtual Store Store { get; set; } = null!;
    
    public virtual ICollection<PublishJob> PublishJobs { get; set; } = new List<PublishJob>();
}
