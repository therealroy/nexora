using AutoJobAgent.Application.DTOs.Interviews;

namespace AutoJobAgent.Application.Interfaces;

public interface IInterviewExperienceService
{
    // Public / Candidate Methods
    Task<List<InterviewCompanyDto>> GetCompaniesAsync(CancellationToken cancellationToken = default);
    Task<List<InterviewExperienceDto>> GetExperiencesAsync(Guid? companyId = null, string? role = null, string? difficulty = null, string? search = null, string? userId = null, CancellationToken cancellationToken = default);
    Task<InterviewExperienceDto?> GetExperienceByIdAsync(Guid id, string? userId = null, CancellationToken cancellationToken = default);
    Task<List<InterviewQuestionSetDto>> GetQuestionSetsAsync(Guid? companyId = null, string? category = null, string? search = null, string? userId = null, CancellationToken cancellationToken = default);
    Task<InterviewQuestionSetDto?> GetQuestionSetByIdAsync(Guid id, string? userId = null, CancellationToken cancellationToken = default);
    Task<InterviewExperienceDto> SubmitExperienceAsync(string? userId, SubmitInterviewExperienceRequest request, CancellationToken cancellationToken = default);
    Task<InterviewPaymentOrderResult> CreateInterviewOrderAsync(string userId, CreateInterviewOrderRequest request, CancellationToken cancellationToken = default);
    Task<bool> VerifyInterviewPaymentAsync(string userId, VerifyInterviewPaymentRequest request, CancellationToken cancellationToken = default);
    Task<List<InterviewExperienceDto>> GetUserPurchasedExperiencesAsync(string userId, CancellationToken cancellationToken = default);

    // Admin Methods
    Task<List<InterviewExperienceDto>> GetAdminExperiencesAsync(string? moderationStatus = null, CancellationToken cancellationToken = default);
    Task<bool> ModerateExperienceAsync(Guid id, string status, CancellationToken cancellationToken = default);
    Task<InterviewCompanyDto> CreateCompanyAsync(UpsertCompanyRequest request, CancellationToken cancellationToken = default);
    Task<InterviewCompanyDto> UpdateCompanyAsync(Guid id, UpsertCompanyRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteCompanyAsync(Guid id, CancellationToken cancellationToken = default);
    Task<InterviewQuestionSetDto> CreateQuestionSetAsync(UpsertQuestionSetRequest request, CancellationToken cancellationToken = default);
    Task<InterviewQuestionSetDto> UpdateQuestionSetAsync(Guid id, UpsertQuestionSetRequest request, CancellationToken cancellationToken = default);
    Task<bool> DeleteQuestionSetAsync(Guid id, CancellationToken cancellationToken = default);
    Task<List<InterviewOrderAdminDto>> GetAdminOrdersAsync(CancellationToken cancellationToken = default);
}

