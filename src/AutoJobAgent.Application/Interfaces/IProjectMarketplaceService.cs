using AutoJobAgent.Application.DTOs.Projects;

namespace AutoJobAgent.Application.Interfaces;

public interface IProjectMarketplaceService
{
    // Public / Candidate Methods
    Task<List<ProjectCategoryDto>> GetCategoriesAsync(CancellationToken cancellationToken = default);
    Task<List<ProjectProductDto>> GetProjectsAsync(Guid? categoryId = null, string? search = null, bool? isFree = null, string? userId = null, CancellationToken cancellationToken = default);
    Task<ProjectProductDto?> GetProjectBySlugOrIdAsync(string identifier, string? userId = null, CancellationToken cancellationToken = default);
    Task<List<ProjectProductDto>> GetUserPurchasedProjectsAsync(string userId, CancellationToken cancellationToken = default);
    Task<ProjectPaymentOrderResult> CreateProjectOrderAsync(string userId, Guid projectId, CancellationToken cancellationToken = default);
    Task<bool> VerifyProjectPaymentAsync(string userId, VerifyProjectPaymentRequest request, CancellationToken cancellationToken = default);
    Task<bool> IncrementProjectViewAsync(Guid projectId, CancellationToken cancellationToken = default);

    // Reviews & Ratings
    Task<ProjectReviewDto> AddProjectReviewAsync(string userId, string buyerName, Guid projectId, CreateProjectReviewRequest request, CancellationToken cancellationToken = default);
    Task<List<ProjectReviewDto>> GetProjectReviewsAsync(Guid projectId, CancellationToken cancellationToken = default);

    // Seller Methods
    Task<ProjectProductDto> SubmitProjectAsync(string userId, string userName, string userEmail, SubmitProjectRequest request, CancellationToken cancellationToken = default);
    Task<ProjectProductDto> ResubmitProjectAsync(string userId, Guid projectId, SubmitProjectRequest request, CancellationToken cancellationToken = default);
    Task<SellerDashboardDto> GetSellerDashboardAsync(string userId, CancellationToken cancellationToken = default);
    Task<List<ProjectProductDto>> GetSellerProjectsAsync(string userId, CancellationToken cancellationToken = default);
    Task<SellerPayoutDto> RequestPayoutAsync(string userId, string userName, RequestPayoutRequest request, CancellationToken cancellationToken = default);
    Task<List<SellerPayoutDto>> GetSellerPayoutsAsync(string userId, CancellationToken cancellationToken = default);

    // Admin Methods
    Task<List<ProjectProductDto>> GetAdminProjectsAsync(string? status = null, string? search = null, CancellationToken cancellationToken = default);
    Task<ProjectProductDto> UpdateProjectStatusAsync(Guid id, UpdateProjectStatusRequest request, CancellationToken cancellationToken = default);
    Task<MarketplaceSettingsDto> GetMarketplaceSettingsAsync(CancellationToken cancellationToken = default);
    Task<MarketplaceSettingsDto> UpdateMarketplaceSettingsAsync(MarketplaceSettingsDto settings, CancellationToken cancellationToken = default);
    Task<List<SellerPayoutDto>> GetAdminPayoutsAsync(CancellationToken cancellationToken = default);
    Task<SellerPayoutDto> ProcessAdminPayoutAsync(Guid payoutId, AdminProcessPayoutRequest request, CancellationToken cancellationToken = default);

    // Admin Category & Project Management
    Task<ProjectCategoryDto> CreateCategoryAsync(UpsertProjectCategoryRequest request, CancellationToken cancellationToken = default);
    Task<ProjectCategoryDto> UpdateCategoryAsync(Guid id, UpsertProjectCategoryRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteCategoryAsync(Guid id, CancellationToken cancellationToken = default);

    Task<ProjectProductDto> CreateProjectAsync(UpsertProjectProductRequest request, CancellationToken cancellationToken = default);
    Task<ProjectProductDto> UpdateProjectAsync(Guid id, UpsertProjectProductRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteProjectAsync(Guid id, CancellationToken cancellationToken = default);
    Task<bool> ToggleProjectStatusAsync(Guid id, bool? isPublished = null, bool? isFeatured = null, CancellationToken cancellationToken = default);

    Task<List<ProjectOrderAdminDto>> GetAdminOrdersAsync(CancellationToken cancellationToken = default);
}
