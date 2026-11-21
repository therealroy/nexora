using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class JobPreparationPackage : BaseEntity
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string RoleCategory { get; set; } = string.Empty;

    public Guid? TargetJobId { get; set; }
    public Job? TargetJob { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal PriceInInr { get; set; } = 79.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal? OriginalPriceInInr { get; set; } = 499.00m;

    public string SummaryDescription { get; set; } = string.Empty;
    public string? SyllabusRoadmap { get; set; }

    public bool IsActive { get; set; } = true;
    public bool IsDraft { get; set; } = false;
    public bool LifetimeAccess { get; set; } = true;

    public ICollection<PreparationVideo> Videos { get; set; } = new List<PreparationVideo>();
    public ICollection<PreparationNote> Notes { get; set; } = new List<PreparationNote>();
    public ICollection<PreparationQuestion> Questions { get; set; } = new List<PreparationQuestion>();
    public ICollection<PreparationTopic> Topics { get; set; } = new List<PreparationTopic>();
    public ICollection<PreparationResource> Resources { get; set; } = new List<PreparationResource>();
    public ICollection<PreparationAssignment> Assignments { get; set; } = new List<PreparationAssignment>();
    public ICollection<PreparationPurchase> Purchases { get; set; } = new List<PreparationPurchase>();
    public ICollection<PreparationAccess> AccessGrants { get; set; } = new List<PreparationAccess>();
}

public class PreparationVideo : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Required]
    [MaxLength(500)]
    public string VideoUrl { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Category { get; set; } = "Core Concepts";

    public int DurationMinutes { get; set; } = 15;
    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class PreparationNote : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Topic { get; set; } = "General";

    public string? WrittenContent { get; set; }
    public string? PdfFileUrl { get; set; }

    public bool AllowDownload { get; set; } = true;
    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class PreparationQuestion : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    public string QuestionText { get; set; } = string.Empty;

    [Required]
    public string AnswerExplanation { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Category { get; set; } = "Technical"; // "Technical", "HR", "System Architecture"

    [MaxLength(50)]
    public string DifficultyLevel { get; set; } = "Medium"; // "Easy", "Medium", "Hard"

    public int SortOrder { get; set; } = 1;
    public bool IsPreviewAllowed { get; set; } = false;
}

public class PreparationTopic : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    public string? KeyTakeaways { get; set; }
    public int SortOrder { get; set; } = 1;
}

public class PreparationResource : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    public string Url { get; set; } = string.Empty;

    [MaxLength(100)]
    public string ResourceType { get; set; } = "Official Documentation";

    public string? Description { get; set; }
    public int SortOrder { get; set; } = 1;
}

public class PreparationAssignment : BaseEntity
{
    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string ProblemStatement { get; set; } = string.Empty;

    public string? StarterCodeOrHints { get; set; }
    public int EstimatedHours { get; set; } = 2;
    public int SortOrder { get; set; } = 1;
}

public class PreparationPurchase : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    public Guid? JobId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal AmountPaid { get; set; }

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";

    [MaxLength(50)]
    public string PaymentGateway { get; set; } = "Cashfree";

    [Required]
    [MaxLength(100)]
    public string PaymentOrderId { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string PaymentTransactionId { get; set; } = string.Empty;

    [MaxLength(50)]
    public string PaymentStatus { get; set; } = "SUCCESS";

    public DateTime PurchasedAt { get; set; } = DateTime.UtcNow;
}

public class PreparationAccess : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    public Guid PackageId { get; set; }
    public JobPreparationPackage Package { get; set; } = null!;

    public Guid? JobId { get; set; }

    public Guid PurchaseId { get; set; }

    public DateTime GrantedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}

