using Microsoft.AspNetCore.Mvc;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Enums;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.API.Controllers;

[ApiController]
[Route("api/publish-jobs")]
public class PublishJobsController : ControllerBase
{
    private readonly IPublishService _publishService;

    public PublishJobsController(IPublishService publishService)
    {
        _publishService = publishService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<PublishJobDto>>>> GetActiveJobs()
    {
        var jobs = await _publishService.GetActiveJobsAsync();
        return Ok(ApiResponse<List<PublishJobDto>>.Ok(jobs));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PublishJobWithLogsDto>>> GetJob(Guid id)
    {
        var job = await _publishService.GetJobWithLogsAsync(id);
        if (job == null)
            return NotFound(ApiResponse<PublishJobWithLogsDto>.Fail("Job not found"));
        return Ok(ApiResponse<PublishJobWithLogsDto>.Ok(job));
    }

    [HttpGet("{id:guid}/logs")]
    public async Task<ActionResult<ApiResponse<List<PublishLogDto>>>> GetJobLogs(
        Guid id, [FromQuery] LogLevel? level = null, [FromQuery] string? search = null)
    {
        var logs = await _publishService.GetJobLogsAsync(id, level, search);
        return Ok(ApiResponse<List<PublishLogDto>>.Ok(logs));
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<ApiResponse>> CancelJob(Guid id, [FromQuery] string? cancelledBy = null)
    {
        var result = await _publishService.CancelPublishAsync(id, cancelledBy);
        if (!result)
            return NotFound(ApiResponse.Fail("Job not found or already completed"));
        return Ok(ApiResponse.Ok("Job cancelled successfully"));
    }
}

[ApiController]
[Route("api/publish-history")]
public class PublishHistoryController : ControllerBase
{
    private readonly IPublishHistoryService _historyService;

    public PublishHistoryController(IPublishHistoryService historyService)
    {
        _historyService = historyService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PaginatedResponse<PublishHistoryListDto>>>> GetHistory([FromQuery] PublishHistoryFilter filter)
    {
        var history = await _historyService.GetHistoryAsync(filter);
        return Ok(ApiResponse<PaginatedResponse<PublishHistoryListDto>>.Ok(history));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PublishHistoryDetailDto>>> GetHistoryDetail(Guid id)
    {
        var detail = await _historyService.GetHistoryDetailAsync(id);
        if (detail == null)
            return NotFound(ApiResponse<PublishHistoryDetailDto>.Fail("History entry not found"));
        return Ok(ApiResponse<PublishHistoryDetailDto>.Ok(detail));
    }

    [HttpGet("{id:guid}/export")]
    public async Task<IActionResult> ExportLogs(Guid id, [FromQuery] string format = "txt")
    {
        var content = await _historyService.ExportLogsAsync(id, format);
        var fileName = $"publish-logs-{id:N}.{format}";
        return File(System.Text.Encoding.UTF8.GetBytes(content), "text/plain", fileName);
    }
}
