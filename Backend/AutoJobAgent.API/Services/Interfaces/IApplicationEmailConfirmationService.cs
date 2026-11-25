using AutoJobAgent.Domain.Entities;

namespace AutoJobAgent.Application.Interfaces;

public interface IApplicationEmailConfirmationService
{
    Task<List<ApplicationEmailConfirmation>> SearchConfirmationEmailsAsync(string userEmail, CancellationToken ct = default);
    Task<ApplicationEmailConfirmation?> MatchEmailToApplicationAsync(Guid applicationId, string userEmail, CancellationToken ct = default);
    Task<bool> ProcessIncomingConfirmationEmailAsync(string fromEmail, string subject, string bodySnippet, string? messageId = null);
}

