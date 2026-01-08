using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.Entities;

/// <summary>
/// Represents a historical record of a completed publish job
/// </summary>
public class PublishHistory
{
    [Key]
    public Guid HistoryId { get; set; } = Guid.NewGuid();
    
    /// <summary>
    /// Original job ID for reference
    /// </summary>
    public Guid OriginalJobId { get; set; }
    
    [Required]
    public PublishType PublishType { get; set; }
    
    [Required]
    public PublishStatus FinalStatus { get; set; }
    
    public int TargetId { get; set; }
    
    [MaxLength(200)]
    public string TargetName { get; set; } = string.Empty;
    
    [Required]
    public DateTime StartTime { get; set; }
    
    [Required]
    public DateTime EndTime { get; set; }
    
    /// <summary>
    /// Duration in seconds
    /// </summary>
    public int DurationSeconds { get; set; }
    
    [MaxLength(100)]
    public string? InitiatedBy { get; set; }
    
    [MaxLength(50)]
    public string CorrelationId { get; set; } = string.Empty;
    
    // Statistics
    public int TotalRecords { get; set; }
    
    public int ProcessedRecords { get; set; }
    
    public int? FailedRecords { get; set; }
    
    // Error information (if failed)
    [MaxLength(1000)]
    public string? ErrorMessage { get; set; }
    
    [MaxLength(100)]
    public string? ErrorStage { get; set; }
    
    /// <summary>
    /// JSON serialized logs for archival
    /// </summary>
    [Column(TypeName = "nvarchar(max)")]
    public string? LogsJson { get; set; }
    
    /// <summary>
    /// Calculated duration string
    /// </summary>
    [NotMapped]
    public string DurationFormatted
    {
        get
        {
            var ts = TimeSpan.FromSeconds(DurationSeconds);
            if (ts.TotalHours >= 1)
                return $"{(int)ts.TotalHours}h {ts.Minutes}m {ts.Seconds}s";
            if (ts.TotalMinutes >= 1)
                return $"{ts.Minutes}m {ts.Seconds}s";
            return $"{ts.Seconds}s";
        }
    }
}
