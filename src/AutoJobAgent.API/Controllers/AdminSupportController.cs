using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Support;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/admin/support")]
[ApiController]
public class AdminSupportController : ControllerBase
{
    private readonly ISupportTicketService _supportService;

    public AdminSupportController(ISupportTicketService supportService)
    {
        _supportService = supportService;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        try
        {
            var stats = await _supportService.GetAdminStatsAsync();
            return Ok(new { status = HttpStatusCode.OK, data = stats });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting support stats");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("tickets")]
    public async Task<IActionResult> GetTickets(
        [FromQuery] string? status,
        [FromQuery] string? category,
        [FromQuery] string? priority,
        [FromQuery] string? search)
    {
        try
        {
            var tickets = await _supportService.GetAdminTicketsAsync(status, category, priority, search);
            return Ok(new { status = HttpStatusCode.OK, data = tickets });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting support tickets");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("tickets/{id}")]
    public async Task<IActionResult> GetTicket(Guid id)
    {
        try
        {
            var ticket = await _supportService.GetAdminTicketByIdAsync(id);
            if (ticket == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Support ticket not found." });
            }

            return Ok(new { status = HttpStatusCode.OK, data = ticket });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting support ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("tickets/{id}/reply")]
    public async Task<IActionResult> SendReply(Guid id, [FromBody] SendTicketMessageRequest request)
    {
        try
        {
            var staffId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "admin";
            var staffEmail = User.FindFirst(ClaimTypes.Email)?.Value ?? "admin@autojobagent.com";
            var staffName = User.FindFirst(ClaimTypes.Name)?.Value ?? "Support Specialist";

            var message = await _supportService.SendAdminReplyAsync(staffId, staffName, staffEmail, id, request);
            return Ok(new { status = HttpStatusCode.OK, data = message, message = "Reply sent to candidate successfully." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error replying to ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("tickets/{id}/notes")]
    public async Task<IActionResult> AddInternalNote(Guid id, [FromBody] AddInternalNoteRequest request)
    {
        try
        {
            var staffId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "admin";
            var staffName = User.FindFirst(ClaimTypes.Name)?.Value ?? "Admin Staff";

            var note = await _supportService.AddInternalNoteAsync(staffId, staffName, id, request);
            return Ok(new { status = HttpStatusCode.OK, data = note, message = "Internal staff note saved." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error adding note to ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPatch("tickets/{id}/status")]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateTicketStatusRequest request)
    {
        try
        {
            var success = await _supportService.UpdateTicketStatusAsync(id, request.Status);
            return Ok(new { status = HttpStatusCode.OK, success, message = $"Status changed to {request.Status}." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating ticket status {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPatch("tickets/{id}/priority")]
    public async Task<IActionResult> UpdatePriority(Guid id, [FromBody] UpdateTicketPriorityRequest request)
    {
        try
        {
            var success = await _supportService.UpdateTicketPriorityAsync(id, request.Priority);
            return Ok(new { status = HttpStatusCode.OK, success, message = $"Priority changed to {request.Priority}." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating ticket priority {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPatch("tickets/{id}/assign")]
    public async Task<IActionResult> AssignTicket(Guid id, [FromBody] AssignTicketRequest request)
    {
        try
        {
            var success = await _supportService.AssignTicketAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, success, message = $"Ticket assigned to {request.StaffName}." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error assigning ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    // Dynamic Categories
    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory([FromBody] UpsertSupportCategoryRequest request)
    {
        try
        {
            var category = await _supportService.CreateCategoryAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = category });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error creating support category");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(Guid id, [FromBody] UpsertSupportCategoryRequest request)
    {
        try
        {
            var category = await _supportService.UpdateCategoryAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = category });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating support category {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(Guid id)
    {
        try
        {
            var success = await _supportService.DeleteCategoryAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error deleting support category {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

