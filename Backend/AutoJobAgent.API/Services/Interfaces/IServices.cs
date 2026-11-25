using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Domain.Entities;

namespace AutoJobAgent.Application.Interfaces;

public interface IFileStorageService
{
    Task<string> SaveFileAsync(byte[] content, string fileName, CancellationToken ct = default);
    Task<string> SaveUserResumeFileAsync(Guid userId, Guid resumeId, byte[] content, string fileName, CancellationToken ct = default);
    Task<byte[]> GetFileAsync(string filePath, CancellationToken ct = default);
    Task DeleteFileAsync(string filePath, CancellationToken ct = default);
}

public interface IJobSourceConnector
{
    string SourceName { get; }
    Task<List<Job>> FetchJobsAsync(JobPreference preference, List<Location> locations, List<Skill> skills, CancellationToken ct = default);
}

public interface IDuplicateDetectionService
{
    Task<bool> IsDuplicateJobAsync(Job candidateJob, CancellationToken ct = default);
    Task<bool> HasUserAppliedAsync(Guid userProfileId, Guid jobId, CancellationToken ct = default);
}

public interface IJobMatchingService
{
    Task<JobMatchResponse> MatchJobAsync(UserProfile profile, Job job, CancellationToken ct = default);
}
