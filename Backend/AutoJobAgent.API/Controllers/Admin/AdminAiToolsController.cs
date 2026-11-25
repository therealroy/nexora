using System.Net;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.AiTools;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/ai-tools")]
[ApiController]
public class AdminAiToolsController : ControllerBase
{
    private readonly IAiToolService _aiToolService;

    public AdminAiToolsController(IAiToolService aiToolService)
    {
        _aiToolService = aiToolService;
    }

    /// <summary>
    /// Get all AI tools (both active and inactive)
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetAllTools()
    {
        var tools = await _aiToolService.GetAllToolsAsync(activeOnly: false);
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "All AI tools retrieved successfully",
            data = tools
        });
    }

    /// <summary>
    /// Get single AI tool by id
    /// </summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetToolById(string id)
    {
        var tool = await _aiToolService.GetToolByIdAsync(id);
        if (tool == null)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "AI tool not found" });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "AI tool retrieved successfully",
            data = tool
        });
    }

    /// <summary>
    /// Create a new AI tool
    /// </summary>
    [HttpPost]
    public async Task<IActionResult> CreateTool([FromBody] AiToolDto request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Path))
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Tool name and route/path are required." });
        }

        var created = await _aiToolService.CreateToolAsync(request);
        return StatusCode(201, new
        {
            status = HttpStatusCode.Created,
            message = "AI tool created successfully",
            data = created
        });
    }

    /// <summary>
    /// Update an existing AI tool
    /// </summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateTool(string id, [FromBody] AiToolDto request)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.Path))
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Tool name and route/path are required." });
        }

        var updated = await _aiToolService.UpdateToolAsync(id, request);
        if (updated == null)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "AI tool not found" });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "AI tool updated successfully",
            data = updated
        });
    }

    /// <summary>
    /// Delete an AI tool
    /// </summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTool(string id)
    {
        var success = await _aiToolService.DeleteToolAsync(id);
        if (!success)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "AI tool not found" });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "AI tool deleted successfully",
            data = true
        });
    }

    /// <summary>
    /// Toggle active/inactive status of an AI tool
    /// </summary>
    [HttpPut("{id}/toggle")]
    public async Task<IActionResult> ToggleToolStatus(string id)
    {
        var success = await _aiToolService.ToggleToolStatusAsync(id);
        if (!success)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "AI tool not found" });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "AI tool status toggled successfully",
            data = true
        });
    }

    /// <summary>
    /// Reset AI tools to factory defaults
    /// </summary>
    [HttpPost("reset-defaults")]
    public async Task<IActionResult> ResetDefaultTools()
    {
        var tools = await _aiToolService.ResetDefaultToolsAsync();
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "AI tools reset to defaults successfully",
            data = tools
        });
    }
}

