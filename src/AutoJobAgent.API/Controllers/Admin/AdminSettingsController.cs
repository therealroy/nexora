using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/Settings")]
[ApiController]
public class AdminSettingsController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminSettingsController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Get dynamic system configuration settings from SQL Server
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetSettings()
    {
        try
        {
            var result = await _adminService.GetSettingsAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "System settings fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetSettings Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Update a system configuration setting value in SQL Server
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpdateSetting([FromBody] UpdateAdminSettingsRequest request)
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.UpdateSettingAsync(request.SETTING_KEY, request.SETTING_VALUE);

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    "SETTING_UPDATED",
                    "SystemSetting",
                    request.SETTING_KEY,
                    $"Setting '{request.SETTING_KEY}' updated to '{request.SETTING_VALUE}'",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = $"Setting '{request.SETTING_KEY}' updated successfully",
                data = new { SETTING_KEY = request.SETTING_KEY, SETTING_VALUE = request.SETTING_VALUE }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateSetting Error for Key: {Key}", request.SETTING_KEY);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Dynamically clear all system test data while preserving admin user and defaults
    /// </summary>
    [HttpPost("ClearData")]
    public async Task<IActionResult> ClearSystemData()
    {
        try
        {
            var adminId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Admin";
            var success = await _adminService.ClearSystemDataAsync();

            if (success)
            {
                await _adminService.InsertAuditLogAsync(
                    adminId,
                    "SYSTEM_DATA_CLEARED",
                    "System",
                    null,
                    "All dynamic test data was wiped from SQL Server",
                    HttpContext.Connection.RemoteIpAddress?.ToString()
                );
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "All system test data cleared dynamically from SQL Server",
                data = new { CLEARED = success }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "ClearSystemData Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to clear system data",
                error = ex.Message
            });
        }
    }
}
