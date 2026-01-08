using Microsoft.AspNetCore.SignalR;
using ZnodePublishUtility.Core.DTOs;

namespace ZnodePublishUtility.API.Hubs;

/// <summary>
/// SignalR hub for real-time publish progress updates
/// </summary>
public class PublishHub : Hub
{
    public async Task JoinJobGroup(string jobId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"job-{jobId}");
    }

    public async Task LeaveJobGroup(string jobId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"job-{jobId}");
    }

    public async Task JoinAllJobs()
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, "all-jobs");
    }

    public async Task LeaveAllJobs()
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, "all-jobs");
    }
}
