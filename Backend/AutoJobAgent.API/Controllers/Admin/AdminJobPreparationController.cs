using System.Net;
using AutoJobAgent.Application.DTOs.JobPreparation;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize(Roles = "Admin")]
[Route("api/v1/admin/job-preparations")]
[ApiController]
public class AdminJobPreparationController : ControllerBase
{
    private readonly IJobPreparationService _prepService;

    public AdminJobPreparationController(IJobPreparationService prepService)
    {
        _prepService = prepService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllPackages()
    {
        try
        {
            var packages = await _prepService.GetAllPackagesAdminAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Preparation packages retrieved successfully",
                data = packages
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin GetAllPackages Error");
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetPackageDetails(Guid id)
    {
        try
        {
            var package = await _prepService.GetPackageAdminDetailsAsync(id);
            if (package == null)
                return NotFound(new { message = "Package not found" });

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Package details retrieved successfully",
                data = package
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin GetPackageDetails Error for {Id}", id);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    [HttpPost]
    public async Task<IActionResult> CreatePackage([FromBody] CreatePreparationPackageRequest request)
    {
        try
        {
            var package = await _prepService.CreatePackageAdminAsync(request);
            return Ok(new
            {
                status = HttpStatusCode.Created,
                message = "Preparation package created successfully",
                data = package
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin CreatePackage Error");
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePackage(Guid id, [FromBody] UpdatePreparationPackageRequest request)
    {
        try
        {
            var package = await _prepService.UpdatePackageAdminAsync(id, request);
            if (package == null)
                return NotFound(new { message = "Package not found" });

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Preparation package updated successfully",
                data = package
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin UpdatePackage Error for {Id}", id);
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePackage(Guid id)
    {
        try
        {
            var deleted = await _prepService.DeletePackageAdminAsync(id);
            if (!deleted)
                return NotFound(new { message = "Package not found" });

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Preparation package deleted successfully"
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin DeletePackage Error for {Id}", id);
            return StatusCode(500, new { message = ex.Message });
        }
    }

    // --- Content Endpoints ---

    // Videos
    [HttpPost("{id}/videos")]
    public async Task<IActionResult> AddVideo(Guid id, [FromBody] CreatePreparationVideoRequest request)
    {
        try
        {
            var video = await _prepService.AddVideoAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Video tutorial added", data = video });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/videos/{videoId}")]
    public async Task<IActionResult> DeleteVideo(Guid id, Guid videoId)
    {
        var deleted = await _prepService.DeleteVideoAsync(id, videoId);
        return deleted ? Ok(new { message = "Video deleted" }) : NotFound();
    }

    // Notes
    [HttpPost("{id}/notes")]
    public async Task<IActionResult> AddNote(Guid id, [FromBody] CreatePreparationNoteRequest request)
    {
        try
        {
            var note = await _prepService.AddNoteAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Study note added", data = note });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/notes/{noteId}")]
    public async Task<IActionResult> DeleteNote(Guid id, Guid noteId)
    {
        var deleted = await _prepService.DeleteNoteAsync(id, noteId);
        return deleted ? Ok(new { message = "Note deleted" }) : NotFound();
    }

    // Questions
    [HttpPost("{id}/questions")]
    public async Task<IActionResult> AddQuestion(Guid id, [FromBody] CreatePreparationQuestionRequest request)
    {
        try
        {
            var q = await _prepService.AddQuestionAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Interview question added", data = q });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/questions/{questionId}")]
    public async Task<IActionResult> DeleteQuestion(Guid id, Guid questionId)
    {
        var deleted = await _prepService.DeleteQuestionAsync(id, questionId);
        return deleted ? Ok(new { message = "Question deleted" }) : NotFound();
    }

    // Topics
    [HttpPost("{id}/topics")]
    public async Task<IActionResult> AddTopic(Guid id, [FromBody] CreatePreparationTopicRequest request)
    {
        try
        {
            var t = await _prepService.AddTopicAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Topic added", data = t });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/topics/{topicId}")]
    public async Task<IActionResult> DeleteTopic(Guid id, Guid topicId)
    {
        var deleted = await _prepService.DeleteTopicAsync(id, topicId);
        return deleted ? Ok(new { message = "Topic deleted" }) : NotFound();
    }

    // Assignments
    [HttpPost("{id}/assignments")]
    public async Task<IActionResult> AddAssignment(Guid id, [FromBody] CreatePreparationAssignmentRequest request)
    {
        try
        {
            var a = await _prepService.AddAssignmentAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Assignment added", data = a });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/assignments/{assignmentId}")]
    public async Task<IActionResult> DeleteAssignment(Guid id, Guid assignmentId)
    {
        var deleted = await _prepService.DeleteAssignmentAsync(id, assignmentId);
        return deleted ? Ok(new { message = "Assignment deleted" }) : NotFound();
    }

    // Resources
    [HttpPost("{id}/resources")]
    public async Task<IActionResult> AddResource(Guid id, [FromBody] CreatePreparationResourceRequest request)
    {
        try
        {
            var r = await _prepService.AddResourceAsync(id, request);
            return Ok(new { status = HttpStatusCode.Created, message = "Resource added", data = r });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{id}/resources/{resourceId}")]
    public async Task<IActionResult> DeleteResource(Guid id, Guid resourceId)
    {
        var deleted = await _prepService.DeleteResourceAsync(id, resourceId);
        return deleted ? Ok(new { message = "Resource deleted" }) : NotFound();
    }
}

