using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents a log entry for a publish job
/// </summary>
public class PublishLog
{
    [Key]
    public long LogId { get; set; }
    
    [Required]
    public Guid JobId { get; set; }
    
    [Required]
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    
    [Required]
    public LogLevel Level { get; set; } = LogLevel.Info;
    
    [Required]
    [MaxLength(500)]
    public string Message { get; set; } = string.Empty;
    
    [MaxLength(2000)]
    public string? Details { get; set; }
    
    [MaxLength(100)]
    public string? Stage { get; set; }
    
    [MaxLength(200)]
    public string? Source { get; set; }
    
    // Navigation property
    [ForeignKey(nameof(JobId))]
    public virtual PublishJob Job { get; set; } = null!;
}
