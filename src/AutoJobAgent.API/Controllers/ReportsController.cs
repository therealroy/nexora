using System.Net;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/reports")]
[ApiController]
public class ReportsController : ControllerBase
{
    private readonly IApiService _apiService;

    public ReportsController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Get daily statistics report by date or ID
    /// </summary>
    [HttpGet("daily")]
    public async Task<IActionResult> GetDailyReport([FromQuery] string? date)
    {
        try
        {
            if (!string.IsNullOrWhiteSpace(date))
            {
                if (Guid.TryParse(date, out var guid))
                {
                    var reportById = await _apiService.GetReportByIdAsync(guid);
                    if (reportById != null)
                    {
                        return Ok(new { status = HttpStatusCode.OK, message = "Daily report fetched successfully", data = reportById });
                    }
                }

                if (DateTime.TryParse(date, out var parsedDate))
                {
                    var reportByDate = await _apiService.GetDailyReportAsync(parsedDate);
                    return Ok(new { status = HttpStatusCode.OK, message = "Daily report fetched successfully", data = reportByDate });
                }
            }

            var result = await _apiService.GetDailyReportAsync(DateTime.UtcNow);
            return Ok(new { status = HttpStatusCode.OK, message = "Daily report fetched successfully", data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetDailyReport Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Get historical daily reports
    /// </summary>
    [HttpGet("history")]
    public async Task<IActionResult> GetDailyReportsHistory()
    {
        try
        {
            var history = await _apiService.GetDailyReportHistoryAsync();
            return Ok(new { status = HttpStatusCode.OK, message = "Daily report history fetched successfully", data = history });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetDailyReportsHistory Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }

    /// <summary>
    /// Get daily statistics report by ID
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetReportById(string id)
    {
        try
        {
            if (Guid.TryParse(id, out var guid))
            {
                var report = await _apiService.GetReportByIdAsync(guid);
                if (report != null)
                {
                    return Ok(new { status = HttpStatusCode.OK, message = "Report fetched successfully", data = report });
                }
            }

            if (DateTime.TryParse(id, out var parsedDate))
            {
                var report = await _apiService.GetDailyReportAsync(parsedDate);
                if (report != null)
                {
                    return Ok(new { status = HttpStatusCode.OK, message = "Report fetched successfully", data = report });
                }
            }

            var fallback = await _apiService.GetDailyReportAsync(DateTime.UtcNow);
            return Ok(new { status = HttpStatusCode.OK, message = "Daily report fetched successfully", data = fallback });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetReportById Error");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = "Internal Server Error", error = ex.Message });
        }
    }
}
