using System.Net;
using System.Security.Claims;
using AutoJobAgent.Application.DTOs.JobPreparation;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Authorize]
[Route("api/v1/job-preparations")]
[ApiController]
public class JobPreparationController : ControllerBase
{
    private readonly IJobPreparationService _prepService;

    public JobPreparationController(IJobPreparationService prepService)
    {
        _prepService = prepService;
    }

    /// <summary>
    /// Get Preparation Package for a specific Job ID (with lock/unlock state based on user token)
    /// </summary>
    [AllowAnonymous]
    [HttpGet("job/{jobId}")]
    public async Task<IActionResult> GetPackageForJob(Guid jobId)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var package = await _prepService.GetPackageForJobAsync(userId, jobId);

            if (package == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "No preparation package found for this job role."
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Preparation package loaded successfully",
                data = package
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetPackageForJob Error for JobId {JobId}", jobId);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Get Preparation Package by Package ID
    /// </summary>
    [AllowAnonymous]
    [HttpGet("package/{packageId}")]
    public async Task<IActionResult> GetPackageById(Guid packageId)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var package = await _prepService.GetPackageByIdAsync(userId, packageId);

            if (package == null)
            {
                return NotFound(new
                {
                    status = HttpStatusCode.NotFound,
                    message = "Preparation package not found."
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Preparation package loaded successfully",
                data = package
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetPackageById Error for PackageId {PackageId}", packageId);
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Create Payment Order for Preparation Package (Cashfree PG)
    /// </summary>
    [HttpPost("{packageId}/order")]
    public async Task<IActionResult> CreatePaymentOrder(Guid packageId, [FromBody] CreatePaymentOrderRequest? request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized(new { status = HttpStatusCode.Unauthorized, message = "Please log in to purchase preparation access." });
            }

            var req = request ?? new CreatePaymentOrderRequest { PackageId = packageId };
            req.PackageId = packageId;

            var order = await _prepService.CreatePaymentOrderAsync(userId, req);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Payment order initiated successfully",
                data = order
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CreatePaymentOrder Error for PackageId {PackageId}", packageId);
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = ex.Message
            });
        }
    }

    /// <summary>
    /// Verify Payment and grant lifetime access
    /// </summary>
    [HttpPost("verify-payment")]
    public async Task<IActionResult> VerifyPayment([FromBody] VerifyPaymentRequest request)
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized(new { status = HttpStatusCode.Unauthorized, message = "User authentication required." });
            }

            var result = await _prepService.VerifyPaymentAsync(userId, request);

            if (!result.Success)
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = result.Message
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = result.Message,
                data = result
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "VerifyPayment Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Payment verification error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Cashfree Webhook Callback Endpoint
    /// </summary>
    [AllowAnonymous]
    [HttpPost("webhook")]
    public async Task<IActionResult> CashfreeWebhook()
    {
        try
        {
            using var reader = new StreamReader(Request.Body);
            var payload = await reader.ReadToEndAsync();
            var signature = Request.Headers["x-webhook-signature"].ToString();

            var success = await _prepService.ProcessCashfreeWebhookAsync(payload, signature);

            return success ? Ok(new { status = "OK" }) : BadRequest(new { status = "Failed" });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "CashfreeWebhook Error");
            return StatusCode(500, new { error = ex.Message });
        }
    }

    /// <summary>
    /// List all packages unlocked/purchased by current user
    /// </summary>
    [HttpGet("my-purchases")]
    public async Task<IActionResult> GetMyPurchases()
    {
        try
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId))
            {
                return Unauthorized(new { status = HttpStatusCode.Unauthorized, message = "User authentication required." });
            }

            var list = await _prepService.GetUserPurchasedPackagesAsync(userId);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Purchases fetched successfully",
                data = list
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetMyPurchases Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }
}

