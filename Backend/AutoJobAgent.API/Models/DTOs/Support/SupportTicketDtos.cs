namespace AutoJobAgent.Application.DTOs.Support;

public class SupportCategoryDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string IconName { get; set; } = "HelpCircle";
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
}

public class SupportAttachmentDto
{
    public string FileName { get; set; } = string.Empty;
    public string FileUrl { get; set; } = string.Empty;
    public string FileSize { get; set; } = string.Empty;
}

public class SupportMessageDto
{
    public Guid Id { get; set; }
    public Guid TicketId { get; set; }
    public string SenderId { get; set; } = string.Empty;
    public string SenderName { get; set; } = string.Empty;
    public string SenderEmail { get; set; } = string.Empty;
    public string SenderRole { get; set; } = "User"; // "User", "Admin", "Support Staff"
    public string Message { get; set; } = string.Empty;
    public List<SupportAttachmentDto> Attachments { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public bool IsRead { get; set; }
}

public class SupportInternalNoteDto
{
    public Guid Id { get; set; }
    public Guid TicketId { get; set; }
    public string StaffUserId { get; set; } = string.Empty;
    public string StaffName { get; set; } = string.Empty;
    public string NoteText { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class SupportTicketDto
{
    public Guid Id { get; set; }
    public string TicketId { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string Subject { get; set; } = string.Empty;
    public Guid? CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;
    public string Priority { get; set; } = "Medium";
    public string Status { get; set; } = "Open";
    public string? AssignedToUserId { get; set; }
    public string? AssignedToName { get; set; }
    public DateTime LastRepliedAt { get; set; }
    public string LastRepliedByRole { get; set; } = "User";
    public bool UnreadForUser { get; set; }
    public bool UnreadForAdmin { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public int MessageCount { get; set; }
    public List<SupportMessageDto> Messages { get; set; } = new();
    public List<SupportInternalNoteDto> InternalNotes { get; set; } = new();
}

public class CreateSupportTicketRequest
{
    public string Subject { get; set; } = string.Empty;
    public Guid? CategoryId { get; set; }
    public string CategoryName { get; set; } = "General";
    public string Priority { get; set; } = "Medium";
    public string Message { get; set; } = string.Empty;
    public List<SupportAttachmentDto>? Attachments { get; set; }
}

public class SendTicketMessageRequest
{
    public string Message { get; set; } = string.Empty;
    public List<SupportAttachmentDto>? Attachments { get; set; }
}

public class AddInternalNoteRequest
{
    public string NoteText { get; set; } = string.Empty;
}

public class UpdateTicketStatusRequest
{
    public string Status { get; set; } = "In Progress";
}

public class UpdateTicketPriorityRequest
{
    public string Priority { get; set; } = "Medium";
}

public class AssignTicketRequest
{
    public string StaffUserId { get; set; } = string.Empty;
    public string StaffName { get; set; } = string.Empty;
}

public class SupportDashboardStatsDto
{
    public int TotalTickets { get; set; }
    public int OpenTickets { get; set; }
    public int InProgressTickets { get; set; }
    public int WaitingForUserTickets { get; set; }
    public int ResolvedTickets { get; set; }
    public int ClosedTickets { get; set; }
}

public class UpsertSupportCategoryRequest
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string IconName { get; set; } = "HelpCircle";
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class SupportSettingDto
{
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public string? Description { get; set; }
}

