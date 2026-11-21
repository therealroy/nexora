using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Salary;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/salary")]
[ApiController]
public class SalaryController : ControllerBase
{
    private readonly ISalaryService _salaryService;

    public SalaryController(ISalaryService salaryService)
    {
        _salaryService = salaryService;
    }

    private string? GetCurrentUserId()
    {
        return User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboardSummary(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var summary = await _salaryService.GetDashboardSummaryAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = summary });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting salary dashboard summary");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("calculate-expected")]
    public async Task<IActionResult> CalculateExpectedSalary([FromBody] ExpectedSalaryCalculationRequest request, CancellationToken ct)
    {
        try
        {
            var result = await _salaryService.CalculateExpectedSalaryAsync(request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error calculating expected salary");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("market-comparisons")]
    public async Task<IActionResult> GetMarketSalaryComparisons([FromQuery] MarketSalaryQuery query, CancellationToken ct)
    {
        try
        {
            var list = await _salaryService.GetMarketSalaryComparisonsAsync(query, ct);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching market salary comparisons");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("companies")]
    public async Task<IActionResult> GetCompanySalaries([FromQuery] string? company, [FromQuery] string? role, [FromQuery] string? location, CancellationToken ct)
    {
        try
        {
            var list = await _salaryService.GetCompanySalariesAsync(company, role, location, ct);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching company salaries");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("negotiate")]
    public async Task<IActionResult> GenerateNegotiationStrategy([FromBody] AiSalaryNegotiationRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId() ?? "guest_candidate";
            var result = await _salaryService.GenerateNegotiationStrategyAsync(userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error generating AI salary negotiation strategy");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("breakdown")]
    public IActionResult CalculateSalaryBreakdown([FromBody] SalaryBreakdownRequest request)
    {
        try
        {
            var result = _salaryService.CalculateSalaryBreakdown(request);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error calculating salary breakdown");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("profile")]
    public async Task<IActionResult> GetUserProfile(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            if (string.IsNullOrEmpty(userId))
            {
                // Return default sample profile for preview
                return Ok(new
                {
                    status = HttpStatusCode.OK,
                    data = new UserSalaryProfileDto
                    {
                        UserId = "guest",
                        CurrentRole = "Software Engineer",
                        TargetRole = "Senior Full Stack Developer",
                        TotalExperienceYears = 3.5m,
                        CurrentCtc = 1150000m,
                        CurrentInHand = 82000m,
                        ExpectedCtc = 1850000m,
                        PreferredLocation = "Bengaluru",
                        TechnicalSkills = "React, TypeScript, .NET Core, Microservices, PostgreSQL",
                        Industry = "Product & SaaS",
                        EmploymentType = "Full-Time"
                    }
                });
            }

            var profile = await _salaryService.GetUserSalaryProfileAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = profile });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching user salary profile");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("profile")]
    public async Task<IActionResult> SaveUserProfile([FromBody] UserSalaryProfileDto dto, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var saved = await _salaryService.SaveUserSalaryProfileAsync(userId, dto, ct);
            return Ok(new { status = HttpStatusCode.OK, data = saved });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error saving user salary profile");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

