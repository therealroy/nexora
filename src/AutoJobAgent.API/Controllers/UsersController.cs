using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Profile;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/users")]
[ApiController]
public class UsersController : ControllerBase
{
    private readonly IApiService _apiService;

    public UsersController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get user profile details
    /// </summary>
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "default-test-user-id";

            var result = await _apiService.GetUserProfileAsync(userId);
            if (result == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "User profile not found", data = "" });
            }

            return Ok(new { status = HttpStatusCode.OK, message = "Profile fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetProfile Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Update user profile details
    /// </summary>
    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateUserProfileRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "default-test-user-id";

            var result = await _apiService.UpdateUserProfileAsync(userId, request);
            if (result == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Failed to update profile", data = "" });
            }

            return Ok(new { status = HttpStatusCode.OK, message = "Profile updated successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateProfile Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }
}
