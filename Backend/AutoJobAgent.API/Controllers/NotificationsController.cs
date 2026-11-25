using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/notifications")]
[ApiController]
public class NotificationsController : ControllerBase
{
    private readonly IApiService _apiService;

    public NotificationsController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get user notifications via Stored Procedure PROC_GET_NOTIFICATIONS or EF Core fallback
    /// </summary>
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetNotificationsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, message = "Notifications fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetNotifications Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Mark notification as read via Stored Procedure PROC_MARK_NOTIFICATION_READ
    /// </summary>
    [AllowAnonymous]
    [HttpPut("{id:guid}/read")]
    public async Task<IActionResult> MarkAsRead(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.MarkNotificationAsReadAsync(userId, id.ToString());
            return Ok(new { status = HttpStatusCode.OK, message = "Notification marked as read", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "MarkAsRead Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Mark all notifications as read
    /// </summary>
    [AllowAnonymous]
    [HttpPut("read-all")]
    public async Task<IActionResult> MarkAllAsRead()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.MarkNotificationAsReadAsync(userId, null);
            return Ok(new { status = HttpStatusCode.OK, message = "All notifications marked as read", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "MarkAllAsRead Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }
}
