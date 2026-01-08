using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents an active or completed publish job
/// </summary>
public class PublishJob
{
    [Key]
    public Guid JobId { get; set; } = Guid.NewGuid();
    
    [Required]
    public PublishType PublishType { get; set; }
    
    [Required]
    public PublishStatus Status { get; set; } = PublishStatus.Queued;
    
    /// <summary>
    /// Reference to the target entity (CatalogId, StoreId, or PortalId)
    /// </summary>
    public int TargetId { get; set; }
    
    [MaxLength(200)]
    public string TargetName { get; set; } = string.Empty;
    
    [Required]
    public DateTime StartTime { get; set; } = DateTime.UtcNow;
    
    public DateTime? EndTime { get; set; }
    
    [MaxLength(100)]
    public string? InitiatedBy { get; set; }
    
    /// <summary>
    /// Correlation ID for tracking across systems
    /// </summary>
    [MaxLength(50)]
    public string CorrelationId { get; set; } = Guid.NewGuid().ToString("N");
    
    // Progress tracking
    [MaxLength(100)]
    public string CurrentStage { get; set; } = "Initializing";
    
    public int ProgressPercent { get; set; }
    
    [MaxLength(500)]
    public string? ProgressMessage { get; set; }
    
    // For catalog publish - product indexing stats
    public int? TotalProducts { get; set; }
    
    public int? IndexedProducts { get; set; }
    
    public int? FailedProducts { get; set; }
    
    // Error information
    [MaxLength(1000)]
    public string? ErrorMessage { get; set; }
    
    [MaxLength(100)]
    public string? ErrorStage { get; set; }
    
    // Navigation properties for optional foreign keys
    public int? CatalogId { get; set; }
    [ForeignKey(nameof(CatalogId))]
    public virtual Catalog? Catalog { get; set; }
    
    public int? StoreId { get; set; }
    [ForeignKey(nameof(StoreId))]
    public virtual Store? Store { get; set; }
    
    public int? PortalId { get; set; }
    [ForeignKey(nameof(PortalId))]
    public virtual Portal? Portal { get; set; }
    
    // Logs
    public virtual ICollection<PublishLog> Logs { get; set; } = new List<PublishLog>();
    
    /// <summary>
    /// Calculated duration
    /// </summary>
    [NotMapped]
    public TimeSpan? Duration => EndTime.HasValue ? EndTime.Value - StartTime : DateTime.UtcNow - StartTime;
}
