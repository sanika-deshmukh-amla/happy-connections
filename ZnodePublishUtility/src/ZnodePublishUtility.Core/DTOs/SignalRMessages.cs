namespace ZnodePublishUtility.Core.DTOs;

/// <summary>
/// SignalR message for progress updates
/// </summary>
public class PublishProgressMessage
{
    public Guid JobId { get; set; }
    public string Stage { get; set; } = string.Empty;
    public int Percent { get; set; }
    public string Message { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public PublishProgressDetailsDto? Details { get; set; }
}

/// <summary>
/// SignalR message for status changes
/// </summary>
public class PublishStatusMessage
{
    public Guid JobId { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? Message { get; set; }
    public PublishErrorDto? Error { get; set; }
}

/// <summary>
/// SignalR message for log entries
/// </summary>
public class PublishLogMessage
{
    public Guid JobId { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string Level { get; set; } = "info";
    public string Message { get; set; } = string.Empty;
    public string? Details { get; set; }
    public string? Stage { get; set; }
}
