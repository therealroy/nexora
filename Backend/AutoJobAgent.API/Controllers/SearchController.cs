using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/search")]
[ApiController]
public class SearchController : ControllerBase
{
    private readonly IApiService _apiService;

    public SearchController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Search jobs via Stored Procedure PROC_SEARCH_JOBS
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> Search([FromQuery] JobSearchRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
            var result = await _apiService.SearchJobsAsync(request, userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Search executed successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Search Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Trigger job search run
    /// </summary>
    [HttpPost("run")]
    public async Task<IActionResult> RunSearch([FromBody] JobSearchRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
            var result = await _apiService.SearchJobsAsync(request, userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Search executed successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Search Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
