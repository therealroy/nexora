using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/dashboard")]
[ApiController]
public class DashboardController : ControllerBase
{
    private readonly IApiService _apiService;

    public DashboardController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get live dashboard summary
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetDashboard()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;

            var result = await _apiService.GetDashboardAsync(userId);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Dashboard data not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Dashboard summary fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetDashboard Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get real-time dashboard KPI statistics (Discovered, Submitted, Confirmed, Failed, Interviews, Offers)
    /// </summary>
    [HttpGet("statistics")]
    public async Task<IActionResult> GetStatistics()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;
            var result = await _apiService.GetDashboardStatisticsAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Dashboard statistics fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetStatistics Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get real-time automation engine telemetry status
    /// </summary>
    [HttpGet("automation-status")]
    public async Task<IActionResult> GetAutomationStatus()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;
            var result = await _apiService.GetAutomationTelemetryStatusAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Automation telemetry status fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetAutomationStatus Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get applications aggregated by platform source
    /// </summary>
    [HttpGet("application-sources")]
    public async Task<IActionResult> GetApplicationSources()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;
            var result = await _apiService.GetApplicationSourcesAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application sources aggregated successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplicationSources Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get applications aggregated by target location
    /// </summary>
    [HttpGet("target-locations")]
    public async Task<IActionResult> GetTargetLocations()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;
            var result = await _apiService.GetTargetLocationsAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Target locations aggregated successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetTargetLocations Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Trigger automation engine run cycle
    /// </summary>
    [HttpPost("run-automation")]
    public async Task<IActionResult> RunAutomationEngine()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? string.Empty;
            var result = await _apiService.RunAutomationEngineCycleAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Automation engine cycle completed successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "RunAutomationEngine Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
