using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Profile;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/profile")]
[ApiController]
public class ProfileController : ControllerBase
{
    private readonly IApiService _apiService;

    public ProfileController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get current user profile details
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetProfile()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? "default-test-user-id";

            var result = await _apiService.GetUserProfileAsync(userId);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "User profile not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Profile fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetProfile Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Update user profile details
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateUserProfileRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? "default-test-user-id";

            var result = await _apiService.UpdateUserProfileAsync(userId, request);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Failed to update profile",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Profile updated successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateProfile Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Upload or update user profile photo
    /// </summary>
    [HttpPost("photo")]
    public async Task<IActionResult> UploadPhoto(IFormFile file)
    {
        try
        {
            if (file == null || file.Length == 0)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "No image file provided" });
            }

            if (file.Length > 5 * 1024 * 1024)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Image size exceeds 5MB limit" });
            }

            var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".webp", ".gif" };
            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!allowedExtensions.Contains(ext))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Unsupported image format. Allowed: JPG, PNG, WEBP, GIF." });
            }

            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? "default-test-user-id";

            using var memoryStream = new MemoryStream();
            await file.CopyToAsync(memoryStream);
            var bytes = memoryStream.ToArray();
            var mime = file.ContentType?.StartsWith("image/") == true ? file.ContentType : "image/jpeg";
            var dataUrl = $"data:{mime};base64,{Convert.ToBase64String(bytes)}";

            var updated = await _apiService.UpdateUserProfileAsync(userId, new UpdateUserProfileRequest
            {
                PROFILE_PICTURE_URL = dataUrl
            });

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Profile photo updated successfully",
                data = new { photoUrl = dataUrl, profile = updated }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UploadPhoto Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Remove user profile photo
    /// </summary>
    [HttpDelete("photo")]
    public async Task<IActionResult> DeletePhoto()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? "default-test-user-id";

            var updated = await _apiService.UpdateUserProfileAsync(userId, new UpdateUserProfileRequest
            {
                PROFILE_PICTURE_URL = ""
            });

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Profile photo removed successfully",
                data = new { photoUrl = (string?)null, profile = updated }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "DeletePhoto Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
