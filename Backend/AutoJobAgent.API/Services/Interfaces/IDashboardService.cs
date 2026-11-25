using AutoJobAgent.Application.DTOs.Dashboard;

namespace AutoJobAgent.Application.Interfaces;

public interface IDashboardService
{
    Task<DashboardResponse?> GetSummaryAsync(Guid userProfileId, CancellationToken ct = default);
}
