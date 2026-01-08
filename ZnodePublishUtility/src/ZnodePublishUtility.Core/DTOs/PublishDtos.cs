using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.DTOs;

/// <summary>
/// Request to start a publish operation
/// </summary>
public class PublishRequest
{
    public PublishType PublishType { get; set; }
    public int TargetId { get; set; }
    public string? InitiatedBy { get; set; }
    public Dictionary<string, string>? Options { get; set; }
}

/// <summary>
/// Response after starting a publish operation
/// </summary>
public class PublishStartResponse
{
    public Guid JobId { get; set; }
    public PublishStatus Status { get; set; }
    public string Message { get; set; } = string.Empty;
    public string CorrelationId { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
}

/// <summary>
/// DTO for active publish job
/// </summary>
public class PublishJobDto
{
    public Guid JobId { get; set; }
    public PublishType PublishType { get; set; }
    public string PublishTypeDisplay => PublishType.ToString();
    public PublishStatus Status { get; set; }
    public string StatusDisplay => Status.ToString();
    public int TargetId { get; set; }
    public string TargetName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime? EndTime { get; set; }
    public string? InitiatedBy { get; set; }
    public string CorrelationId { get; set; } = string.Empty;
    
    // Progress
    public PublishProgressDto Progress { get; set; } = new();
    
    // Error (if failed)
    public PublishErrorDto? Error { get; set; }
    
    // Duration
    public string Duration { get; set; } = string.Empty;
}

/// <summary>
/// DTO for publish progress
/// </summary>
public class PublishProgressDto
{
    public string Stage { get; set; } = string.Empty;
    public int Percent { get; set; }
    public string Message { get; set; } = string.Empty;
    public PublishProgressDetailsDto? Details { get; set; }
}

/// <summary>
/// DTO for detailed progress information
/// </summary>
public class PublishProgressDetailsDto
{
    public int? TotalProducts { get; set; }
    public int? IndexedProducts { get; set; }
    public int? RemainingProducts { get; set; }
    public int? FailedProducts { get; set; }
    public string? EstimatedTime { get; set; }
    public string? ActualTime { get; set; }
}

/// <summary>
/// DTO for error information
/// </summary>
public class PublishErrorDto
{
    public string Message { get; set; } = string.Empty;
    public string Stage { get; set; } = string.Empty;
    public string CorrelationId { get; set; } = string.Empty;
}

/// <summary>
/// DTO for publish log entry
/// </summary>
public class PublishLogDto
{
    public long LogId { get; set; }
    public DateTime Timestamp { get; set; }
    public LogLevel Level { get; set; }
    public string LevelDisplay => Level.ToString().ToLower();
    public string Message { get; set; } = string.Empty;
    public string? Details { get; set; }
    public string? Stage { get; set; }
    public string? Source { get; set; }
}

/// <summary>
/// DTO for job with logs
/// </summary>
public class PublishJobWithLogsDto : PublishJobDto
{
    public List<PublishLogDto> Logs { get; set; } = new();
}
