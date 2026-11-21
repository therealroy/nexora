using AutoJobAgent.Application.DTOs.Email;

namespace AutoJobAgent.Application.Interfaces;

public interface IEmailService
{
    /// <summary>
    /// Sends a general email with optional HTML formatting.
    /// </summary>
    Task<EmailSendResultDto> SendEmailAsync(string toEmail, string subject, string body, bool isHtml = true, CancellationToken ct = default);

    /// <summary>
    /// Sends an email using the request DTO.
    /// </summary>
    Task<EmailSendResultDto> SendEmailAsync(SendEmailRequestDto request, CancellationToken ct = default);

    /// <summary>
    /// Sends a security OTP verification email with modern HTML formatting.
    /// </summary>
    Task<EmailSendResultDto> SendOtpEmailAsync(string toEmail, string otp, string purpose = "Verification", string? recipientName = null, CancellationToken ct = default);

    /// <summary>
    /// Sends a password reset email with secure action link.
    /// </summary>
    Task<EmailSendResultDto> SendPasswordResetEmailAsync(string toEmail, string resetLink, string? recipientName = null, CancellationToken ct = default);

    /// <summary>
    /// Sends an onboarding welcome email highlighting Nexora AI platform capabilities.
    /// </summary>
    Task<EmailSendResultDto> SendWelcomeEmailAsync(string toEmail, string? recipientName = null, CancellationToken ct = default);

    /// <summary>
    /// Sends a login security alert email with device, IP and timestamp telemetry.
    /// </summary>
    Task<EmailSendResultDto> SendLoginNotificationEmailAsync(string toEmail, string? recipientName = null, string? ipAddress = null, string? deviceOrLocation = null, CancellationToken ct = default);

    /// <summary>
    /// Sends a branded, premium notification email when a user successfully signs in via Google OAuth 2.0.
    /// </summary>
    Task<EmailSendResultDto> SendGoogleLoginSuccessEmailAsync(string toEmail, string? recipientName = null, string? ipAddress = null, string? deviceOrLocation = null, CancellationToken ct = default);

    /// <summary>
    /// Sends an email address confirmation link for newly registered accounts.
    /// </summary>
    Task<EmailSendResultDto> SendRegistrationConfirmationEmailAsync(string toEmail, string confirmationLink, string? recipientName = null, CancellationToken ct = default);

    /// <summary>
    /// Returns the current configuration status without exposing sensitive credentials.
    /// </summary>
    EmailStatusDto GetConfigurationStatus();
}
