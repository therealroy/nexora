using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Interviews;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/interviews")]
[ApiController]
public class InterviewsController : ControllerBase
{
    private readonly IInterviewExperienceService _interviewService;

    public InterviewsController(IInterviewExperienceService interviewService)
    {
        _interviewService = interviewService;
    }

    [HttpGet("companies")]
    public async Task<IActionResult> GetCompanies()
    {
        try
        {
            var companies = await _interviewService.GetCompaniesAsync();
            return Ok(new { status = HttpStatusCode.OK, data = companies });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting interview companies");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("experiences")]
    public async Task<IActionResult> GetExperiences(
        [FromQuery] Guid? companyId,
        [FromQuery] string? role,
        [FromQuery] string? difficulty,
        [FromQuery] string? search)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var list = await _interviewService.GetExperiencesAsync(companyId, role, difficulty, search, userId);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting interview experiences");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("experiences/{id}")]
    public async Task<IActionResult> GetExperience(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var exp = await _interviewService.GetExperienceByIdAsync(id, userId);
            if (exp == null) return NotFound(new { status = HttpStatusCode.NotFound, message = "Experience not found" });

            return Ok(new { status = HttpStatusCode.OK, data = exp });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting interview experience {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("question-sets")]
    public async Task<IActionResult> GetQuestionSets(
        [FromQuery] Guid? companyId,
        [FromQuery] string? category,
        [FromQuery] string? search)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var sets = await _interviewService.GetQuestionSetsAsync(companyId, category, search, userId);
            return Ok(new { status = HttpStatusCode.OK, data = sets });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting question sets");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("question-sets/{id}")]
    public async Task<IActionResult> GetQuestionSet(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var set = await _interviewService.GetQuestionSetByIdAsync(id, userId);
            if (set == null) return NotFound(new { status = HttpStatusCode.NotFound, message = "Question set not found" });

            return Ok(new { status = HttpStatusCode.OK, data = set });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting question set {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("submit")]
    public async Task<IActionResult> SubmitExperience([FromBody] SubmitInterviewExperienceRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var result = await _interviewService.SubmitExperienceAsync(userId, request);
            return Ok(new { status = HttpStatusCode.OK, data = result, message = "Experience submitted successfully for review!" });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error submitting interview experience");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("create-order")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateInterviewOrderRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var result = await _interviewService.CreateInterviewOrderAsync(userId, request);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error creating interview order");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("verify-payment")]
    public async Task<IActionResult> VerifyPayment([FromBody] VerifyInterviewPaymentRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var success = await _interviewService.VerifyInterviewPaymentAsync(userId, request);
            return Ok(new { status = HttpStatusCode.OK, success, message = success ? "Access granted successfully!" : "Verification failed." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error verifying interview payment");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("my-purchases")]
    public async Task<IActionResult> GetMyPurchases()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var list = await _interviewService.GetUserPurchasedExperiencesAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting my interview purchases");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

