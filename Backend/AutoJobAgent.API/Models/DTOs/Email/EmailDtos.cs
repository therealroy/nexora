namespace AutoJobAgent.Application.DTOs.Email;

public class EmailSettings
{
    public const string SectionName = "EmailSettings";

    public string SmtpServer { get; set; } = "smtp.gmail.com";
    public int SmtpPort { get; set; } = 587;
    public string SenderName { get; set; } = "Nexora AI";
    public string SenderEmail { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public bool EnableSsl { get; set; } = true;
}

public class SendEmailRequestDto
{
    public string ToEmail { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public bool IsHtml { get; set; } = true;
}

public class SendOtpEmailRequestDto
{
    public string ToEmail { get; set; } = string.Empty;
    public string? RecipientName { get; set; }
    public string Otp { get; set; } = string.Empty;
    public string Purpose { get; set; } = "Email Verification";
}

public class SendPasswordResetRequestDto
{
    public string ToEmail { get; set; } = string.Empty;
    public string? RecipientName { get; set; }
    public string ResetLink { get; set; } = string.Empty;
}

public class SendWelcomeEmailRequestDto
{
    public string ToEmail { get; set; } = string.Empty;
    public string? RecipientName { get; set; }
}

public class SendLoginNotificationRequestDto
{
    public string ToEmail { get; set; } = string.Empty;
    public string? RecipientName { get; set; }
    public string? IpAddress { get; set; }
    public string? DeviceOrLocation { get; set; }
}

public class EmailSendResultDto
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string Recipient { get; set; } = string.Empty;
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
    public string? ErrorDetails { get; set; }
}

public class EmailStatusDto
{
    public bool IsConfigured { get; set; }
    public string SmtpServer { get; set; } = string.Empty;
    public int SmtpPort { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string SenderEmail { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public bool HasPasswordConfigured { get; set; }
}

