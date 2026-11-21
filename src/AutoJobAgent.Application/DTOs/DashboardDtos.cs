namespace AutoJobAgent.Application.DTOs;

public record DashboardSummaryDto(
    int TotalJobsFound,
    int MatchedJobs,
    int TotalApplications,
    int ApplicationsToday,
    int PendingApplications,
    int ActionRequired,
    int Interviews,
    int Rejected,
    int Offers
);

public record SourceStatsDto(
    Dictionary<string, int> Sources
);

public record LocationStatsDto(
    Dictionary<string, int> Locations
);
