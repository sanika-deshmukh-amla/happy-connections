using Microsoft.AspNetCore.Mvc;
using ZnodePublishUtility.Core.DTOs;
using ZnodePublishUtility.Core.Interfaces;

namespace ZnodePublishUtility.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StoresController : ControllerBase
{
    private readonly IStoreService _storeService;
    private readonly IPublishService _publishService;

    public StoresController(IStoreService storeService, IPublishService publishService)
    {
        _storeService = storeService;
        _publishService = publishService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<StoreDto>>>> GetAll([FromQuery] string? search = null)
    {
        var stores = await _storeService.GetAllStoresAsync(search);
        return Ok(ApiResponse<List<StoreDto>>.Ok(stores));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<StoreDto>>> GetById(int id)
    {
        var store = await _storeService.GetStoreByIdAsync(id);
        if (store == null)
            return NotFound(ApiResponse<StoreDto>.Fail("Store not found"));
        return Ok(ApiResponse<StoreDto>.Ok(store));
    }

    [HttpPost("{id}/publish")]
    public async Task<ActionResult<ApiResponse<PublishStartResponse>>> Publish(int id, [FromBody] PublishRequest? request = null)
    {
        if (!await _storeService.ExistsAsync(id))
            return NotFound(ApiResponse<PublishStartResponse>.Fail("Store not found"));

        var publishRequest = new PublishRequest
        {
            PublishType = Core.Enums.PublishType.Store,
            TargetId = id,
            InitiatedBy = request?.InitiatedBy
        };

        var result = await _publishService.StartPublishAsync(publishRequest);
        return Ok(ApiResponse<PublishStartResponse>.Ok(result, "Store publish started"));
    }
}

[ApiController]
[Route("api/[controller]")]
public class PortalsController : ControllerBase
{
    private readonly IPortalService _portalService;
    private readonly IPublishService _publishService;

    public PortalsController(IPortalService portalService, IPublishService publishService)
    {
        _portalService = portalService;
        _publishService = publishService;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<PortalDto>>>> GetAll([FromQuery] string? search = null, [FromQuery] int? storeId = null)
    {
        var portals = await _portalService.GetAllPortalsAsync(search, storeId);
        return Ok(ApiResponse<List<PortalDto>>.Ok(portals));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<PortalDto>>> GetById(int id)
    {
        var portal = await _portalService.GetPortalByIdAsync(id);
        if (portal == null)
            return NotFound(ApiResponse<PortalDto>.Fail("Portal not found"));
        return Ok(ApiResponse<PortalDto>.Ok(portal));
    }

    [HttpPost("{id}/publish")]
    public async Task<ActionResult<ApiResponse<PublishStartResponse>>> Publish(int id, [FromBody] PublishRequest? request = null)
    {
        if (!await _portalService.ExistsAsync(id))
            return NotFound(ApiResponse<PublishStartResponse>.Fail("Portal not found"));

        var publishRequest = new PublishRequest
        {
            PublishType = Core.Enums.PublishType.CMS,
            TargetId = id,
            InitiatedBy = request?.InitiatedBy
        };

        var result = await _publishService.StartPublishAsync(publishRequest);
        return Ok(ApiResponse<PublishStartResponse>.Ok(result, "CMS publish started"));
    }
}
