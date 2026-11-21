using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.Services;

public class DuplicateDetectionService : IDuplicateDetectionService
{
    private readonly ApplicationDbContext _dbContext;
    private readonly ILogger<DuplicateDetectionService> _logger;

    public DuplicateDetectionService(ApplicationDbContext dbContext, ILogger<DuplicateDetectionService> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task<bool> IsDuplicateJobAsync(Job candidateJob, CancellationToken ct = default)
    {
        // 1. Check ExternalJobId + SourceId
        bool existsExternalId = await _dbContext.Jobs.AnyAsync(
            j => j.ExternalJobId == candidateJob.ExternalJobId && j.SourceId == candidateJob.SourceId, ct);
        if (existsExternalId) return true;

        // 2. Check exact Job URL match
        if (!string.IsNullOrWhiteSpace(candidateJob.JobUrl))
        {
            bool existsUrl = await _dbContext.Jobs.AnyAsync(j => j.JobUrl == candidateJob.JobUrl, ct);
            if (existsUrl) return true;
        }

        // 3. Check Company + Job Title + Location similarity
        bool existsSimilar = await _dbContext.Jobs.AnyAsync(
            j => j.CompanyId == candidateJob.CompanyId &&
                 j.JobTitle.ToLower() == candidateJob.JobTitle.ToLower() &&
                 j.Location.ToLower() == candidateJob.Location.ToLower(), ct);
        if (existsSimilar) return true;

        return false;
    }

    public async Task<bool> HasUserAppliedAsync(Guid userProfileId, Guid jobId, CancellationToken ct = default)
    {
        return await _dbContext.Applications.AnyAsync(
            a => a.UserProfileId == userProfileId && a.JobId == jobId, ct);
    }
}
