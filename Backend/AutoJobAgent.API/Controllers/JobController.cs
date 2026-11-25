using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/jobs")]
[ApiController]
public class JobController : ControllerBase
{
    private readonly IApiService _apiService;

    public JobController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Search jobs via Stored Procedure PROC_SEARCH_JOBS or EF Core SQLite Fallback
    /// </summary>
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> SearchJobs([FromQuery] JobSearchRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
            var result = await _apiService.SearchJobsAsync(request, userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Jobs fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "SearchJobs Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get job details by ID via Stored Procedure PROC_GET_JOB_BY_ID
    /// </summary>
    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetJobById(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetJobByIdAsync(userId, id.ToString());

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
            Log.Error(ex, "GetJobById Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Calculate AI Resume Compatibility Score and skills breakdown for a job
    /// </summary>
    [AllowAnonymous]
    [HttpGet("{id:guid}/match")]
    public async Task<IActionResult> GetJobMatch(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.CalculateJobMatchAsync(userId, id.ToString());
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Job not found for match calculation",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "AI Match evaluation completed successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetJobMatch Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
