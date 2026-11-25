using System.Net;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin")]
[ApiController]
public class AdminDashboardController : ControllerBase
{
    private readonly IAdminApiService _adminService;

    public AdminDashboardController(IAdminApiService adminService)
    {
        _adminService = adminService;
    }

    /// <summary>
    /// Get dynamic Admin Dashboard metrics from SQL Server
    /// </summary>
    [HttpGet("Dashboard")]
    public async Task<IActionResult> GetAdminDashboard()
    {
        try
        {
            var result = await _adminService.GetAdminDashboardAsync();
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Admin dashboard metrics not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Admin dashboard loaded successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetAdminDashboard Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
