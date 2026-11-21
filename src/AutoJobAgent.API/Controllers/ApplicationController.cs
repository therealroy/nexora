using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.Application;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/applications")]
[ApiController]
public class ApplicationController : ControllerBase
{
    private readonly IApiService _apiService;

    public ApplicationController(IApiService apiService)
    {
        _apiService = apiService;
    }

    /// <summary>
    /// Create job application via Stored Procedure PROC_INSERT_APPLICATION or EF Core fallback
    /// </summary>
    [AllowAnonymous]
    [HttpPost]
    public async Task<IActionResult> CreateApplication([FromBody] CreateApplicationRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            int alreadyApplied = await _apiService.CheckAlreadyAppliedAsync(userId, request.JOB_ID.ToString());
            if (alreadyApplied > 0)
            {
                var existingApps = await _apiService.GetApplicationsAsync(userId, pageSize: 100);
                var existing = existingApps.FirstOrDefault(a => a.JOB_ID == request.JOB_ID);
                return Ok(new
                {
                    status = HttpStatusCode.OK,
                    message = "Application already registered in your tracker.",
                    data = existing ?? new ApplicationResponse { JOB_ID = request.JOB_ID, STATUS = 2, STATUS_NAME = "Applied" }
                });
            }

            var result = await _apiService.CreateApplicationAsync(userId, request);
            if (result == null)
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "Unable to process application. Please check profile and job details.",
                    data = ""
                });
            }

            return StatusCode(201, new
            {
                status = HttpStatusCode.Created,
                message = "Application created successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CreateApplication Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get applications for user via Stored Procedure PROC_FETCH_APPLICATIONS or EF Core fallback
    /// </summary>
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetApplications(
        [FromQuery] int? status,
        [FromQuery] string? source,
        [FromQuery] string? location,
        [FromQuery] string? company,
        [FromQuery] double? minMatchScore,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationsAsync(userId, status, source, location, company, minMatchScore, page, pageSize);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Applications fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplications Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get application by ID via Stored Procedure PROC_FETCH_APPLICATION_BY_ID
    /// </summary>
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetApplicationById(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationByIdAsync(userId, id.ToString());
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Application not found",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplicationById Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Update application status via Stored Procedure PROC_UPDATE_APPLICATION_STATUS
    /// </summary>
    [HttpPut("{id:guid}/status")]
    public async Task<IActionResult> UpdateApplicationStatus(Guid id, [FromBody] UpdateApplicationStatusRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            request.APPLICATION_ID = id;
            var result = await _apiService.UpdateApplicationStatusAsync(userId, request);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Application not found or update failed",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application status updated successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateApplicationStatus Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Add application note via Stored Procedure PROC_INSERT_APPLICATION_NOTE
    /// </summary>
    [HttpPost("{id:guid}/notes")]
    public async Task<IActionResult> AddApplicationNote(Guid id, [FromBody] AddApplicationNoteRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            request.APPLICATION_ID = id;
            var result = await _apiService.AddApplicationNoteAsync(userId, request);
            if (result == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Application not found or note addition failed",
                    data = ""
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Note added successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "AddApplicationNote Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get status audit history / timeline events
    /// </summary>
    [HttpGet("{id:guid}/history")]
    [HttpGet("{id:guid}/timeline")]
    public async Task<IActionResult> GetApplicationHistory(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationHistoryAsync(userId, id.ToString());

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application history fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplicationHistory Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get submitted form data and custom Q&A fields
    /// </summary>
    [HttpGet("{id:guid}/submitted-data")]
    public async Task<IActionResult> GetSubmittedData(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationSubmittedFieldsAsync(userId, id.ToString());

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Submitted form data fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetSubmittedData Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get matched confirmation email for application
    /// </summary>
    [HttpGet("{id:guid}/confirmation-email")]
    public async Task<IActionResult> GetConfirmationEmail(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationEmailConfirmationAsync(userId, id.ToString());

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Confirmation email fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetConfirmationEmail Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get form answers via Stored Procedure PROC_FETCH_APPLICATION_ANSWERS
    /// </summary>
    [HttpGet("{id:guid}/answers")]
    public async Task<IActionResult> GetApplicationAnswers(Guid id)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? User.FindFirst("sub")?.Value
                        ?? User.FindFirst("UserProfileId")?.Value
                        ?? User.Identity?.Name
                        ?? "roy417996@gmail.com";

            var result = await _apiService.GetApplicationAnswersAsync(userId, id.ToString());

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Application answers fetched successfully",
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetApplicationAnswers Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}
