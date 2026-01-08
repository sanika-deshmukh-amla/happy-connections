namespace ZnodePublishUtility.Core.Enums;

/// <summary>
/// Type of publish operation
/// </summary>
public enum PublishType
{
    Catalog = 1,
    Store = 2,
    CMS = 3
}

/// <summary>
/// Status of a publish job
/// </summary>
public enum PublishStatus
{
    Idle = 0,
    Queued = 1,
    InProgress = 2,
    Completed = 3,
    Failed = 4,
    Cancelled = 5
}

/// <summary>
/// Log level for publish logs
/// </summary>
public enum LogLevel
{
    Info = 0,
    Warning = 1,
    Error = 2,
    Success = 3
}
