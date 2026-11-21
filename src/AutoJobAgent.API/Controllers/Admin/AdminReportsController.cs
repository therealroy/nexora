using System.Net;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin")]
[ApiController]
public class AdminReportsController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminReportsController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Daily application report breakdown
    /// </summary>
    [HttpGet("Reports/Applications")]
    public async Task<IActionResult> GetApplicationReport([FromQuery] AdminReportRequest request)
    {
        try
        {
            var result = await _adminService.GetApplicationReportAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application report fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplicationReport Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Application count breakdown grouped by source
    /// </summary>
    [HttpGet("Reports/BySource")]
    public async Task<IActionResult> GetReportBySource([FromQuery] AdminReportRequest request)
    {
        try
        {
            var result = await _adminService.GetApplicationReportBySourceAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Source report fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetReportBySource Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Application count breakdown grouped by location
    /// </summary>
    [HttpGet("Reports/ByLocation")]
    public async Task<IActionResult> GetReportByLocation([FromQuery] AdminReportRequest request)
    {
        try
        {
            var result = await _adminService.GetApplicationReportByLocationAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Location report fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetReportByLocation Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Application count breakdown grouped by status
    /// </summary>
    [HttpGet("Reports/ByStatus")]
    public async Task<IActionResult> GetReportByStatus([FromQuery] AdminReportRequest request)
    {
        try
        {
            var result = await _adminService.GetApplicationReportByStatusAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Status report fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetReportByStatus Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// View system activity logs
    /// </summary>
    [HttpGet("ActivityLogs")]
    public async Task<IActionResult> GetActivityLogs([FromQuery] string? userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            var result = await _adminService.GetActivityLogsAsync(userId, page, pageSize);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Activity logs fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetActivityLogs Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
