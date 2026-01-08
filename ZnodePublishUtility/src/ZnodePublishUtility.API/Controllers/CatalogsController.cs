using Microsoft.AspNetCore.Mvc;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CatalogsController : ControllerBase
{
    private readonly ICatalogService _catalogService;
    private readonly IPublishService _publishService;

    public CatalogsController(ICatalogService catalogService, IPublishService publishService)
    {
        _catalogService = catalogService;
        _publishService = publishService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<CatalogDto>>>> GetAll([FromQuery] string? search = null)
    {
        var catalogs = await _catalogService.GetAllCatalogsAsync(search);
        return Ok(ApiResponse<List<CatalogDto>>.Ok(catalogs));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<CatalogDto>>> GetById(int id)
    {
        var catalog = await _catalogService.GetCatalogByIdAsync(id);
        if (catalog == null)
            return NotFound(ApiResponse<CatalogDto>.Fail("Catalog not found"));
        return Ok(ApiResponse<CatalogDto>.Ok(catalog));
    }

    [HttpPost("{id}/publish")]
    public async Task<ActionResult<ApiResponse<PublishStartResponse>>> Publish(int id, [FromBody] PublishRequest? request = null)
    {
        if (!await _catalogService.ExistsAsync(id))
            return NotFound(ApiResponse<PublishStartResponse>.Fail("Catalog not found"));

        var publishRequest = new PublishRequest
        {
            PublishType = Core.Enums.PublishType.Catalog,
            TargetId = id,
            InitiatedBy = request?.InitiatedBy,
            Options = request?.Options
        };

        var result = await _publishService.StartPublishAsync(publishRequest);
        return Ok(ApiResponse<PublishStartResponse>.Ok(result, "Catalog publish started"));
    }
}
