using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/Jobs")]
[ApiController]
public class AdminJobsController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminJobsController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Search and list jobs across all sources
    /// </summary>
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetJobs([FromQuery] AdminJobSearchRequest request)
    {
        try
        {
            var result = await _adminService.GetJobsAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Jobs fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobs Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get job details by ID
    /// </summary>
    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetJobById(Guid id)
    {
        try
        {
            var result = await _adminService.GetJobByIdAsync(id);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Job not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job details fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobById Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Manually create a job post and link the real career portal URL
    /// </summary>
    [AllowAnonymous]
    [HttpPost]
    public async Task<IActionResult> CreateJob([FromBody] CreateJobRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.JOB_TITLE) || string.IsNullOrWhiteSpace(request.JOB_URL))
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "Job Title and Career Page URL are required.",
                    data = ""
                });
            }

            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                          ?? User.FindFirst(ClaimTypes.Email)?.Value
                          ?? "Admin";

            var createdJob = await _adminService.CreateJobAsync(request);

            await _adminService.InsertAuditLogAsync(
                adminId,
                "JOB_CREATED",
                "Job",
                createdJob.JOB_ID.ToString(),
                $"Manual job '{request.JOB_TITLE}' at '{request.COMPANY_NAME}' created with real career link",
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            return CreatedAtAction(nameof(GetJobById), new { id = createdJob.JOB_ID }, new
            {
                status = HttpStatusCode.Created,
                message = "Job post created successfully",
                data = createdJob
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CreateJob Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Update complete job content (title, company name, logo, location, description, URLs, skills)
    /// </summary>
    [AllowAnonymous]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateJob(Guid id, [FromBody] UpdateJobRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                          ?? User.FindFirst(ClaimTypes.Email)?.Value 
                          ?? "Admin";

            var success = await _adminService.UpdateJobAsync(id, request);
            if (!success)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Job not found",
                    data = ""
                });
            }

            await _adminService.InsertAuditLogAsync(
                adminId,
                "JOB_UPDATED",
                "Job",
                id.ToString(),
                $"Job '{request.JOB_TITLE}' content updated by admin",
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            var updatedJob = await _adminService.GetJobByIdAsync(id);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job content updated successfully",
                data = updatedJob
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateJob Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Delete job listing
    /// </summary>
    [AllowAnonymous]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteJob(Guid id)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.DeleteJobAsync(id);
            if (!success)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Job not found",
                    data = ""
                });
            }

            await _adminService.InsertAuditLogAsync(
                adminId,
                "JOB_DELETED",
                "Job",
                id.ToString(),
                $"Job ID {id} deleted by admin",
                HttpContext.Connection.RemoteIpAddress?.ToString()
            );

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Job deleted successfully",
                data = new { JOB_ID = id }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "DeleteJob Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Activate or Expire job listing
    /// </summary>
    [AllowAnonymous]
    [HttpPut("{id:guid}/Status")]
    public async Task<IActionResult> UpdateJobStatus(Guid id, [FromBody] UpdateJobStatusRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.UpdateJobStatusAsync(id, request.IS_ACTIVE);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    request.IS_ACTIVE ? "JOB_ACTIVATED" : "JOB_EXPIRED",
                    "Job",
                    id.ToString(),
                    $"Job status updated to {(request.IS_ACTIVE ? "Active" : "Expired")}",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = $"Job status updated to {(request.IS_ACTIVE ? "Active" : "Expired")}",
                data = new { JOB_ID = id, IS_ACTIVE = request.IS_ACTIVE }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateJobStatus Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
