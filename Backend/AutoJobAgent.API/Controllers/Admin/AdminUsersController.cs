using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/Users")]
[ApiController]
public class AdminUsersController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminUsersController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Search and list user accounts with pagination
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetUsers([FromQuery] AdminUserSearchRequest request)
    {
        try
        {
            var result = await _adminService.GetUsersAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Users fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetUsers Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Export all candidate records as Excel-compatible CSV
    /// </summary>
    [HttpGet("Export")]
    public async Task<IActionResult> ExportUsers()
    {
        try
        {
            var users = await _adminService.GetUsersAsync(new AdminUserSearchRequest { PAGE = 1, PAGE_SIZE = 10000 });
            var sb = new System.Text.StringBuilder();
            // Include UTF-8 Byte Order Mark (BOM) so Excel opens it with perfect encoding
            sb.Append('\uFEFF');
            sb.AppendLine("User ID,Email,Full Name,Phone Number,Location,Experience (Years),Applications,Status,Registered At");

            foreach (var u in users)
            {
                var email = $"\"{u.EMAIL?.Replace("\"", "\"\"")}\"";
                var name = $"\"{u.FULL_NAME?.Replace("\"", "\"\"")}\"";
                var phone = $"\"{u.PHONE?.Replace("\"", "\"\"")}\"";
                var loc = $"\"{u.LOCATION?.Replace("\"", "\"\"")}\"";
                var status = $"\"{u.STATUS?.Replace("\"", "\"\"")}\"";
                sb.AppendLine($"{u.USER_ID},{email},{name},{phone},{loc},{u.EXPERIENCE_YEARS},{u.TOTAL_APPLICATIONS},{status},{u.CREATED_AT:yyyy-MM-dd HH:mm:ss}");
            }

            var bytes = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
            return File(bytes, "text/csv", $"NEXORA_Registered_Candidates_{DateTime.UtcNow:yyyyMMdd_HHmmss}.csv");
        }
        catch (Exception ex)
        {
            Log.Error(ex, "ExportUsers Error");
            return StatusCode(500, new { message = "Failed to export users", error = ex.Message });
        }
    }

    /// <summary>
    /// Get user details by ID
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetUserById(string id)
    {
        try
        {
            var result = await _adminService.GetUserByIdAsync(id);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "User not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "User details fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetUserById Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Activate or Deactivate user account
    /// </summary>
    [HttpPut("{id}/Status")]
    public async Task<IActionResult> UpdateUserStatus(string id, [FromBody] UpdateUserStatusRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.UpdateUserStatusAsync(id, request.IS_ACTIVE);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    request.IS_ACTIVE ? "USER_ACTIVATED" : "USER_DEACTIVATED",
                    "User",
                    id,
                    $"User status updated to {(request.IS_ACTIVE ? "Active" : "Inactive")}",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = $"User status updated to {(request.IS_ACTIVE ? "Active" : "Inactive")}",
                data = new { USER_ID = id, IS_ACTIVE = request.IS_ACTIVE }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateUserStatus Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Delete user account and associated data
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.DeleteUserAsync(id);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    "USER_DELETED",
                    "User",
                    id,
                    "User deleted from system",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "User deleted successfully",
                data = new { USER_ID = id }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "DeleteUser Error for ID: {Id}", id);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
