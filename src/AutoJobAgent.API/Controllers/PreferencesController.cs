using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/preferences")]
[ApiController]
public class PreferencesController : ControllerBase
{
    private readonly IApiService _apiService;

    public PreferencesController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get user job preferences
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetPreferences()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
            var result = await _apiService.GetUserProfileAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, message = "Preferences fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetPreferences Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }
}
