namespace AutoJobAgent.Application.DTOs.Projects;

public class ProjectCategoryDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string IconName { get; set; } = "Folder";
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
    public int ProjectCount { get; set; }
}

public class ProjectResourceDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string ResourceName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = string.Empty;
    public string FileUrl { get; set; } = string.Empty;
    public string FileSize { get; set; } = string.Empty;
    public bool IsPreviewAllowed { get; set; }
    public int SortOrder { get; set; }
}

public class ProjectReviewDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string BuyerName { get; set; } = string.Empty;
    public int Rating { get; set; } = 5;
    public string ReviewText { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class ProjectProductDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string CategoryName { get; set; } = string.Empty;

    // Seller Information
    public string? SellerId { get; set; }
    public string SellerName { get; set; } = "NEXORA Team";
    public string? SellerEmail { get; set; }

    public decimal PriceInInr { get; set; }
    public decimal? OriginalPriceInInr { get; set; }
    public int DiscountPercentage { get; set; }
    public bool IsFree { get; set; }
    public string BadgeText { get; set; } = string.Empty;
    public string ThumbnailUrl { get; set; } = string.Empty;
    public string DemoVideoUrl { get; set; } = string.Empty;
    public string? LivePreviewUrl { get; set; }
    public string? GithubUrl { get; set; }
    public string LicenseType { get; set; } = "Standard License";
    public string? CustomLicenseDetails { get; set; }

    public string Technologies { get; set; } = string.Empty;
    public string OverviewDescription { get; set; } = string.Empty;
    public string FeaturesList { get; set; } = string.Empty;
    public string SystemRequirements { get; set; } = string.Empty;
    public string DeliverablesIncluded { get; set; } = string.Empty;
    public string DifficultyLevel { get; set; } = string.Empty;

    // Project Files and Deliverables
    public string? ZipFileUrl { get; set; }
    public string? DocumentationUrl { get; set; }
    public string? InstallationGuide { get; set; }
    public string? DatabaseFileUrl { get; set; }
    public List<string> Screenshots { get; set; } = new();

    public double Rating { get; set; }
    public int PurchaseCount { get; set; }
    public int ViewCount { get; set; }
    public string Status { get; set; } = "Published";
    public string? AdminFeedback { get; set; }

    public bool IsPublished { get; set; }
    public bool IsFeatured { get; set; }
    public bool HasPurchased { get; set; }
    public bool IsSeller { get; set; }
    public DateTime CreatedAt { get; set; }

    public List<ProjectResourceDto> Resources { get; set; } = new();
    public List<ProjectReviewDto> Reviews { get; set; } = new();
    public int ReviewCount { get; set; }
}

public class SubmitProjectRequest
{
    public string Title { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string OverviewDescription { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public string Technologies { get; set; } = string.Empty;
    public string FeaturesList { get; set; } = string.Empty;
    public string? SystemRequirements { get; set; }
    public string? DeliverablesIncluded { get; set; }
    public string DifficultyLevel { get; set; } = "Intermediate";

    public string? DemoVideoUrl { get; set; }
    public string? LivePreviewUrl { get; set; }
    public string? GithubUrl { get; set; }

    public decimal PriceInInr { get; set; } = 499m;
    public decimal? OriginalPriceInInr { get; set; }
    public string LicenseType { get; set; } = "Standard License";
    public string? CustomLicenseDetails { get; set; }

    public string ThumbnailUrl { get; set; } = string.Empty;
    public List<string> Screenshots { get; set; } = new();

    // Files
    public string? ZipFileUrl { get; set; }
    public string? DocumentationUrl { get; set; }
    public string? InstallationGuide { get; set; }
    public string? DatabaseFileUrl { get; set; }
}

public class UpdateProjectStatusRequest
{
    public string Status { get; set; } = "Approved"; // "Approved", "Rejected", "Changes Requested", "Published", "Suspended"
    public string? AdminFeedback { get; set; }
    public decimal? ApprovedPriceInInr { get; set; }
    public bool? IsFeatured { get; set; }
}

public class CreateProjectReviewRequest
{
    public int Rating { get; set; } = 5;
    public string ReviewText { get; set; } = string.Empty;
}

public class RequestPayoutRequest
{
    public decimal Amount { get; set; }
    public string PayoutMethod { get; set; } = "UPI"; // "UPI", "Bank Transfer"
    public string AccountDetails { get; set; } = string.Empty;
}

public class AdminProcessPayoutRequest
{
    public string Status { get; set; } = "Processed"; // "Approved", "Processed", "Rejected"
    public string? AdminNotes { get; set; }
    public string? TransactionReference { get; set; }
}

public class SellerPayoutDto
{
    public Guid Id { get; set; }
    public string SellerId { get; set; } = string.Empty;
    public string SellerName { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string PayoutMethod { get; set; } = "UPI";
    public string AccountDetails { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending";
    public string? AdminNotes { get; set; }
    public string? TransactionReference { get; set; }
    public DateTime RequestedAt { get; set; }
    public DateTime? ProcessedAt { get; set; }
}

public class SellerEarningDto
{
    public Guid Id { get; set; }
    public Guid ProjectId { get; set; }
    public string ProjectTitle { get; set; } = string.Empty;
    public decimal OrderAmount { get; set; }
    public decimal CommissionPercent { get; set; }
    public decimal PlatformFee { get; set; }
    public decimal SellerAmount { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class SellerDashboardDto
{
    public int TotalProjectsSubmitted { get; set; }
    public int ApprovedProjectsCount { get; set; }
    public int PendingProjectsCount { get; set; }
    public int TotalSalesCount { get; set; }
    public decimal GrossRevenue { get; set; }
    public decimal TotalCommission { get; set; }
    public decimal NetEarnings { get; set; }
    public decimal AvailableBalance { get; set; }
    public decimal PendingPayoutAmount { get; set; }

    public List<ProjectProductDto> Projects { get; set; } = new();
    public List<SellerEarningDto> RecentEarnings { get; set; } = new();
    public List<SellerPayoutDto> RecentPayouts { get; set; } = new();
}

public class MarketplaceSettingsDto
{
    public decimal CommissionPercentage { get; set; } = 10.00m;
    public decimal MinProjectPrice { get; set; } = 99.00m;
    public decimal MaxProjectPrice { get; set; } = 50000.00m;
    public bool AutoApproveProjects { get; set; } = false;
    public string AdminAlertEmail { get; set; } = "support@nexora-ai.com";
}

public class CreateProjectOrderRequest
{
    public Guid ProjectId { get; set; }
}

public class VerifyProjectPaymentRequest
{
    public Guid ProjectId { get; set; }
    public string OrderId { get; set; } = string.Empty;
    public string? PaymentSessionId { get; set; }
}

public class ProjectPaymentOrderResult
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string PaymentSessionId { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public bool IsFreeAccessGranted { get; set; }
}

public class UpsertProjectCategoryRequest
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string IconName { get; set; } = "Folder";
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class UpsertProjectProductRequest
{
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public Guid CategoryId { get; set; }
    public decimal PriceInInr { get; set; }
    public decimal? OriginalPriceInInr { get; set; }
    public bool IsFree { get; set; }
    public string BadgeText { get; set; } = "Popular";
    public string ThumbnailUrl { get; set; } = string.Empty;
    public string DemoVideoUrl { get; set; } = string.Empty;
    public string? LivePreviewUrl { get; set; }
    public string? GithubUrl { get; set; }
    public string LicenseType { get; set; } = "Standard License";
    public string? CustomLicenseDetails { get; set; }
    public string Technologies { get; set; } = string.Empty;
    public string OverviewDescription { get; set; } = string.Empty;
    public string FeaturesList { get; set; } = string.Empty;
    public string SystemRequirements { get; set; } = string.Empty;
    public string DeliverablesIncluded { get; set; } = string.Empty;
    public string DifficultyLevel { get; set; } = "Intermediate";
    public string? ZipFileUrl { get; set; }
    public string? DocumentationUrl { get; set; }
    public string? InstallationGuide { get; set; }
    public string? DatabaseFileUrl { get; set; }
    public List<string> Screenshots { get; set; } = new();
    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;
    public string Status { get; set; } = "Published";
    public List<UpsertProjectResourceRequest> Resources { get; set; } = new();
}

public class UpsertProjectResourceRequest
{
    public Guid? Id { get; set; }
    public string ResourceName { get; set; } = string.Empty;
    public string ResourceType { get; set; } = "Source Code (ZIP)";
    public string FileUrl { get; set; } = string.Empty;
    public string FileSize { get; set; } = "15 MB";
    public bool IsPreviewAllowed { get; set; }
    public int SortOrder { get; set; }
}

public class ProjectOrderAdminDto
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public Guid ProjectId { get; set; }
    public string ProjectTitle { get; set; } = string.Empty;
    public decimal AmountPaid { get; set; }
    public decimal PlatformFee { get; set; }
    public decimal SellerAmount { get; set; }
    public string Currency { get; set; } = "INR";
    public string PaymentOrderId { get; set; } = string.Empty;
    public string PaymentStatus { get; set; } = "SUCCESS";
    public DateTime PurchasedAt { get; set; }
}
