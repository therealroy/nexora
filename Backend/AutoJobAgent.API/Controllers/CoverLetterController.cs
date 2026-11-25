using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.CoverLetter;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/coverletters")]
[ApiController]
public class CoverLetterController : ControllerBase
{
    private readonly ICoverLetterService _service;

    public CoverLetterController(ICoverLetterService service)
    {
        _service = service;
    }

    private string GetCurrentUserId()
    {
        return User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "cand_subrata";
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboardSummary(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var summary = await _service.GetDashboardSummaryAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = summary });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting cover letter dashboard");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetDocuments([FromQuery] string? search, [FromQuery] string? docType, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var docs = await _service.GetUserDocumentsAsync(userId, search, docType, ct);
            return Ok(new { status = HttpStatusCode.OK, data = docs });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error listing cover letter documents");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("job-options")]
    public async Task<IActionResult> GetRecentJobListings(CancellationToken ct)
    {
        try
        {
            var list = await _service.GetRecentJobListingsAsync(15, ct);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting recent job options for cover letters");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("resume-options")]
    public async Task<IActionResult> GetResumeOptions(CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var list = await _service.GetUserResumeOptionsAsync(userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting resume options for cover letters");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetDocumentById(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var doc = await _service.GetDocumentByIdAsync(id, userId, ct);
            if (doc == null) return NotFound(new { status = HttpStatusCode.NotFound, message = "Document not found" });

            return Ok(new { status = HttpStatusCode.OK, data = doc });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error fetching document {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("generate")]
    public async Task<IActionResult> GenerateCoverLetter([FromBody] GenerateCoverLetterRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var doc = await _service.GenerateCoverLetterAsync(userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = doc });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error generating AI cover letter");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("ai-edit")]
    public async Task<IActionResult> AiEditContent([FromBody] AiTextEditRequest request, CancellationToken ct)
    {
        try
        {
            var result = await _service.AiEditContentAsync(request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error performing AI text edit");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("generate-recruiter-message")]
    public async Task<IActionResult> GenerateRecruiterMessage([FromBody] GenerateRecruiterMessageRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _service.GenerateRecruiterMessageAsync(userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error generating recruiter message");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("generate-application-email")]
    public async Task<IActionResult> GenerateApplicationEmail([FromBody] GenerateApplicationEmailRequest request, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var result = await _service.GenerateApplicationEmailAsync(userId, request, ct);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error generating application email");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    public record UpdateDocumentRequest(string Title, string Content, string? SelectedTemplate);

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> UpdateDocument(Guid id, [FromBody] UpdateDocumentRequest req, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var doc = await _service.UpdateDocumentAsync(id, userId, req.Title, req.Content, req.SelectedTemplate, ct);
            return Ok(new { status = HttpStatusCode.OK, data = doc });
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "Document not found" });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error updating document {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteDocument(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var success = await _service.DeleteDocumentAsync(id, userId, ct);
            if (!success) return NotFound(new { status = HttpStatusCode.NotFound, message = "Document not found" });

            return Ok(new { status = HttpStatusCode.OK, data = true });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error deleting document {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/duplicate")]
    public async Task<IActionResult> DuplicateDocument(Guid id, CancellationToken ct)
    {
        try
        {
            var userId = GetCurrentUserId();
            var clone = await _service.DuplicateDocumentAsync(id, userId, ct);
            return Ok(new { status = HttpStatusCode.OK, data = clone });
        }
        catch (KeyNotFoundException)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = "Document not found" });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error duplicating document {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/download")]
    public async Task<IActionResult> IncrementDownload(Guid id, CancellationToken ct)
    {
        try
        {
            await _service.IncrementDownloadCountAsync(id, ct);
            return Ok(new { status = HttpStatusCode.OK, data = true });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error incrementing download count {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }
}

