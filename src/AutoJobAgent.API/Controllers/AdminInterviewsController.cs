using System.Net;
using AutoJobAgent.Application.DTOs.Interviews;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/admin/interviews")]
[ApiController]
public class AdminInterviewsController : ControllerBase
{
    private readonly IInterviewExperienceService _interviewService;

    public AdminInterviewsController(IInterviewExperienceService interviewService)
    {
        _interviewService = interviewService;
    }

    [HttpGet("experiences")]
    public async Task<IActionResult> GetExperiences([FromQuery] string? moderationStatus)
    {
        try
        {
            var list = await _interviewService.GetAdminExperiencesAsync(moderationStatus);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting experiences");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPatch("experiences/{id}/moderate")]
    public async Task<IActionResult> ModerateExperience(Guid id, [FromBody] ModerationActionRequest request)
    {
        try
        {
            var success = await _interviewService.ModerateExperienceAsync(id, request.Status);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error moderating experience {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    // Company Management
    [HttpPost("companies")]
    public async Task<IActionResult> CreateCompany([FromBody] UpsertCompanyRequest request)
    {
        try
        {
            var company = await _interviewService.CreateCompanyAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = company });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error creating company");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("companies/{id}")]
    public async Task<IActionResult> UpdateCompany(Guid id, [FromBody] UpsertCompanyRequest request)
    {
        try
        {
            var company = await _interviewService.UpdateCompanyAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = company });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating company {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("companies/{id}")]
    public async Task<IActionResult> DeleteCompany(Guid id)
    {
        try
        {
            var success = await _interviewService.DeleteCompanyAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error deleting company {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    // Question Sets Management
    [HttpPost("question-sets")]
    public async Task<IActionResult> CreateQuestionSet([FromBody] UpsertQuestionSetRequest request)
    {
        try
        {
            var set = await _interviewService.CreateQuestionSetAsync(request);
            return Ok(new { status = HttpStatusCode.OK, data = set });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error creating question set");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPut("question-sets/{id}")]
    public async Task<IActionResult> UpdateQuestionSet(Guid id, [FromBody] UpsertQuestionSetRequest request)
    {
        try
        {
            var set = await _interviewService.UpdateQuestionSetAsync(id, request);
            return Ok(new { status = HttpStatusCode.OK, data = set });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error updating question set {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("question-sets/{id}")]
    public async Task<IActionResult> DeleteQuestionSet(Guid id)
    {
        try
        {
            var success = await _interviewService.DeleteQuestionSetAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error deleting question set {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders()
    {
        try
        {
            var orders = await _interviewService.GetAdminOrdersAsync();
            return Ok(new { status = HttpStatusCode.OK, data = orders });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin error getting interview orders");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

