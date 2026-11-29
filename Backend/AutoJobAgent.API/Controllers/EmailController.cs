using System.Net;
using AutoJobAgent.Application.DTOs.Email;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/email")]
[ApiController]
public class EmailController : ControllerBase
{
    private readonly IEmailService _emailService;

    public EmailController(IEmailService emailService)
    {
        _emailService = emailService;
    }

    /// <summary>
    /// Checks the current SMTP service configuration status without exposing credentials.
    /// </summary>
    [HttpGet("status")]
    [AllowAnonymous]
    public IActionResult GetStatus()
    {
        try
        {
            var status = _emailService.GetConfigurationStatus();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = status.IsConfigured 
                    ? "Gmail SMTP service is configured and ready." 
                    : "Gmail SMTP service is missing configuration parameters.",
                data = status
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to retrieve email configuration status");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "An error occurred retrieving email configuration status."
            });
        }
    }

    /// <summary>
    /// Sends a general test email via Gmail SMTP.
    /// </summary>
    [HttpPost("send-test")]
    [AllowAnonymous]
    public async Task<IActionResult> SendTestEmail([FromBody] SendEmailRequestDto request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = "Recipient email address ('toEmail') is required."
            });
        }

        var subject = string.IsNullOrWhiteSpace(request.Subject) 
            ? "Nexora AI - Gmail SMTP Integration Test" 
            : request.Subject;

        var message = string.IsNullOrWhiteSpace(request.Message)
            ? "<p>This is a test email sent from <strong>Nexora AI</strong> using authenticated Gmail SMTP with STARTTLS.</p>"
            : request.Message;

        var result = await _emailService.SendEmailAsync(request.ToEmail, subject, message, request.IsHtml, ct);

        if (!result.Success)
        {
            var isClientError = result.Message.Contains("invalid", StringComparison.OrdinalIgnoreCase);
            return StatusCode(isClientError ? (int)HttpStatusCode.BadRequest : (int)HttpStatusCode.InternalServerError, new
            {
                status = isClientError ? HttpStatusCode.BadRequest : HttpStatusCode.InternalServerError,
                message = result.Message,
                error = result.ErrorDetails,
                recipient = result.Recipient
            });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = result.Message,
            data = new
            {
                recipient = result.Recipient,
                sentAt = result.SentAt
            }
        });
    }

    /// <summary>
    /// Sends a simulated OTP verification email for testing.
    /// </summary>
    [HttpPost("send-otp-test")]
    [AllowAnonymous]
    public async Task<IActionResult> SendOtpTestEmail([FromBody] SendOtpEmailRequestDto request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = "Recipient email address ('toEmail') is required."
            });
        }

        var otp = string.IsNullOrWhiteSpace(request.Otp)
            ? Random.Shared.Next(100000, 999999).ToString()
            : request.Otp;

        var purpose = string.IsNullOrWhiteSpace(request.Purpose) ? "Authentication" : request.Purpose;

        var result = await _emailService.SendOtpEmailAsync(request.ToEmail, otp, purpose, request.RecipientName, ct);

        if (!result.Success)
        {
            var isClientError = result.Message.Contains("invalid", StringComparison.OrdinalIgnoreCase);
            return StatusCode(isClientError ? (int)HttpStatusCode.BadRequest : (int)HttpStatusCode.InternalServerError, new
            {
                status = isClientError ? HttpStatusCode.BadRequest : HttpStatusCode.InternalServerError,
                message = result.Message,
                error = result.ErrorDetails
            });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = $"OTP verification email dispatched to {result.Recipient}",
            data = new
            {
                recipient = result.Recipient,
                purpose,
                sentAt = result.SentAt
            }
        });
    }

    /// <summary>
    /// Sends a simulated welcome onboarding email for testing.
    /// </summary>
    [HttpPost("send-welcome-test")]
    [AllowAnonymous]
    public async Task<IActionResult> SendWelcomeTestEmail([FromBody] SendWelcomeEmailRequestDto request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = "Recipient email address ('toEmail') is required."
            });
        }

        var result = await _emailService.SendWelcomeEmailAsync(request.ToEmail, request.RecipientName, ct);

        if (!result.Success)
        {
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = result.Message,
                error = result.ErrorDetails
            });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = $"Welcome email dispatched to {result.Recipient}",
            data = new
            {
                recipient = result.Recipient,
                sentAt = result.SentAt
            }
        });
    }

    /// <summary>
    /// Sends a simulated password reset email for testing.
    /// </summary>
    [HttpPost("send-password-reset-test")]
    [AllowAnonymous]
    public async Task<IActionResult> SendPasswordResetTestEmail([FromBody] SendPasswordResetRequestDto request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = "Recipient email address ('toEmail') is required."
            });
        }

        var resetLink = string.IsNullOrWhiteSpace(request.ResetLink)
            ? $"https://nexora.winpritam.dev/reset-password?token={Guid.NewGuid()}&email={Uri.EscapeDataString(request.ToEmail)}"
            : request.ResetLink;

        var result = await _emailService.SendPasswordResetEmailAsync(request.ToEmail, resetLink, request.RecipientName, ct);

        if (!result.Success)
        {
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = result.Message,
                error = result.ErrorDetails
            });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = $"Password reset email dispatched to {result.Recipient}",
            data = new
            {
                recipient = result.Recipient,
                sentAt = result.SentAt
            }
        });
    }

    /// <summary>
    /// Sends a simulated Google login notification email to verify template design.
    /// </summary>
    [HttpPost("send-google-login-test")]
    [AllowAnonymous]
    public async Task<IActionResult> SendGoogleLoginTestEmail([FromBody] SendLoginNotificationRequestDto request, CancellationToken ct)
    {
        if (request == null || string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new
            {
                status = HttpStatusCode.BadRequest,
                message = "Recipient email address ('toEmail') is required."
            });
        }

        var result = await _emailService.SendGoogleLoginSuccessEmailAsync(
            request.ToEmail,
            request.RecipientName ?? "Subrata Roy",
            request.IpAddress ?? "127.0.0.1 (Local Session)",
            request.DeviceOrLocation ?? "Google Chrome on Windows",
            ct);

        if (!result.Success)
        {
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = result.Message,
                error = result.ErrorDetails
            });
        }

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = $"Google login confirmation email dispatched to {result.Recipient}",
            data = new
            {
                recipient = result.Recipient,
                sentAt = result.SentAt
            }
        });
    }
}
