using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class ProjectCategory : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Slug { get; set; } = string.Empty;

    public string? Description { get; set; }

    [MaxLength(50)]
    public string IconName { get; set; } = "Folder";

    public int DisplayOrder { get; set; } = 0;
    public bool IsActive { get; set; } = true;

    public ICollection<ProjectProduct> Projects { get; set; } = new List<ProjectProduct>();
}

public class ProjectProduct : BaseEntity
{
    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(250)]
    public string Subtitle { get; set; } = string.Empty;

    public string ShortDescription { get; set; } = string.Empty;

    [MaxLength(200)]
    public string Slug { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }
    public ProjectCategory? Category { get; set; }

    // Seller Information
    public string? SellerId { get; set; }
    [MaxLength(150)]
    public string SellerName { get; set; } = "NEXORA Team";
    [MaxLength(150)]
    public string? SellerEmail { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal PriceInInr { get; set; } = 499.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal? OriginalPriceInInr { get; set; } = 1499.00m;

    public int DiscountPercentage { get; set; } = 0;
    public bool IsFree { get; set; } = false;

    [MaxLength(50)]
    public string BadgeText { get; set; } = "Best Seller";

    [MaxLength(500)]
    public string ThumbnailUrl { get; set; } = "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80";

    [MaxLength(500)]
    public string DemoVideoUrl { get; set; } = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";

    [MaxLength(500)]
    public string? LivePreviewUrl { get; set; }

    [MaxLength(500)]
    public string? GithubUrl { get; set; }

    [MaxLength(50)]
    public string LicenseType { get; set; } = "Standard License"; // "Standard License", "Commercial", "Extended", "Custom"
    public string? CustomLicenseDetails { get; set; }

    [MaxLength(250)]
    public string Technologies { get; set; } = "Python, React, FastAPI, SQLite";

    public string OverviewDescription { get; set; } = string.Empty;
    public string FeaturesList { get; set; } = string.Empty; // newline or comma separated
    public string SystemRequirements { get; set; } = string.Empty;
    public string DeliverablesIncluded { get; set; } = "Source Code (ZIP), Project Report (PDF/Word), Presentation PPT, Synopsis, Step-by-Step Setup Video";

    // Project Files and Deliverables
    public string? ZipFileUrl { get; set; }
    public string? DocumentationUrl { get; set; }
    public string? InstallationGuide { get; set; }
    public string? DatabaseFileUrl { get; set; }
    public string? ScreenshotsJson { get; set; } // JSON array of screenshot URLs

    [MaxLength(50)]
    public string DifficultyLevel { get; set; } = "Intermediate"; // "Beginner", "Intermediate", "Advanced"

    public double Rating { get; set; } = 4.9;
    public int PurchaseCount { get; set; } = 0;
    public int ViewCount { get; set; } = 0;

    // Workflow status: Draft, Pending Review, Under Review, Changes Requested, Approved, Rejected, Published, Suspended
    [MaxLength(50)]
    public string Status { get; set; } = "Published";

    public string? AdminFeedback { get; set; } // Reason for rejection or requested modifications

    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;

    public ICollection<ProjectResource> Resources { get; set; } = new List<ProjectResource>();
    public ICollection<ProjectPurchase> Purchases { get; set; } = new List<ProjectPurchase>();
    public ICollection<ProjectAccess> AccessGrants { get; set; } = new List<ProjectAccess>();
    public ICollection<ProjectReview> Reviews { get; set; } = new List<ProjectReview>();
}

public class ProjectResource : BaseEntity
{
    public Guid ProjectId { get; set; }
    public ProjectProduct Project { get; set; } = null!;

    [Required]
    [MaxLength(200)]
    public string ResourceName { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string ResourceType { get; set; } = "Source Code (ZIP)"; // "Source Code (ZIP)", "Project Report (PDF)", "PPT Slides", "Synopsis", "Installation Guide", "Database File", "Screenshot"

    [Required]
    [MaxLength(500)]
    public string FileUrl { get; set; } = string.Empty;

    [MaxLength(50)]
    public string FileSize { get; set; } = "24.5 MB";

    public bool IsPreviewAllowed { get; set; } = false;
    public int SortOrder { get; set; } = 0;
}

public class ProjectPurchase : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    public Guid ProjectId { get; set; }
    public ProjectProduct Project { get; set; } = null!;

    [Column(TypeName = "decimal(18,2)")]
    public decimal AmountPaid { get; set; }

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";

    [MaxLength(50)]
    public string PaymentGateway { get; set; } = "Cashfree";

    [MaxLength(100)]
    public string PaymentOrderId { get; set; } = string.Empty;

    [MaxLength(100)]
    public string PaymentTransactionId { get; set; } = string.Empty;

    [MaxLength(50)]
    public string PaymentStatus { get; set; } = "SUCCESS";

    public DateTime PurchasedAt { get; set; } = DateTime.UtcNow;
}

public class ProjectAccess : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    public Guid ProjectId { get; set; }
    public ProjectProduct Project { get; set; } = null!;

    public Guid? PurchaseId { get; set; }
    public DateTime GrantedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}

public class ProjectReview : BaseEntity
{
    public Guid ProjectId { get; set; }
    public ProjectProduct Project { get; set; } = null!;

    [Required]
    public string UserId { get; set; } = string.Empty;

    [MaxLength(150)]
    public string BuyerName { get; set; } = "Verified Buyer";

    [Range(1, 5)]
    public int Rating { get; set; } = 5;

    [MaxLength(2000)]
    public string ReviewText { get; set; } = string.Empty;

    public bool IsApproved { get; set; } = true;
}

public class SellerWallet : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal Balance { get; set; } = 0.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal TotalEarned { get; set; } = 0.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal PendingPayout { get; set; } = 0.00m;

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";
}

public class SellerEarning : BaseEntity
{
    [Required]
    public string SellerId { get; set; } = string.Empty;

    public Guid ProjectId { get; set; }
    public string ProjectTitle { get; set; } = string.Empty;

    public Guid PurchaseId { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal OrderAmount { get; set; }

    [Column(TypeName = "decimal(5,2)")]
    public decimal CommissionPercent { get; set; } = 10.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal PlatformFee { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal SellerAmount { get; set; }
}

public class SellerPayout : BaseEntity
{
    [Required]
    public string SellerId { get; set; } = string.Empty;

    [MaxLength(150)]
    public string SellerName { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal Amount { get; set; }

    [MaxLength(50)]
    public string PayoutMethod { get; set; } = "UPI"; // "UPI", "Bank Transfer"

    [MaxLength(200)]
    public string AccountDetails { get; set; } = string.Empty;

    [MaxLength(50)]
    public string Status { get; set; } = "Pending"; // "Pending", "Approved", "Processed", "Rejected"

    public string? AdminNotes { get; set; }
    public string? TransactionReference { get; set; }

    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }
}

public class MarketplaceSetting : BaseEntity
{
    [Column(TypeName = "decimal(5,2)")]
    public decimal CommissionPercentage { get; set; } = 10.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal MinProjectPrice { get; set; } = 99.00m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal MaxProjectPrice { get; set; } = 50000.00m;

    public bool AutoApproveProjects { get; set; } = false;

    [MaxLength(200)]
    public string AdminAlertEmail { get; set; } = "support@nexora-ai.com";
}
