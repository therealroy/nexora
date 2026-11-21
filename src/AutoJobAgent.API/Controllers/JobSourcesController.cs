using System.Net;
using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[AllowAnonymous]
[Route("api/v1/job-sources")]
[ApiController]
public class JobSourcesController : ControllerBase
{
    private readonly IApiService _apiService;

    public JobSourcesController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get list of modular job sources via Stored Procedure PROC_GET_JOB_SOURCES or SQLite
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetJobSources()
    {
        try
        {
            var result = await _apiService.GetJobSourcesAsync();
            return Ok(new { status = HttpStatusCode.OK, message = "Job sources fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobSources Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Get multi-platform job integrations (Indeed, LinkedIn, Naukri.com)
    /// </summary>
    [HttpGet("integrations")]
    public async Task<IActionResult> GetPlatformIntegrations()
    {
        try
        {
            var result = await _apiService.GetPlatformIntegrationsAsync();
            return Ok(new { status = HttpStatusCode.OK, message = "Platform integrations fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetPlatformIntegrations Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Connect, disconnect, or configure platform integration credentials
    /// </summary>
    [HttpPost("integrations")]
    public async Task<IActionResult> UpdatePlatformIntegration([FromBody] UpdatePlatformIntegrationRequest request)
    {
        try
        {
            var result = await _apiService.UpdatePlatformIntegrationAsync(request);
            if (result == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Platform integration update failed", data = "" });
            }

            return Ok(new { status = HttpStatusCode.OK, message = "Platform integration updated successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdatePlatformIntegration Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Trigger synchronization for a platform integration
    /// </summary>
    [HttpPost("integrations/{slug}/sync")]
    public async Task<IActionResult> SyncPlatformIntegration(string slug)
    {
        try
        {
            var req = new UpdatePlatformIntegrationRequest { Slug = slug, Action = "sync" };
            var result = await _apiService.UpdatePlatformIntegrationAsync(req);
            return Ok(new { status = HttpStatusCode.OK, message = $"Successfully synchronized {slug.ToUpperInvariant()} jobs", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "SyncPlatformIntegration Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Get dynamic aggregated job statistics across all registered platform connectors
    /// </summary>
    [HttpGet("statistics")]
    public async Task<IActionResult> GetJobStatistics()
    {
        try
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetJobStatisticsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, message = "Job statistics fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobStatistics Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Centralized synchronization across all active registered platform connectors
    /// </summary>
    [HttpPost("sync-all")]
    public async Task<IActionResult> SyncAllConnectors()
    {
        try
        {
            var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value
                        ?? "roy417996@gmail.com";

            var result = await _apiService.SyncAllConnectorsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, message = "Centralized multi-platform job synchronization completed", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "SyncAllConnectors Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }
}
