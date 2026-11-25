using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class SupportCategory : BaseEntity
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Slug { get; set; } = string.Empty;

    public string? Description { get; set; }

    [MaxLength(50)]
    public string IconName { get; set; } = "HelpCircle";

    public int DisplayOrder { get; set; } = 0;
    public bool IsActive { get; set; } = true;
}

public class SupportTicket : BaseEntity
{
    [Required]
    [MaxLength(50)]
    public string TicketId { get; set; } = string.Empty; // e.g. TICK-20261118-A7B2

    [Required]
    public string UserId { get; set; } = string.Empty;

    [MaxLength(200)]
    public string UserEmail { get; set; } = string.Empty;

    [MaxLength(150)]
    public string UserName { get; set; } = "User";

    [Required]
    [MaxLength(250)]
    public string Subject { get; set; } = string.Empty;

    public Guid? CategoryId { get; set; }
    public SupportCategory? Category { get; set; }

    [MaxLength(100)]
    public string CategoryName { get; set; } = "General";

    [MaxLength(50)]
    public string Priority { get; set; } = "Medium"; // Low, Medium, High, Urgent

    [MaxLength(50)]
    public string Status { get; set; } = "Open"; // Open, In Progress, Waiting for User, Resolved, Closed

    public string? AssignedToUserId { get; set; }
    
    [MaxLength(150)]
    public string? AssignedToName { get; set; }

    public DateTime LastRepliedAt { get; set; } = DateTime.UtcNow;

    [MaxLength(50)]
    public string LastRepliedByRole { get; set; } = "User"; // "User", "Admin", "Support Staff"

    public bool UnreadForUser { get; set; } = false;
    public bool UnreadForAdmin { get; set; } = true;

    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }

    public ICollection<SupportMessage> Messages { get; set; } = new List<SupportMessage>();
    public ICollection<SupportInternalNote> InternalNotes { get; set; } = new List<SupportInternalNote>();
}

public class SupportMessage : BaseEntity
{
    public Guid TicketId { get; set; }
    public SupportTicket Ticket { get; set; } = null!;

    [Required]
    public string SenderId { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string SenderName { get; set; } = "Support";

    [MaxLength(200)]
    public string SenderEmail { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string SenderRole { get; set; } = "User"; // "User", "Admin", "Support Staff"

    [Required]
    public string Message { get; set; } = string.Empty;

    // JSON array of attachments: [{"fileName":"screenshot.png","fileUrl":"https://...","fileSize":"1.2 MB"}]
    public string? AttachmentsJson { get; set; }

    public bool IsRead { get; set; } = false;
}

public class SupportInternalNote : BaseEntity
{
    public Guid TicketId { get; set; }
    public SupportTicket Ticket { get; set; } = null!;

    [Required]
    public string StaffUserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string StaffName { get; set; } = "Admin Staff";

    [Required]
    public string NoteText { get; set; } = string.Empty;
}

public class SupportSetting : BaseEntity
{
    [Required]
    [MaxLength(100)]
    public string Key { get; set; } = string.Empty;

    public string Value { get; set; } = string.Empty;

    public string? Description { get; set; }
}

