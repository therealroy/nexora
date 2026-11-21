using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Support;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/support")]
[ApiController]
public class SupportController : ControllerBase
{
    private readonly ISupportTicketService _supportService;

    public SupportController(ISupportTicketService supportService)
    {
        _supportService = supportService;
    }

    [AllowAnonymous]
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        try
        {
            var categories = await _supportService.GetCategoriesAsync();
            return Ok(new { status = HttpStatusCode.OK, data = categories });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting support categories");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("tickets")]
    public async Task<IActionResult> GetMyTickets()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var tickets = await _supportService.GetUserTicketsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = tickets });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting user support tickets");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("tickets/{id}")]
    public async Task<IActionResult> GetTicket(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var ticket = await _supportService.GetUserTicketByIdAsync(userId, id);
            if (ticket == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Support ticket not found or access denied." });
            }

            return Ok(new { status = HttpStatusCode.OK, data = ticket });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting support ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("tickets")]
    public async Task<IActionResult> CreateTicket([FromBody] CreateSupportTicketRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userEmail = User.FindFirst(ClaimTypes.Email)?.Value ?? "user@example.com";
            var userName = User.FindFirst(ClaimTypes.Name)?.Value ?? userEmail.Split('@')[0];

            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var ticket = await _supportService.CreateTicketAsync(userId, userEmail, userName, request);
            return Ok(new { status = HttpStatusCode.OK, data = ticket, message = "Support ticket submitted successfully." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error creating support ticket");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("tickets/{id}/messages")]
    public async Task<IActionResult> SendMessage(Guid id, [FromBody] SendTicketMessageRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var userEmail = User.FindFirst(ClaimTypes.Email)?.Value ?? "user@example.com";
            var userName = User.FindFirst(ClaimTypes.Name)?.Value ?? userEmail.Split('@')[0];

            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var message = await _supportService.SendUserMessageAsync(userId, userName, userEmail, id, request);
            return Ok(new { status = HttpStatusCode.OK, data = message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error sending support ticket message");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("tickets/{id}/reopen")]
    public async Task<IActionResult> ReopenTicket(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var success = await _supportService.ReopenUserTicketAsync(userId, id);
            return Ok(new { status = HttpStatusCode.OK, success, message = success ? "Ticket reopened." : "Failed to reopen ticket." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error reopening support ticket {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}
