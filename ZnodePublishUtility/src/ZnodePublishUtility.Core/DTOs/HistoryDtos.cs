using ZnodePublishUtility.Core.Enums;

namespace ZnodePublishUtility.Core.DTOs;

/// <summary>
/// Filter parameters for publish history
/// </summary>
public class PublishHistoryFilter
{
    public PublishType? PublishType { get; set; }
    public PublishStatus? Status { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public string? SearchTerm { get; set; }
    public int PageNumber { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public string SortBy { get; set; } = "StartTime";
    public bool SortDescending { get; set; } = true;
}

/// <summary>
/// DTO for publish history list item
/// </summary>
public class PublishHistoryListDto
{
    public Guid HistoryId { get; set; }
    public Guid OriginalJobId { get; set; }
    public PublishType PublishType { get; set; }
    public string PublishTypeDisplay => PublishType.ToString();
    public PublishStatus FinalStatus { get; set; }
    public string StatusDisplay => FinalStatus.ToString();
    public int TargetId { get; set; }
    public string TargetName { get; set; } = string.Empty;
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Duration { get; set; } = string.Empty;
    public string? InitiatedBy { get; set; }
    public bool HasError { get; set; }
}

/// <summary>
/// DTO for detailed publish history with logs
/// </summary>
public class PublishHistoryDetailDto : PublishHistoryListDto
{
    public string CorrelationId { get; set; } = string.Empty;
    
    // Statistics
    public PublishHistoryStatsDto Stats { get; set; } = new();
    
    // Error (if failed)
    public PublishErrorDto? Error { get; set; }
    
    // Logs
    public List<PublishLogDto> Logs { get; set; } = new();
}

/// <summary>
/// DTO for publish history statistics
/// </summary>
public class PublishHistoryStatsDto
{
    public int TotalRecords { get; set; }
    public int ProcessedRecords { get; set; }
    public int? FailedRecords { get; set; }
    public double SuccessRate => TotalRecords > 0 
        ? Math.Round((double)ProcessedRecords / TotalRecords * 100, 2) 
        : 0;
}

/// <summary>
/// Paginated response wrapper
/// </summary>
public class PaginatedResponse<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int PageNumber { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    public bool HasPreviousPage => PageNumber > 1;
    public bool HasNextPage => PageNumber < TotalPages;
}
