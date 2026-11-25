using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin")]
[ApiController]
public class AdminJobSourcesController : ControllerBase
{
    private readonly IAdminApiService _adminService;
    private readonly IJobApiSyncService _syncService;

    public AdminJobSourcesController(IAdminApiService adminService, IJobApiSyncService syncService)
    {
        _adminService = adminService;
        _syncService = syncService;
    }

    /// <summary>
    /// View modular job sources (Indeed, Naukri, WorkIndia, Superset, Company Careers, Startup Careers, Apna, Custom APIs)
    /// </summary>
    [HttpGet("JobSources")]
    public async Task<IActionResult> GetJobSources()
    {
        try
        {
            var result = await _adminService.GetJobSourcesAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job sources fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobSources Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Add a new Job API or Scraper source
    /// </summary>
    [HttpPost("JobSources")]
    public async Task<IActionResult> CreateJobSource([FromBody] CreateJobSourceRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.BaseUrl))
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "Name and Base URL are required."
                });
            }

            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var created = await _adminService.CreateJobSourceAsync(request);

            await _adminService.InsertAuditLogAsync(
                adminId,
                "JOB_SOURCE_CREATED",
                "JobSource",
                created.SOURCE_ID.ToString(),
                $"Created new job source: {request.Name} ({request.BaseUrl})",
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            return Ok(new
            {
                status = HttpStatusCode.Created,
                message = "Job source created successfully",
                data = created
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CreateJobSource Error for {Name}", request.Name);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to create job source",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Delete a custom job source
    /// </summary>
    [HttpDelete("JobSources/{id:guid}")]
    public async Task<IActionResult> DeleteJobSource(Guid id)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var deleted = await _adminService.DeleteJobSourceAsync(id);

            if (deleted)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    "JOB_SOURCE_DELETED",
                    "JobSource",
                    id.ToString(),
                    $"Deleted job source: {id}",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job source deleted successfully",
                data = new { SOURCE_ID = id }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "DeleteJobSource Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to delete job source",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Live trigger fetch/sync from a job source API
    /// </summary>
    [HttpPost("JobSources/{id:guid}/Sync")]
    public async Task<IActionResult> SyncJobSource(Guid id)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var result = await _syncService.SyncSourceAsync(id);

            await _adminService.InsertAuditLogAsync(
                adminId,
                "JOB_SOURCE_SYNCED",
                "JobSource",
                id.ToString(),
                result.Message,
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = result.Message,
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "SyncJobSource Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to sync jobs from source",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Live trigger fetch/sync for all active job sources
    /// </summary>
    [HttpPost("JobSources/SyncAll")]
    public async Task<IActionResult> SyncAllJobSources()
    {
        try
        {
            var results = await _syncService.SyncAllSourcesAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = $"Successfully initiated sync across {results.Count} job sources",
                data = results
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "SyncAllJobSources Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to sync all job sources",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Enable or disable a job source connector
    /// </summary>
    [HttpPut("JobSources/{id:guid}/Status")]
    public async Task<IActionResult> UpdateJobSourceStatus(Guid id, [FromBody] UpdateJobSourceStatusRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.UpdateJobSourceStatusAsync(id, request.IS_ACTIVE);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    request.IS_ACTIVE ? "JOB_SOURCE_ENABLED" : "JOB_SOURCE_DISABLED",
                    "JobSource",
                    id.ToString(),
                    $"Job source status updated to {(request.IS_ACTIVE ? "Active" : "Disabled")}",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = $"Job source status updated to {(request.IS_ACTIVE ? "Active" : "Disabled")}",
                data = new { SOURCE_ID = id, IS_ACTIVE = request.IS_ACTIVE }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateJobSourceStatus Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Test live API connection, measure latency, and verify credentials
    /// </summary>
    [HttpPost("JobSources/{id:guid}/Test")]
    public async Task<IActionResult> TestJobSourceConnection(Guid id)
    {
        try
        {
            var result = await _syncService.TestConnectionAsync(id);
            return Ok(new
            {
                status = result.IsSuccess ? HttpStatusCode.OK : HttpStatusCode.BadRequest,
                message = result.Message,
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "TestJobSourceConnection Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to test job source connection",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Configure API credentials (API Key, OAuth Client ID / Secret)
    /// </summary>
    [HttpPut("JobSources/{id:guid}/Credentials")]
    public async Task<IActionResult> ConfigureCredentials(Guid id, [FromBody] ConfigureJobSourceCredentialsRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _syncService.ConfigureCredentialsAsync(id, request);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    "JOB_SOURCE_CREDENTIALS_CONFIGURED",
                    "JobSource",
                    id.ToString(),
                    "Updated API credentials and authentication method",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "API credentials updated successfully",
                data = new { SOURCE_ID = id }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "ConfigureCredentials Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to configure credentials",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// View fetched jobs from a specific job source connector
    /// </summary>
    [HttpGet("JobSources/{id:guid}/Jobs")]
    public async Task<IActionResult> GetSourceJobs(Guid id, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            var result = await _syncService.GetSourceJobsAsync(id, page, pageSize);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Source jobs fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetSourceJobs Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to get source jobs",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// View scraper ingestion run history logs
    /// </summary>
    [HttpGet("JobSourceLogs")]
    public async Task<IActionResult> GetJobSourceLogs([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            var result = await _adminService.GetJobSourceLogsAsync(page, pageSize);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job source logs fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobSourceLogs Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
