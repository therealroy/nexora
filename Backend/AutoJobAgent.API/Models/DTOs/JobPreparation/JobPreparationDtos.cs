using System.ComponentModel.DataAnnotations;

namespace AutoJobAgent.Application.DTOs.JobPreparation;

public class JobPreparationPackageDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string RoleCategory { get; set; } = string.Empty;
    public Guid? TargetJobId { get; set; }
    public string? TargetJobTitle { get; set; }
    public decimal PriceInInr { get; set; }
    public decimal? OriginalPriceInInr { get; set; }
    public string SummaryDescription { get; set; } = string.Empty;
    public string? SyllabusRoadmap { get; set; }
    public bool IsActive { get; set; }
    public bool IsDraft { get; set; }
    public bool LifetimeAccess { get; set; }
    public bool IsUnlocked { get; set; }

    public int VideoCount { get; set; }
    public int NoteCount { get; set; }
    public int QuestionCount { get; set; }
    public int TopicCount { get; set; }
    public int AssignmentCount { get; set; }
    public int ResourceCount { get; set; }

    public List<PreparationVideoDto> Videos { get; set; } = new();
    public List<PreparationNoteDto> Notes { get; set; } = new();
    public List<PreparationQuestionDto> Questions { get; set; } = new();
    public List<PreparationTopicDto> Topics { get; set; } = new();
    public List<PreparationAssignmentDto> Assignments { get; set; } = new();
    public List<PreparationResourceDto> Resources { get; set; } = new();
}

public class PreparationVideoDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string VideoUrl { get; set; } = string.Empty;
    public string Category { get; set; } = "Core Concepts";
    public int DurationMinutes { get; set; }
    public int SortOrder { get; set; }
    public bool IsPreviewAllowed { get; set; }
    public bool IsLocked { get; set; }
}

public class PreparationNoteDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Topic { get; set; } = "General";
    public string? WrittenContent { get; set; }
    public string? PdfFileUrl { get; set; }
    public bool AllowDownload { get; set; }
    public int SortOrder { get; set; }
    public bool IsPreviewAllowed { get; set; }
    public bool IsLocked { get; set; }
}

public class PreparationQuestionDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string QuestionText { get; set; } = string.Empty;
    public string AnswerExplanation { get; set; } = string.Empty;
    public string Category { get; set; } = "Technical";
    public string DifficultyLevel { get; set; } = "Medium";
    public int SortOrder { get; set; }
    public bool IsPreviewAllowed { get; set; }
    public bool IsLocked { get; set; }
}

public class PreparationTopicDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string? KeyTakeaways { get; set; }
    public int SortOrder { get; set; }
    public bool IsLocked { get; set; }
}

public class PreparationResourceDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public string ResourceType { get; set; } = "Official Documentation";
    public string? Description { get; set; }
    public int SortOrder { get; set; }
    public bool IsLocked { get; set; }
}

public class PreparationAssignmentDto
{
    public Guid Id { get; set; }
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string ProblemStatement { get; set; } = string.Empty;
    public string? StarterCodeOrHints { get; set; }
    public int EstimatedHours { get; set; }
    public int SortOrder { get; set; }
    public bool IsLocked { get; set; }
}

// Admin Requests
public class CreatePreparationPackageRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string RoleCategory { get; set; } = string.Empty;

    public Guid? TargetJobId { get; set; }

    [Range(0, 100000)]
    public decimal PriceInInr { get; set; } = 79.00m;

    public decimal? OriginalPriceInInr { get; set; } = 499.00m;

    [Required]
    public string SummaryDescription { get; set; } = string.Empty;

    public string? SyllabusRoadmap { get; set; }

    public bool IsActive { get; set; } = true;
    public bool IsDraft { get; set; } = false;
}

public class UpdatePreparationPackageRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string RoleCategory { get; set; } = string.Empty;

    public Guid? TargetJobId { get; set; }

    [Range(0, 100000)]
    public decimal PriceInInr { get; set; }

    public decimal? OriginalPriceInInr { get; set; }

    [Required]
    public string SummaryDescription { get; set; } = string.Empty;

    public string? SyllabusRoadmap { get; set; }

    public bool IsActive { get; set; }
    public bool IsDraft { get; set; }
}

public class CreatePreparationVideoRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }

    [Required]
    public string VideoUrl { get; set; } = string.Empty;

    public string Category { get; set; } = "Core Concepts";
    public int DurationMinutes { get; set; } = 15;
    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class CreatePreparationNoteRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;
    public string Topic { get; set; } = "General";
    public string? WrittenContent { get; set; }
    public string? PdfFileUrl { get; set; }
    public bool AllowDownload { get; set; } = true;
    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class CreatePreparationQuestionRequest
{
    [Required]
    public string QuestionText { get; set; } = string.Empty;

    [Required]
    public string AnswerExplanation { get; set; } = string.Empty;

    public string Category { get; set; } = "Technical";
    public string DifficultyLevel { get; set; } = "Medium";
    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class CreatePreparationTopicRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    public string? KeyTakeaways { get; set; }
    public int SortOrder { get; set; } = 1;
}

public class CreatePreparationAssignmentRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string ProblemStatement { get; set; } = string.Empty;

    public string? StarterCodeOrHints { get; set; }
    public int EstimatedHours { get; set; } = 2;
    public int SortOrder { get; set; } = 1;
}

public class CreatePreparationResourceRequest
{
    [Required]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Url { get; set; } = string.Empty;

    public string ResourceType { get; set; } = "Official Documentation";
    public string? Description { get; set; }
    public int SortOrder { get; set; } = 1;
}

// Payment & Checkout DTOs
public class CreatePaymentOrderRequest
{
    public Guid PackageId { get; set; }
    public Guid? JobId { get; set; }
    public string Gateway { get; set; } = "Cashfree";
}

public class PaymentOrderResponse
{
    public string OrderId { get; set; } = string.Empty;
    public string PaymentSessionId { get; set; } = string.Empty;
    public Guid PackageId { get; set; }
    public string PackageTitle { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public string CashfreeAppId { get; set; } = string.Empty;
    public string Environment { get; set; } = "SANDBOX";
    public string CheckoutUrl { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string CustomerPhone { get; set; } = string.Empty;
}

public class VerifyPaymentRequest
{
    [Required]
    public string OrderId { get; set; } = string.Empty;
    public string? PaymentSessionId { get; set; }
    public string? TransactionId { get; set; }
    public string Gateway { get; set; } = "Cashfree";
}

public class VerifyPaymentResponse
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public Guid PackageId { get; set; }
    public string TransactionId { get; set; } = string.Empty;
    public bool AccessGranted { get; set; }
    public DateTime GrantedAt { get; set; }
}

public class UserPurchasedPackageSummaryDto
{
    public Guid PackageId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string RoleCategory { get; set; } = string.Empty;
    public Guid? JobId { get; set; }
    public string? JobTitle { get; set; }
    public string? CompanyName { get; set; }
    public decimal AmountPaid { get; set; }
    public string TransactionId { get; set; } = string.Empty;
    public DateTime PurchasedAt { get; set; }
    public int VideoCount { get; set; }
    public int NoteCount { get; set; }
    public int QuestionCount { get; set; }
}

