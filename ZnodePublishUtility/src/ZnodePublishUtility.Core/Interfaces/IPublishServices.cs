using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.Interfaces;

/// <summary>
/// Service interface for publish operations
/// </summary>
public interface IPublishService
{
    /// <summary>
    /// Start a new publish job
    /// </summary>
    Task<PublishStartResponse> StartPublishAsync(PublishRequest request);
    
    /// <summary>
    /// Cancel a running publish job
    /// </summary>
    Task<bool> CancelPublishAsync(Guid jobId, string? cancelledBy = null);
    
    /// <summary>
    /// Get all active publish jobs
    /// </summary>
    Task<List<PublishJobDto>> GetActiveJobsAsync();
    
    /// <summary>
    /// Get a specific job by ID
    /// </summary>
    Task<PublishJobDto?> GetJobByIdAsync(Guid jobId);
    
    /// <summary>
    /// Get a job with all its logs
    /// </summary>
    Task<PublishJobWithLogsDto?> GetJobWithLogsAsync(Guid jobId);
    
    /// <summary>
    /// Get logs for a specific job with optional filtering
    /// </summary>
    Task<List<PublishLogDto>> GetJobLogsAsync(Guid jobId, LogLevel? level = null, string? searchTerm = null);
}

/// <summary>
/// Service interface for publish history
/// </summary>
public interface IPublishHistoryService
{
    /// <summary>
    /// Get paginated publish history
    /// </summary>
    Task<PaginatedResponse<PublishHistoryListDto>> GetHistoryAsync(PublishHistoryFilter filter);
    
    /// <summary>
    /// Get detailed history entry with logs
    /// </summary>
    Task<PublishHistoryDetailDto?> GetHistoryDetailAsync(Guid historyId);
    
    /// <summary>
    /// Export logs for a history entry
    /// </summary>
    Task<string> ExportLogsAsync(Guid historyId, string format = "txt");
}

/// <summary>
/// Service interface for real-time notifications
/// </summary>
public interface IPublishNotificationService
{
    Task NotifyProgressAsync(Guid jobId, PublishProgressMessage progress);
    Task NotifyStatusChangeAsync(Guid jobId, PublishStatusMessage status);
    Task NotifyLogAsync(Guid jobId, PublishLogMessage log);
}
