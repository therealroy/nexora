using AutoJobAgent.Application.DTOs.CareerRoadmap;

namespace AutoJobAgent.Application.Interfaces;

public interface ICareerRoadmapService
{
    Task<CareerRoadmapDto> GenerateRoadmapAsync(string userId, CareerAssessmentRequest request, CancellationToken ct = default);
    Task<CareerRoadmapSummaryDto> GetUserRoadmapSummaryAsync(string userId, CancellationToken ct = default);
    Task<CareerRoadmapDto?> GetActiveRoadmapAsync(string userId, CancellationToken ct = default);
    Task<List<CareerRoadmapDto>> GetUserRoadmapsAsync(string userId, CancellationToken ct = default);
    Task<CareerRoadmapDto?> GetRoadmapByIdAsync(Guid roadmapId, string userId, CancellationToken ct = default);
    Task<CareerRoadmapDto> ToggleTaskAsync(Guid roadmapId, string userId, ToggleRoadmapTaskRequest request, CancellationToken ct = default);
    Task<bool> SetActiveRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default);
    Task<bool> DeleteRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default);
    Task<List<string>> GetSuggestedTargetRolesAsync(CancellationToken ct = default);
    Task<List<RoadmapJobRecommendationDto>> GetMatchingJobsForRoadmapAsync(Guid roadmapId, string userId, CancellationToken ct = default);
}

