using System.Net.Mail;
using System.Text.RegularExpressions;
using AutoJobAgent.Application.DTOs.Email;
using AutoJobAgent.Application.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;
using MimeKit.Text;

namespace AutoJobAgent.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly EmailSettings _settings;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IOptions<EmailSettings> options, ILogger<EmailService> logger)
    {
        _settings = options.Value ?? new EmailSettings();
        _logger = logger;
    }

    public EmailStatusDto GetConfigurationStatus()
    {
        var hasValidSettings = !string.IsNullOrWhiteSpace(_settings.SmtpServer)
            && _settings.SmtpPort > 0
            && !string.IsNullOrWhiteSpace(_settings.SenderEmail)
            && !string.IsNullOrWhiteSpace(_settings.Username)
            && !string.IsNullOrWhiteSpace(_settings.Password);

        return new EmailStatusDto
        {
            IsConfigured = hasValidSettings,
            SmtpServer = _settings.SmtpServer,
            SmtpPort = _settings.SmtpPort,
            SenderName = _settings.SenderName,
            SenderEmail = _settings.SenderEmail,
            Username = _settings.Username,
            HasPasswordConfigured = !string.IsNullOrWhiteSpace(_settings.Password)
        };
    }

    public async Task<EmailSendResultDto> SendEmailAsync(SendEmailRequestDto request, CancellationToken ct = default)
    {
        return await SendEmailAsync(request.ToEmail, request.Subject, request.Message, request.IsHtml, ct);
    }

    public async Task<EmailSendResultDto> SendEmailAsync(
        string toEmail, 
        string subject, 
        string body, 
        bool isHtml = true, 
        CancellationToken ct = default)
    {
        var sanitizedRecipient = (toEmail ?? string.Empty).Trim();

        // 1. Recipient Validation
        if (string.IsNullOrWhiteSpace(sanitizedRecipient) || !IsValidEmail(sanitizedRecipient))
        {
            _logger.LogWarning("Email sending failed: Invalid recipient address provided: '{Recipient}'", sanitizedRecipient);
            return new EmailSendResultDto
            {
                Success = false,
                Recipient = sanitizedRecipient,
                Message = "Recipient email address is invalid."
            };
        }

        // 2. Configuration Validation
        if (string.IsNullOrWhiteSpace(_settings.SmtpServer) || string.IsNullOrWhiteSpace(_settings.Password))
        {
            _logger.LogError("Email sending failed: Gmail SMTP is not properly configured in appsettings.json.");
            return new EmailSendResultDto
            {
                Success = false,
                Recipient = sanitizedRecipient,
                Message = "SMTP service is not configured. Please check EmailSettings in appsettings.json."
            };
        }

        try
        {
            // 3. Build MimeMessage
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(_settings.SenderName, _settings.SenderEmail));
            message.To.Add(new MailboxAddress(sanitizedRecipient, sanitizedRecipient));
            message.Subject = subject;

            var bodyPart = new TextPart(isHtml ? TextFormat.Html : TextFormat.Plain)
            {
                Text = body
            };
            message.Body = bodyPart;

            // 4. Send via MailKit SmtpClient
            using var client = new MailKit.Net.Smtp.SmtpClient();

            // Secure TLS connection
            await client.ConnectAsync(_settings.SmtpServer, _settings.SmtpPort, SecureSocketOptions.StartTls, ct);

            // Authenticate using configured App Password
            await client.AuthenticateAsync(_settings.Username, _settings.Password, ct);

            await client.SendAsync(message, ct);
            await client.DisconnectAsync(true, ct);

            _logger.LogInformation("Email successfully sent to {Recipient} with subject '{Subject}'", sanitizedRecipient, subject);

            return new EmailSendResultDto
            {
                Success = true,
                Recipient = sanitizedRecipient,
                Message = $"Email delivered successfully to {sanitizedRecipient}.",
                SentAt = DateTime.UtcNow
            };
        }
        catch (MailKit.Security.AuthenticationException authEx)
        {
            _logger.LogError(authEx, "SMTP Authentication failed for user {Username}. Verify the Gmail App Password.", _settings.Username);
            return new EmailSendResultDto
            {
                Success = false,
                Recipient = sanitizedRecipient,
                Message = "SMTP authentication failed. Verify Gmail 2-Factor Authentication and App Password.",
                ErrorDetails = authEx.Message
            };
        }
        catch (SmtpCommandException cmdEx)
        {
            _logger.LogError(cmdEx, "SMTP command error code {StatusCode}: {ErrorMsg}", cmdEx.StatusCode, cmdEx.Message);
            return new EmailSendResultDto
            {
                Success = false,
                Recipient = sanitizedRecipient,
                Message = $"SMTP server rejected the command (Code: {cmdEx.StatusCode}).",
                ErrorDetails = cmdEx.Message
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error sending email to {Recipient}", sanitizedRecipient);
            return new EmailSendResultDto
            {
                Success = false,
                Recipient = sanitizedRecipient,
                Message = "Failed to deliver email due to an internal server error.",
                ErrorDetails = ex.Message
            };
        }
    }

    public async Task<EmailSendResultDto> SendOtpEmailAsync(
        string toEmail, 
        string otp, 
        string purpose = "Verification", 
        string? recipientName = null, 
        CancellationToken ct = default)
    {
        var subject = $"[{purpose}] Your Nexora AI One-Time Passcode: {otp}";
        var htmlBody = GenerateOtpTemplate(otp, purpose, recipientName);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    public async Task<EmailSendResultDto> SendPasswordResetEmailAsync(
        string toEmail, 
        string resetLink, 
        string? recipientName = null, 
        CancellationToken ct = default)
    {
        var subject = "Nexora AI - Password Reset Request";
        var htmlBody = GeneratePasswordResetTemplate(resetLink, recipientName);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    public async Task<EmailSendResultDto> SendWelcomeEmailAsync(
        string toEmail, 
        string? recipientName = null, 
        CancellationToken ct = default)
    {
        var subject = "Welcome to Nexora AI - Your AI-Powered Career Ecosystem";
        var htmlBody = GenerateWelcomeTemplate(recipientName);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    public async Task<EmailSendResultDto> SendLoginNotificationEmailAsync(
        string toEmail, 
        string? recipientName = null, 
        string? ipAddress = null, 
        string? deviceOrLocation = null, 
        CancellationToken ct = default)
    {
        var subject = "Security Alert: New Sign-in Detected - Nexora AI";
        var htmlBody = GenerateLoginNotificationTemplate(recipientName, ipAddress, deviceOrLocation);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    public async Task<EmailSendResultDto> SendGoogleLoginSuccessEmailAsync(
        string toEmail, 
        string? recipientName = null, 
        string? ipAddress = null, 
        string? deviceOrLocation = null, 
        CancellationToken ct = default)
    {
        var greetingName = !string.IsNullOrWhiteSpace(recipientName) ? recipientName : "there";
        var subject = $"✨ Successful Google Sign-In to NEXORA AI - Welcome back, {greetingName}!";
        var htmlBody = GenerateGoogleLoginSuccessTemplate(toEmail, recipientName, ipAddress, deviceOrLocation);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    public async Task<EmailSendResultDto> SendRegistrationConfirmationEmailAsync(
        string toEmail, 
        string confirmationLink, 
        string? recipientName = null, 
        CancellationToken ct = default)
    {
        var subject = "Confirm Your Nexora AI Account";
        var htmlBody = GenerateRegistrationConfirmationTemplate(confirmationLink, recipientName);
        return await SendEmailAsync(toEmail, subject, htmlBody, isHtml: true, ct);
    }

    private static bool IsValidEmail(string email)
    {
        try
        {
            var addr = new System.Net.Mail.MailAddress(email);
            return addr.Address == email;
        }
        catch
        {
            return false;
        }
    }

    #region HTML Email Templates

    private static string WrapInLayout(string title, string contentHtml)
    {
        return $@"<!DOCTYPE html>
<html lang=""en"">
<head>
  <meta charset=""UTF-8"" />
  <meta name=""viewport"" content=""width=device-width, initial-scale=1.0"" />
  <title>{title}</title>
  <style>
    body {{
      margin: 0;
      padding: 0;
      background-color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      -webkit-font-smoothing: antialiased;
    }}
    .wrapper {{
      max-width: 580px;
      margin: 20px auto;
      background: #ffffff;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
      overflow: hidden;
      box-sizing: border-box;
    }}
    .header {{
      background: linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #7c3aed 100%);
      padding: 28px 20px 22px;
      color: #ffffff;
      text-align: center;
    }}
    .header h1 {{
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: -0.5px;
    }}
    .header p {{
      margin: 6px 0 0;
      font-size: 12px;
      color: #e0f2fe;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      font-weight: 600;
    }}
    .content {{
      padding: 28px 20px;
      line-height: 1.6;
      font-size: 14px;
      color: #334155;
      word-break: break-word;
      box-sizing: border-box;
    }}
    .footer {{
      padding: 20px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      font-size: 12px;
      color: #64748b;
    }}
    .btn {{
      display: inline-block;
      background: linear-gradient(135deg, #2563eb 0%, #0284c7 100%);
      color: #ffffff !important;
      text-decoration: none;
      padding: 13px 28px;
      border-radius: 10px;
      font-weight: 700;
      font-size: 14px;
      margin: 16px 0;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.25);
      box-sizing: border-box;
      max-width: 100%;
    }}
    .code-box {{
      background: #f1f5f9;
      border: 2px dashed #cbd5e1;
      border-radius: 12px;
      padding: 18px 20px;
      text-align: center;
      margin: 20px 0;
    }}
    .code {{
      font-family: 'SF Mono', Monaco, 'Courier New', monospace;
      font-size: 28px;
      font-weight: 900;
      letter-spacing: 6px;
      color: #1e293b;
    }}
    .badge {{
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      background: #dbeafe;
      color: #1e40af;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      margin-bottom: 12px;
    }}
    @media only screen and (max-width: 600px) {{
      .wrapper {{
        margin: 8px !important;
        border-radius: 12px !important;
      }}
      .header {{
        padding: 24px 16px 18px !important;
      }}
      .content {{
        padding: 20px 14px !important;
      }}
      .btn {{
        width: 100% !important;
        text-align: center !important;
        padding: 12px 14px !important;
      }}
    }}
  </style>
</head>
<body>
  <div class=""wrapper"">
    <div class=""header"">
      <span class=""badge"">NEXORA AI Security</span>
      <h1>NEXORA AI</h1>
      <p>Automated Career &amp; Job Platform</p>
    </div>
    <div class=""content"">
      {contentHtml}
    </div>
    <div class=""footer"">
      <p>&copy; {DateTime.UtcNow.Year} NEXORA AI. All rights reserved to NEXORA AI and team.</p>
      <p style=""margin: 6px 0 0;"">This automated security email was sent via NEXORA AI's verified SMTP engine.<br />Never share your credentials, OTP passcodes, or security links with anyone.</p>
    </div>
  </div>
</body>
</html>";
    }

    private static string GenerateOtpTemplate(string otp, string purpose, string? name)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Hello {name}," : "Hello,";
        var content = $@"
        <h2 style=""margin-top: 0; color: #0f172a; font-size: 20px;"">{purpose} Verification Code</h2>
        <p>{greeting}</p>
        <p>You requested a one-time passcode for <strong>{purpose}</strong> on your Nexora AI account. Please enter this code to complete verification:</p>
        
        <div class=""code-box"">
          <div class=""code"">{otp}</div>
          <div style=""font-size: 12px; color: #64748b; margin-top: 8px;"">Code expires in <strong>10 minutes</strong></div>
        </div>

        <p style=""font-size: 13px; color: #64748b;"">If you did not initiate this request, someone may be attempting to access your account. Please change your password immediately or contact our support team.</p>
        ";
        return WrapInLayout($"{purpose} Verification", content);
    }

    private static string GeneratePasswordResetTemplate(string resetLink, string? name)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Hello {name}," : "Hello,";
        var content = $@"
        <h2 style=""margin-top: 0; color: #0f172a; font-size: 20px;"">Reset Your Password</h2>
        <p>{greeting}</p>
        <p>We received a request to reset the password associated with your Nexora AI account. Click the button below to establish a new password:</p>
        
        <div style=""text-align: center;"">
          <a href=""{resetLink}"" class=""btn"" target=""_blank"">Reset Password Now</a>
        </div>

        <p style=""font-size: 13px; color: #64748b;"">This password reset link is valid for 1 hour. If the button above does not work, copy and paste this URL into your browser:</p>
        <p style=""font-size: 12px; word-break: break-all; color: #2563eb;"">{resetLink}</p>
        <p style=""font-size: 13px; color: #64748b;"">If you did not request a password reset, you can safely disregard this email. Your password will remain unchanged.</p>
        ";
        return WrapInLayout("Password Reset Request", content);
    }

    private static string GenerateWelcomeTemplate(string? name)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Welcome to Nexora AI, {name}!" : "Welcome to Nexora AI!";
        var content = $@"
        <h2 style=""margin-top: 0; color: #0f172a; font-size: 20px;"">{greeting}</h2>
        <p>Thank you for joining Nexora AI — your end-to-end intelligent career acceleration platform.</p>
        
        <div style=""background: #f8fafc; border-left: 4px solid #2563eb; padding: 16px; margin: 20px 0; border-radius: 0 8px 8px 0;"">
          <p style=""margin: 0 0 8px; font-weight: 700; color: #0f172a;"">Here is what you can do right now:</p>
          <ul style=""margin: 0; padding-left: 20px; font-size: 14px; color: #475569;"">
            <li><strong>AI Career Roadmap:</strong> Generate a personalized step-by-step learning journey and skills gap analysis.</li>
            <li><strong>AI Cover Letter Generator:</strong> Create ATS-tailored application letters in seconds with zero hallucinations.</li>
            <li><strong>Salary Insights:</strong> Benchmark market compensation and negotiate higher offers.</li>
            <li><strong>Automated Job Matching:</strong> Discover and auto-apply to relevant positions across top platforms.</li>
          </ul>
        </div>

        <div style=""text-align: center;"">
          <a href=""https://nexora.winpritam.dev/dashboard"" class=""btn"" target=""_blank"">Launch Nexora AI Dashboard</a>
        </div>
        ";
        return WrapInLayout("Welcome to Nexora AI", content);
    }

    private static string ParseUserAgent(string? userAgent)
    {
        if (string.IsNullOrWhiteSpace(userAgent)) return "Web Browser";

        var os = "Desktop";
        if (userAgent.Contains("Android", StringComparison.OrdinalIgnoreCase)) os = "Android Device";
        else if (userAgent.Contains("iPhone", StringComparison.OrdinalIgnoreCase)) os = "iPhone";
        else if (userAgent.Contains("iPad", StringComparison.OrdinalIgnoreCase)) os = "iPad";
        else if (userAgent.Contains("Windows", StringComparison.OrdinalIgnoreCase)) os = "Windows PC";
        else if (userAgent.Contains("Macintosh", StringComparison.OrdinalIgnoreCase) || userAgent.Contains("Mac OS", StringComparison.OrdinalIgnoreCase)) os = "macOS";
        else if (userAgent.Contains("Linux", StringComparison.OrdinalIgnoreCase)) os = "Linux";

        var browser = "Browser";
        if (userAgent.Contains("Edg/", StringComparison.OrdinalIgnoreCase)) browser = "Microsoft Edge";
        else if (userAgent.Contains("Chrome", StringComparison.OrdinalIgnoreCase)) browser = "Google Chrome";
        else if (userAgent.Contains("Firefox", StringComparison.OrdinalIgnoreCase)) browser = "Firefox";
        else if (userAgent.Contains("Safari", StringComparison.OrdinalIgnoreCase)) browser = "Safari";

        return $"{browser} on {os}";
    }

    private static string FormatIpAddress(string? ip)
    {
        if (string.IsNullOrWhiteSpace(ip)) return "127.0.0.1 (Local Session)";
        if (ip == "::1" || ip == "127.0.0.1" || ip.Contains("localhost", StringComparison.OrdinalIgnoreCase))
            return "127.0.0.1 (Localhost / Secure Dev)";
        return ip;
    }

    private static string GenerateLoginNotificationTemplate(string? name, string? ipAddress, string? deviceOrLocation)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Hello {name}," : "Hello,";
        var friendlyDevice = ParseUserAgent(deviceOrLocation);
        var cleanIp = FormatIpAddress(ipAddress);
        var timestamp = DateTime.UtcNow.ToString("dddd, MMM dd, yyyy • hh:mm:ss tt") + " UTC";

        var content = $@"
        <h2 style=""margin-top: 0; color: #0f172a; font-size: 20px;"">New Sign-in Alert</h2>
        <p>{greeting}</p>
        <p>A new login was detected on your NEXORA AI account:</p>
        
        <div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; margin: 18px 0; box-sizing: border-box; max-width: 100%;"">
          <div style=""padding: 6px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Sign-in Time</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 2px;"">{timestamp}</div>
          </div>
          <div style=""padding: 6px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Device &amp; Browser</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 2px; word-break: break-word;"">{friendlyDevice}</div>
          </div>
          <div style=""padding: 6px 0;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">IP Address</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 2px; word-break: break-all;"">{cleanIp}</div>
          </div>
        </div>

        <p style=""font-size: 13px; color: #64748b;"">If this was you, you can safely ignore this alert. If you suspect unauthorized access, please update your password immediately.</p>
        ";
        return WrapInLayout("Security Alert: New Sign-in", content);
    }

    private static string GenerateGoogleLoginSuccessTemplate(string toEmail, string? name, string? ipAddress, string? deviceOrLocation)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Welcome back, {name}!" : "Welcome back!";
        var friendlyDevice = ParseUserAgent(deviceOrLocation);
        var cleanIp = FormatIpAddress(ipAddress);
        var timestamp = DateTime.UtcNow.ToString("dddd, MMM dd, yyyy • hh:mm:ss tt") + " UTC";

        var content = $@"
        <div style=""text-align: center; margin-bottom: 20px;"">
          <div style=""display: inline-block; width: 52px; height: 52px; border-radius: 50%; background: #ecfdf5; border: 2px solid #a7f3d0; line-height: 48px; text-align: center; margin-bottom: 12px;"">
            <span style=""font-size: 26px; color: #059669;"">&#10003;</span>
          </div>
          <h2 style=""margin: 0; color: #0f172a; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;"">{greeting}</h2>
          <p style=""margin: 6px 0 0; color: #059669; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;"">Google Sign-in Confirmed</p>
        </div>

        <p style=""font-size: 14px; color: #334155; line-height: 1.6; margin-bottom: 20px; text-align: center;"">
          You have successfully signed in to your <strong>NEXORA AI</strong> workspace using your verified Google Single Sign-On account.
        </p>

        <!-- Session Telemetry Card -->
        <div style=""background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px; margin: 20px 0; box-sizing: border-box; max-width: 100%;"">
          <div style=""font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.2px; color: #64748b; margin-bottom: 12px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;"">
            Session Telemetry &amp; Security
          </div>

          <!-- Item 1: Google Account -->
          <div style=""padding: 8px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Google Account</div>
            <div style=""font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 3px; word-break: break-all;"">{toEmail}</div>
          </div>

          <!-- Item 2: Auth Provider -->
          <div style=""padding: 8px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Authentication Method</div>
            <div style=""font-size: 13px; font-weight: 700; color: #2563eb; margin-top: 3px;"">Google OAuth 2.0 (Verified SSO)</div>
          </div>

          <!-- Item 3: Time -->
          <div style=""padding: 8px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Sign-in Time</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 3px; word-break: break-word;"">{timestamp}</div>
          </div>

          <!-- Item 4: Device & Browser -->
          <div style=""padding: 8px 0; border-bottom: 1px solid #edf2f7;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">Client Device &amp; Browser</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 3px; word-break: break-word;"">{friendlyDevice}</div>
          </div>

          <!-- Item 5: IP Address -->
          <div style=""padding: 8px 0;"">
            <div style=""font-size: 10px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.6px;"">IP Address</div>
            <div style=""font-size: 13px; font-weight: 600; color: #0f172a; margin-top: 3px; word-break: break-all;"">{cleanIp}</div>
          </div>
        </div>

        <!-- Call to Action -->
        <div style=""text-align: center; margin: 24px 0 16px;"">
          <a href=""https://nexora.winpritam.dev/dashboard"" class=""btn"" target=""_blank"" style=""display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #0284c7 100%); color: #ffffff !important; text-decoration: none; padding: 13px 30px; border-radius: 10px; font-weight: 700; font-size: 14px; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3); box-sizing: border-box; max-width: 100%;"">
            🚀 Launch NEXORA AI Dashboard
          </a>
        </div>

        <!-- Quick AI Tools Strip -->
        <div style=""background: #f1f5f9; border-radius: 10px; padding: 12px 14px; margin: 18px 0; font-size: 12px; color: #475569; text-align: center;"">
          <span style=""font-weight: 700; color: #1e293b; display: block; margin-bottom: 6px;"">Quick Access AI Suite</span>
          <a href=""https://nexora.winpritam.dev/career-roadmap"" style=""color: #2563eb; text-decoration: none; font-weight: 600; margin: 0 4px; display: inline-block;"">Career Roadmap</a>
          <span style=""color: #cbd5e1;"">|</span>
          <a href=""https://nexora.winpritam.dev/cover-letter"" style=""color: #2563eb; text-decoration: none; font-weight: 600; margin: 0 4px; display: inline-block;"">AI Cover Letter</a>
          <span style=""color: #cbd5e1;"">|</span>
          <a href=""https://nexora.winpritam.dev/salary-insights"" style=""color: #2563eb; text-decoration: none; font-weight: 600; margin: 0 4px; display: inline-block;"">Salary Insights</a>
        </div>

        <p style=""font-size: 11px; color: #64748b; line-height: 1.5; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 14px;"">
          <strong>Security Notice:</strong> If you initiated this sign-in, you may safely disregard this message. If you suspect unauthorized access to your account, please secure your Google account credentials and contact our security team.
        </p>
        ";

        return WrapInLayout("Successful Google Sign-In - NEXORA AI", content);
    }

    private static string GenerateRegistrationConfirmationTemplate(string confirmationLink, string? name)
    {
        var greeting = !string.IsNullOrWhiteSpace(name) ? $"Hello {name}," : "Hello,";
        var content = $@"
        <h2 style=""margin-top: 0; color: #0f172a; font-size: 20px;"">Confirm Your Email Address</h2>
        <p>{greeting}</p>
        <p>Thank you for registering with Nexora AI! Please verify your email address to unlock full candidate telemetry, automated application submissions, and AI tools:</p>
        
        <div style=""text-align: center;"">
          <a href=""{confirmationLink}"" class=""btn"" target=""_blank"">Verify My Account</a>
        </div>

        <p style=""font-size: 13px; color: #64748b;"">If you didn't create an account with Nexora AI, please ignore this email.</p>
        ";
        return WrapInLayout("Confirm Your Email Address", content);
    }

    #endregion
}

