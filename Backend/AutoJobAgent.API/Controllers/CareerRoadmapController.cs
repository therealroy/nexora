using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.CareerRoadmap;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/career-roadmap")]
[ApiController]
public class CareerRoadmapController : ControllerBase
{
    private readonly ICareerRoadmapService _service;

    public CareerRoadmapController(ICareerRoadmapService service)
    {
        _service = service;
    }

    private string GetCurrentUserId()
    {
        return User.FindFirst(ClaimTypes.NameIdentifier)?.Value
            ?? User.FindFirst(ClaimTypes.Email)?.Value
            ?? User.FindFirst("sub")?.Value
            ?? "cand_subrata";
    }

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var summary = await _service.GetUserRoadmapSummaryAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = summary });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching career roadmap summary");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("active")]
    public async Task<IActionResult> GetActiveRoadmap(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var roadmap = await _service.GetActiveRoadmapAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = roadmap });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching active career roadmap");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("all")]
    public async Task<IActionResult> GetAllRoadmaps(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var roadmaps = await _service.GetUserRoadmapsAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = roadmaps });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching all career roadmaps");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var roadmap = await _service.GetRoadmapByIdAsync(id, userId, ct);
            if (roadmap == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Career roadmap not found" });
            }
            return Ok(new { status = HttpStatusCode.OK, data = roadmap });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching roadmap {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("generate")]
    public async Task<IActionResult> GenerateRoadmap([FromBody] CareerAssessmentRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var roadmap = await _service.GenerateRoadmapAsync(userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = roadmap });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error generating career roadmap");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/tasks/toggle")]
    public async Task<IActionResult> ToggleTask(Guid id, [FromBody] ToggleRoadmapTaskRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var updated = await _service.ToggleTaskAsync(id, userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = updated });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error toggling roadmap task");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/activate")]
    public async Task<IActionResult> SetActive(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var success = await _service.SetActiveRoadmapAsync(id, userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error activating roadmap {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteRoadmap(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var success = await _service.DeleteRoadmapAsync(id, userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error deleting roadmap {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("target-roles")]
    [AllowAnonymous]
    public async Task<IActionResult> GetSuggestedTargetRoles(CancellationToken ct)
    {
        try
        {
            var roles = await _service.GetSuggestedTargetRolesAsync(ct);
            return Ok(new { status = HttpStatusCode.OK, data = roles });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching suggested roles");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("{id:guid}/matching-jobs")]
    public async Task<IActionResult> GetMatchingJobs(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var jobs = await _service.GetMatchingJobsForRoadmapAsync(id, userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = jobs });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching matching jobs for roadmap");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

