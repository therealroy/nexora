using System.Net;
using AutoJobAgent.Application.DTOs.Projects;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/admin/projects")]
[ApiController]
public class AdminProjectsController : ControllerBase
{
    private readonly IProjectMarketplaceService _projectService;

    public AdminProjectsController(IProjectMarketplaceService projectService)
    {
        _projectService = projectService;
    }

    #region Project Approval & Status Management

    [HttpGet("all")]
    public async Task<IActionResult> GetAllProjects([FromQuery] string? status, [FromQuery] string? search)
    {
        try
        {
            var projects = await _projectService.GetAdminProjectsAsync(status, search);
            return Ok(new { status = HttpStatusCode.OK, data = projects });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting all projects");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id}/status")]
    public async Task<IActionResult> UpdateProjectStatus(Guid id, [FromBody] UpdateProjectStatusRequest request)
    {
        try
        {
            var project = await _projectService.UpdateProjectStatusAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = project, message = $"Project status updated to {request.Status}." });
        }
        catch (KeyNotFoundException knf)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = knf.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating status for project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region Marketplace Settings

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        try
        {
            var settings = await _projectService.GetMarketplaceSettingsAsync();
            return Ok(new { status = HttpStatusCode.OK, data = settings });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting marketplace settings");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] MarketplaceSettingsDto request)
    {
        try
        {
            var settings = await _projectService.UpdateMarketplaceSettingsAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = settings, message = "Marketplace settings updated successfully." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating marketplace settings");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region Seller Payouts

    [HttpGet("payouts")]
    public async Task<IActionResult> GetPayouts()
    {
        try
        {
            var payouts = await _projectService.GetAdminPayoutsAsync();
            return Ok(new { status = HttpStatusCode.OK, data = payouts });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting payouts");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("payouts/{id}/process")]
    public async Task<IActionResult> ProcessPayout(Guid id, [FromBody] AdminProcessPayoutRequest request)
    {
        try
        {
            var payout = await _projectService.ProcessAdminPayoutAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = payout, message = $"Payout marked as {request.Status}." });
        }
        catch (KeyNotFoundException knf)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = knf.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error processing payout {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region Category CRUD

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] UpsertProjectCategoryRequest request)
    {
        try
        {
            var category = await _projectService.CreateCategoryAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = category });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error creating category");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpsertProjectCategoryRequest request)
    {
        try
        {
            var category = await _projectService.UpdateCategoryAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = category });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating category {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(Guid id)
    {
        try
        {
            var success = await _projectService.DeleteCategoryAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error deleting category {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region Project CRUD & Toggles

    [HttpPost]
    public async Task<IActionResult> CreateProject([FromBody] UpsertProjectProductRequest request)
    {
        try
        {
            var project = await _projectService.CreateProjectAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = project });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error creating project");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateProject(Guid id, [FromBody] UpsertProjectProductRequest request)
    {
        try
        {
            var project = await _projectService.UpdateProjectAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = project });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProject(Guid id)
    {
        try
        {
            var success = await _projectService.DeleteProjectAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error deleting project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPatch("{id}/toggle")]
    public async Task<IActionResult> ToggleProjectStatus(Guid id, [FromQuery] bool? isPublished, [FromQuery] bool? isFeatured)
    {
        try
        {
            var success = await _projectService.ToggleProjectStatusAsync(id, isPublished, isFeatured);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error toggling project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        try
        {
            var orders = await _projectService.GetAdminOrdersAsync();
            return Ok(new { status = HttpStatusCode.OK, data = orders });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting project orders");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion
}
