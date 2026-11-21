using AutoJobAgent.Application.DTOs.CoverLetter;

namespace AutoJobAgent.Application.Interfaces;

public interface ICoverLetterService
{
    Task<CoverLetterDashboardSummaryDto> GetDashboardSummaryAsync(string userId, CancellationToken ct = default);
    Task<List<CoverLetterDocumentDto>> GetUserDocumentsAsync(string userId, string? search = null, string? docType = null, CancellationToken ct = default);
    Task<CoverLetterDocumentDto?> GetDocumentByIdAsync(Guid id, string userId, CancellationToken ct = default);
    Task<CoverLetterDocumentDto> GenerateCoverLetterAsync(string userId, GenerateCoverLetterRequest request, CancellationToken ct = default);
    Task<AiTextEditResult> AiEditContentAsync(AiTextEditRequest request, CancellationToken ct = default);
    Task<RecruiterMessageResultDto> GenerateRecruiterMessageAsync(string userId, GenerateRecruiterMessageRequest request, CancellationToken ct = default);
    Task<ApplicationEmailResultDto> GenerateApplicationEmailAsync(string userId, GenerateApplicationEmailRequest request, CancellationToken ct = default);
    Task<CoverLetterDocumentDto> UpdateDocumentAsync(Guid id, string userId, string title, string content, string? selectedTemplate = null, CancellationToken ct = default);
    Task<bool> DeleteDocumentAsync(Guid id, string userId, CancellationToken ct = default);
    Task<CoverLetterDocumentDto> DuplicateDocumentAsync(Guid id, string userId, CancellationToken ct = default);
    Task IncrementDownloadCountAsync(Guid id, CancellationToken ct = default);
    Task<List<JobListingOptionDto>> GetRecentJobListingsAsync(int count = 15, CancellationToken ct = default);
    Task<List<ResumeOptionDto>> GetUserResumeOptionsAsync(string userId, CancellationToken ct = default);
}

