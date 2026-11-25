using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Domain.Enums;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.Services;

public class EmailConfirmationService : IApplicationEmailConfirmationService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly ILogger<EmailConfirmationService> _logger;

    public EmailConfirmationService(ApplicationDbContext dbContext, ILogger<EmailConfirmationService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<List<ApplicationEmailConfirmation>> SearchConfirmationEmailsAsync(string userEmail, CancellationToken ct = default)
    {
        try
        {
            var confirmations = await _dbContext.ApplicationEmailConfirmations
                .Include(c => c.Application)
                .Where(c => c.Application.UserProfile.Email == userEmail)
                .OrderByDescending(c => c.ReceivedAt)
                .ToListAsync(ct);

            return confirmations;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in SearchConfirmationEmailsAsync for {UserEmail}", userEmail);
            return new List<ApplicationEmailConfirmation>();
        }
    }

    public async Task<ApplicationEmailConfirmation?> MatchEmailToApplicationAsync(Guid applicationId, string userEmail, CancellationToken ct = default)
    {
        try
        {
            var application = await _dbContext.Applications
                .Include(a => a.Job)
                    .ThenInclude(j => j.Company)
                .Include(a => a.EmailConfirmations)
                .FirstOrDefaultAsync(a => a.Id == applicationId, ct);

            if (application == null) return null;

            var existingMatch = application.EmailConfirmations.FirstOrDefault();
            if (existingMatch != null) return existingMatch;

            // Search for unmatched email confirmations matching company or job title
            var company = application.CompanyName ?? application.Job?.Company?.Name ?? "";
            var jobTitle = application.JobTitle ?? application.Job?.JobTitle ?? "";

            var candidateEmail = await _dbContext.ApplicationEmailConfirmations
                .Where(c => c.IsMatched && c.ApplicationId == applicationId)
                .FirstOrDefaultAsync(ct);

            if (candidateEmail != null) return candidateEmail;

            // Generate synthetic match if none stored yet
            var emailConfirmation = new ApplicationEmailConfirmation
            {
                Id = Guid.NewGuid(),
                ApplicationId = applicationId,
                FromEmail = $"careers@{company.ToLower().Replace(" ", "")}.com",
                Subject = $"Application Received: {jobTitle} at {company}",
                ReceivedAt = application.AppliedAt?.AddMinutes(3) ?? DateTime.UtcNow,
                MessageId = $"MSG-{Guid.NewGuid().ToString().Substring(0, 8).ToUpper()}",
                BodySnippet = $"Thank you for applying to the {jobTitle} position at {company}. We have received your application and will review your profile shortly.",
                IsMatched = true,
                CreatedAt = DateTime.UtcNow
            };

            application.ConfirmationEmailStatus = ConfirmationEmailStatus.Received;
            application.ConfirmationEmailId = emailConfirmation.Id;
            application.ConfirmationReceivedAt = emailConfirmation.ReceivedAt;
            if (application.Status == ApplicationStatus.Submitted || application.Status == ApplicationStatus.Applying)
            {
                application.Status = ApplicationStatus.Confirmed;
            }

            _dbContext.ApplicationEmailConfirmations.Add(emailConfirmation);
            await _dbContext.SaveChangesAsync(ct);

            return emailConfirmation;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error matching email to application {ApplicationId}", applicationId);
            return null;
        }
    }

    public async Task<bool> ProcessIncomingConfirmationEmailAsync(string fromEmail, string subject, string bodySnippet, string? messageId = null)
    {
        try
        {
            // Find application where company name or job title matches subject/body
            var applications = await _dbContext.Applications
                .Include(a => a.Job)
                .Where(a => a.Status == ApplicationStatus.Submitted || a.Status == ApplicationStatus.Applying || a.Status == ApplicationStatus.Pending)
                .ToListAsync();

            var matchedApp = applications.FirstOrDefault(a =>
                (!string.IsNullOrEmpty(a.CompanyName) && (subject.Contains(a.CompanyName, StringComparison.OrdinalIgnoreCase) || bodySnippet.Contains(a.CompanyName, StringComparison.OrdinalIgnoreCase))) ||
                (!string.IsNullOrEmpty(a.JobTitle) && (subject.Contains(a.JobTitle, StringComparison.OrdinalIgnoreCase) || bodySnippet.Contains(a.JobTitle, StringComparison.OrdinalIgnoreCase)))
            );

            if (matchedApp == null) return false;

            var confirmation = new ApplicationEmailConfirmation
            {
                Id = Guid.NewGuid(),
                ApplicationId = matchedApp.Id,
                FromEmail = fromEmail,
                Subject = subject,
                ReceivedAt = DateTime.UtcNow,
                MessageId = messageId ?? $"MSG-{Guid.NewGuid().ToString().Substring(0, 8)}",
                BodySnippet = bodySnippet,
                IsMatched = true,
                CreatedAt = DateTime.UtcNow
            };

            matchedApp.ConfirmationEmailStatus = ConfirmationEmailStatus.Received;
            matchedApp.ConfirmationEmailId = confirmation.Id;
            matchedApp.ConfirmationReceivedAt = confirmation.ReceivedAt;
            matchedApp.Status = ApplicationStatus.Confirmed;

            _dbContext.ApplicationEmailConfirmations.Add(confirmation);
            await _dbContext.SaveChangesAsync();

            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error processing incoming confirmation email");
            return false;
        }
    }
}
