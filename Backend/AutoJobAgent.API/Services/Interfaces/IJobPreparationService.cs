using AutoJobAgent.Application.DTOs.JobPreparation;

namespace AutoJobAgent.Application.Interfaces;

public interface IJobPreparationService
{
    Task<JobPreparationPackageDto?> GetPackageForJobAsync(string? userId, Guid jobId);
    Task<JobPreparationPackageDto?> GetPackageByIdAsync(string? userId, Guid packageId);
    Task<PaymentOrderResponse> CreatePaymentOrderAsync(string userId, CreatePaymentOrderRequest request);
    Task<VerifyPaymentResponse> VerifyPaymentAsync(string userId, VerifyPaymentRequest request);
    Task<bool> ProcessCashfreeWebhookAsync(string webhookPayload, string signature);
    Task<List<UserPurchasedPackageSummaryDto>> GetUserPurchasedPackagesAsync(string userId);

    // Admin Operations
    Task<List<JobPreparationPackageDto>> GetAllPackagesAdminAsync();
    Task<JobPreparationPackageDto?> GetPackageAdminDetailsAsync(Guid packageId);
    Task<JobPreparationPackageDto> CreatePackageAdminAsync(CreatePreparationPackageRequest request);
    Task<JobPreparationPackageDto?> UpdatePackageAdminAsync(Guid packageId, UpdatePreparationPackageRequest request);
    Task<bool> DeletePackageAdminAsync(Guid packageId);

    Task<PreparationVideoDto> AddVideoAsync(Guid packageId, CreatePreparationVideoRequest request);
    Task<bool> DeleteVideoAsync(Guid packageId, Guid videoId);

    Task<PreparationNoteDto> AddNoteAsync(Guid packageId, CreatePreparationNoteRequest request);
    Task<bool> DeleteNoteAsync(Guid packageId, Guid noteId);

    Task<PreparationQuestionDto> AddQuestionAsync(Guid packageId, CreatePreparationQuestionRequest request);
    Task<bool> DeleteQuestionAsync(Guid packageId, Guid questionId);

    Task<PreparationTopicDto> AddTopicAsync(Guid packageId, CreatePreparationTopicRequest request);
    Task<bool> DeleteTopicAsync(Guid packageId, Guid topicId);

    Task<PreparationAssignmentDto> AddAssignmentAsync(Guid packageId, CreatePreparationAssignmentRequest request);
    Task<bool> DeleteAssignmentAsync(Guid packageId, Guid assignmentId);

    Task<PreparationResourceDto> AddResourceAsync(Guid packageId, CreatePreparationResourceRequest request);
    Task<bool> DeleteResourceAsync(Guid packageId, Guid resourceId);

    Task SeedDefaultPreparationPackagesAsync();
}

