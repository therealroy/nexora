using AutoJobAgent.Application.DTOs.Admin;

namespace AutoJobAgent.Application.Interfaces;

public interface IJobApiSyncService
{
    Task<SyncJobSourceResponse> SyncSourceAsync(Guid sourceId, CancellationToken ct = default);
    Task<List<SyncJobSourceResponse>> SyncAllSourcesAsync(CancellationToken ct = default);
    Task<TestJobSourceResponse> TestConnectionAsync(Guid sourceId, CancellationToken ct = default);
    Task<bool> ConfigureCredentialsAsync(Guid sourceId, ConfigureJobSourceCredentialsRequest request, CancellationToken ct = default);
    Task<AdminJobSourceJobsResponse> GetSourceJobsAsync(Guid sourceId, int page = 1, int pageSize = 20, CancellationToken ct = default);
}

