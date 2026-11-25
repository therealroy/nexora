using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Projects;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/projects")]
[ApiController]
public class ProjectsController : ControllerBase
{
    private readonly IProjectMarketplaceService _projectService;
    private readonly IWebHostEnvironment _env;

    public ProjectsController(IProjectMarketplaceService projectService, IWebHostEnvironment env)
    {
        _projectService = projectService;
        _env = env;
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        try
        {
            var categories = await _projectService.GetCategoriesAsync();
            return Ok(new { status = HttpStatusCode.OK, data = categories });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting project categories");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetProjects([FromQuery] Guid? categoryId, [FromQuery] string? search, [FromQuery] bool? isFree)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var projects = await _projectService.GetProjectsAsync(categoryId, search, isFree, userId);
            return Ok(new { status = HttpStatusCode.OK, data = projects });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting projects list");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpGet("{identifier}")]
    public async Task<IActionResult> GetProject(string identifier)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var project = await _projectService.GetProjectBySlugOrIdAsync(identifier, userId);
            if (project == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Project not found" });
            }

            // Increment views in background
            _ = _projectService.IncrementProjectViewAsync(project.Id);

            return Ok(new { status = HttpStatusCode.OK, data = project });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting project details: {Identifier}", identifier);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [HttpPost("{id}/view")]
    public async Task<IActionResult> IncrementView(Guid id)
    {
        try
        {
            await _projectService.IncrementProjectViewAsync(id);
            return Ok(new { status = HttpStatusCode.OK, success = true });
        }
        catch
        {
            return Ok(new { status = HttpStatusCode.OK, success = false });
        }
    }

    [Authorize]
    [HttpGet("my-purchases")]
    public async Task<IActionResult> GetMyPurchasedProjects()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var list = await _projectService.GetUserPurchasedProjectsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting my purchased projects");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("create-order")]
    public async Task<IActionResult> CreateOrder([FromBody] CreateProjectOrderRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var result = await _projectService.CreateProjectOrderAsync(userId, request.ProjectId);
            return Ok(new { status = HttpStatusCode.OK, data = result });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error creating project order");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("verify-payment")]
    public async Task<IActionResult> VerifyPayment([FromBody] VerifyProjectPaymentRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var success = await _projectService.VerifyProjectPaymentAsync(userId, request);
            return Ok(new { status = HttpStatusCode.OK, success, message = success ? "Project unlocked!" : "Payment verification failed." });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error verifying project payment");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #region Reviews

    [HttpGet("{id}/reviews")]
    public async Task<IActionResult> GetProjectReviews(Guid id)
    {
        try
        {
            var reviews = await _projectService.GetProjectReviewsAsync(id);
            return Ok(new { status = HttpStatusCode.OK, data = reviews });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting reviews for project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("{id}/reviews")]
    public async Task<IActionResult> AddReview(Guid id, [FromBody] CreateProjectReviewRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var buyerName = User.FindFirst("name")?.Value ?? User.FindFirst(ClaimTypes.Name)?.Value ?? "Verified Buyer";
            var review = await _projectService.AddProjectReviewAsync(userId, buyerName, id, request);
            return Ok(new { status = HttpStatusCode.OK, data = review });
        }
        catch (UnauthorizedAccessException uex)
        {
            return StatusCode(403, new { status = HttpStatusCode.Forbidden, message = uex.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error adding review for project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region Seller Endpoints (Submit, Dashboard, Payouts)

    [Authorize]
    [HttpPost("submit")]
    public async Task<IActionResult> SubmitProject([FromBody] SubmitProjectRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var userName = User.FindFirst("name")?.Value ?? User.FindFirst(ClaimTypes.Name)?.Value ?? "Independent Developer";
            var userEmail = User.FindFirst(ClaimTypes.Email)?.Value;

            var project = await _projectService.SubmitProjectAsync(userId, userName, userEmail ?? string.Empty, request);
            return Ok(new { status = HttpStatusCode.OK, data = project, message = "Project submitted successfully for review!" });
        }
        catch (ArgumentException aex)
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = aex.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error submitting new project");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPut("{id}/resubmit")]
    public async Task<IActionResult> ResubmitProject(Guid id, [FromBody] SubmitProjectRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var project = await _projectService.ResubmitProjectAsync(userId, id, request);
            return Ok(new { status = HttpStatusCode.OK, data = project, message = "Project resubmitted for review successfully!" });
        }
        catch (KeyNotFoundException knf)
        {
            return NotFound(new { status = HttpStatusCode.NotFound, message = knf.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error resubmitting project {Id}", id);
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("seller/dashboard")]
    public async Task<IActionResult> GetSellerDashboard()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var stats = await _projectService.GetSellerDashboardAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = stats });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error loading seller dashboard");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("seller/projects")]
    public async Task<IActionResult> GetSellerProjects()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var list = await _projectService.GetSellerProjectsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error loading seller projects");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpPost("seller/payout-request")]
    public async Task<IActionResult> RequestPayout([FromBody] RequestPayoutRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var userName = User.FindFirst("name")?.Value ?? User.FindFirst(ClaimTypes.Name)?.Value ?? "Seller";
            var payout = await _projectService.RequestPayoutAsync(userId, userName, request);
            return Ok(new { status = HttpStatusCode.OK, data = payout, message = "Payout request submitted successfully!" });
        }
        catch (ArgumentException aex)
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = aex.Message });
        }
        catch (InvalidOperationException ioex)
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = ioex.Message });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error submitting payout request");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    [Authorize]
    [HttpGet("seller/payouts")]
    public async Task<IActionResult> GetSellerPayouts()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return Unauthorized();

            var list = await _projectService.GetSellerPayoutsAsync(userId);
            return Ok(new { status = HttpStatusCode.OK, data = list });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error getting seller payouts");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion

    #region File Upload

    [Authorize]
    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadFile(IFormFile file, [FromQuery] string type = "file")
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { status = HttpStatusCode.BadRequest, message = "No file uploaded." });
        }

        try
        {
            var uploadsFolder = Path.Combine(_env.ContentRootPath, "wwwroot", "uploads", "marketplace");
            if (!Directory.Exists(uploadsFolder)) Directory.CreateDirectory(uploadsFolder);

            var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
            var fileName = $"{Guid.NewGuid():N}_{Path.GetFileNameWithoutExtension(file.FileName)}{ext}";
            var filePath = Path.Combine(uploadsFolder, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var relativeUrl = $"/uploads/marketplace/{fileName}";
            return Ok(new
            {
                status = HttpStatusCode.OK,
                url = relativeUrl,
                fileName = file.FileName,
                fileSize = $"{Math.Round(file.Length / (1024m * 1024m), 2)} MB"
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error uploading marketplace project file");
            return StatusCode(500, new { status = HttpStatusCode.InternalServerError, message = ex.Message });
        }
    }

    #endregion
}
