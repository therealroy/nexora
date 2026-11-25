using System.Net;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/Applications")]
[ApiController]
public class AdminApplicationsController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminApplicationsController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Monitor job applications system-wide with multi-parameter filtering and pagination
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetApplications([FromQuery] AdminApplicationSearchRequest request)
    {
        try
        {
            var result = await _adminService.GetApplicationsAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Applications fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplications Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
