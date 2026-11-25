using AutoJobAgent.Application.DTOs.Salary;

namespace AutoJobAgent.Application.Interfaces;

public interface ISalaryService
{
    Task<SalaryDashboardSummaryDto> GetDashboardSummaryAsync(string? userId = null, CancellationToken ct = default);
    Task<ExpectedSalaryCalculationResult> CalculateExpectedSalaryAsync(ExpectedSalaryCalculationRequest request, CancellationToken ct = default);
    Task<List<MarketSalaryComparisonDto>> GetMarketSalaryComparisonsAsync(MarketSalaryQuery query, CancellationToken ct = default);
    Task<List<CompanySalaryRecordDto>> GetCompanySalariesAsync(string? company = null, string? role = null, string? location = null, CancellationToken ct = default);
    Task<AiSalaryNegotiationResult> GenerateNegotiationStrategyAsync(string userId, AiSalaryNegotiationRequest request, CancellationToken ct = default);
    SalaryBreakdownResult CalculateSalaryBreakdown(SalaryBreakdownRequest request);
    Task<UserSalaryProfileDto?> GetUserSalaryProfileAsync(string userId, CancellationToken ct = default);
    Task<UserSalaryProfileDto> SaveUserSalaryProfileAsync(string userId, UserSalaryProfileDto dto, CancellationToken ct = default);
}

