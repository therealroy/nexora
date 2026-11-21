namespace AutoJobAgent.Application.DTOs.Salary;

public class SalaryDashboardSummaryDto
{
    public decimal ExpectedSalary { get; set; }
    public decimal? CurrentSalary { get; set; }
    public decimal MarketAverageSalary { get; set; }
    public decimal HighestMarketSalary { get; set; }
    public decimal LowestMarketSalary { get; set; }
    public decimal SalaryGrowthPotentialPercent { get; set; }
    public string Currency { get; set; } = "INR";
    public List<TopRoleSalaryDto> TopRoles { get; set; } = new();
    public List<TopCompanySalaryDto> TopCompanies { get; set; } = new();
    public List<ExperienceProgressionDto> ExperienceGrowthLadders { get; set; } = new();
}

public class TopRoleSalaryDto
{
    public string RoleTitle { get; set; } = string.Empty;
    public decimal AverageSalary { get; set; }
    public decimal MaxSalary { get; set; }
    public string ExperienceRange { get; set; } = string.Empty;
}

public class TopCompanySalaryDto
{
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyTier { get; set; } = string.Empty;
    public decimal AverageSalary { get; set; }
    public decimal MaxSalary { get; set; }
    public int SampleCount { get; set; }
}

public class ExperienceProgressionDto
{
    public string Level { get; set; } = string.Empty;
    public string ExperienceRange { get; set; } = string.Empty;
    public decimal MedianSalary { get; set; }
    public decimal TopTierSalary { get; set; }
}

public class ExpectedSalaryCalculationRequest
{
    public string CurrentRole { get; set; } = string.Empty;
    public string TargetRole { get; set; } = string.Empty;
    public decimal TotalExperienceYears { get; set; } = 3;
    public decimal? CurrentCtc { get; set; }
    public decimal? CurrentInHand { get; set; }
    public decimal? ExpectedCtc { get; set; }
    public string PreferredLocation { get; set; } = "Bengaluru";
    public string TechnicalSkills { get; set; } = string.Empty;
    public string Industry { get; set; } = "Product & SaaS";
    public string EmploymentType { get; set; } = "Full-Time";
}

public class ExpectedSalaryCalculationResult
{
    public decimal RecommendedExpectedSalary { get; set; }
    public decimal MinimumAcceptableSalary { get; set; }
    public decimal AverageMarketSalary { get; set; }
    public decimal MaximumPotentialSalary { get; set; }
    public decimal EstimatedSalaryHikePercentage { get; set; }
    public string Explanation { get; set; } = string.Empty;
    public List<SalaryCalculationFactorDto> Factors { get; set; } = new();
}

public class SalaryCalculationFactorDto
{
    public string FactorName { get; set; } = string.Empty;
    public string ImpactDescription { get; set; } = string.Empty;
    public string ValueFormatted { get; set; } = string.Empty;
}

public class MarketSalaryQuery
{
    public string? Role { get; set; }
    public string? ExperienceLevel { get; set; }
    public string? Location { get; set; }
    public string? Industry { get; set; }
    public string? Skills { get; set; }
}

public class MarketSalaryComparisonDto
{
    public Guid Id { get; set; }
    public string RoleTitle { get; set; } = string.Empty;
    public string ExperienceRange { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string Industry { get; set; } = string.Empty;
    public string TechSkills { get; set; } = string.Empty;
    public decimal MinSalary { get; set; }
    public decimal AverageSalary { get; set; }
    public decimal MedianSalary { get; set; }
    public decimal MaxSalary { get; set; }
    public decimal Percentile25 { get; set; }
    public decimal Percentile75 { get; set; }
    public decimal Percentile90 { get; set; }
    public int SampleSize { get; set; }
    public string DataSource { get; set; } = string.Empty;
    public DateTime LastUpdated { get; set; }
}

public class CompanySalaryRecordDto
{
    public Guid Id { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyTier { get; set; } = string.Empty;
    public string RoleTitle { get; set; } = string.Empty;
    public string ExperienceRange { get; set; } = string.Empty;
    public decimal MinSalary { get; set; }
    public decimal AverageSalary { get; set; }
    public decimal MaxSalary { get; set; }
    public string Location { get; set; } = string.Empty;
    public int SampleSize { get; set; }
    public string DataSource { get; set; } = string.Empty;
    public bool IsVerified { get; set; }
    public DateTime LastUpdated { get; set; }
}

public class AiSalaryNegotiationRequest
{
    public decimal OfferedCtc { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string JobRole { get; set; } = string.Empty;
    public decimal? CurrentCtc { get; set; }
    public decimal ExpectedCtc { get; set; }
    public decimal YearsOfExperience { get; set; }
    public string? Skills { get; set; }
    public string? CompetingOffers { get; set; }
    public string PreferredTone { get; set; } = "Confident"; // Professional, Confident, Polite, Assertive
}

public class AiSalaryNegotiationResult
{
    public decimal OfferedCtc { get; set; }
    public decimal RecommendedCounterOffer { get; set; }
    public decimal NegotiationRangeMin { get; set; }
    public decimal NegotiationRangeMax { get; set; }
    public decimal MinimumAcceptablePackage { get; set; }
    public decimal SuggestedSalaryHikePercentage { get; set; }
    public string PersonalizedStrategy { get; set; } = string.Empty;
    public List<string> SupportingReasons { get; set; } = new();
    public List<EmployerObjectionDto> EmployerObjections { get; set; } = new();
    public NegotiationMessagesDto Messages { get; set; } = new();
    public string SelectedTone { get; set; } = "Confident";
}

public class EmployerObjectionDto
{
    public string Objection { get; set; } = string.Empty;
    public string RecommendedResponse { get; set; } = string.Empty;
}

public class NegotiationMessagesDto
{
    public string Email { get; set; } = string.Empty;
    public string LinkedIn { get; set; } = string.Empty;
    public string WhatsApp { get; set; } = string.Empty;
    public string HrDiscussionScript { get; set; } = string.Empty;
}

public class SalaryBreakdownRequest
{
    public decimal AnnualCtc { get; set; } = 1200000m;
    public bool IsMetroCity { get; set; } = true;
    public bool CapProvidentFund { get; set; } = false;
    public string TaxRegime { get; set; } = "New"; // New or Old
}

public class SalaryBreakdownResult
{
    public decimal AnnualCtc { get; set; }
    public decimal MonthlyGrossSalary { get; set; }
    public decimal EstimatedMonthlyInHand { get; set; }
    public decimal AnnualInHand { get; set; }

    public decimal BasicSalaryAnnual { get; set; }
    public decimal BasicSalaryMonthly { get; set; }

    public decimal HraAnnual { get; set; }
    public decimal HraMonthly { get; set; }

    public decimal SpecialAllowanceAnnual { get; set; }
    public decimal SpecialAllowanceMonthly { get; set; }

    public decimal EmployeePfAnnual { get; set; }
    public decimal EmployeePfMonthly { get; set; }

    public decimal EmployerPfAnnual { get; set; }
    public decimal EmployerPfMonthly { get; set; }

    public decimal GratuityAnnual { get; set; }

    public decimal ProfessionalTaxAnnual { get; set; }
    public decimal ProfessionalTaxMonthly { get; set; }

    public decimal IncomeTaxAnnual { get; set; }
    public decimal IncomeTaxMonthly { get; set; }

    public decimal EffectiveTaxRatePercent { get; set; }
    public string SelectedTaxRegime { get; set; } = "New";
    public TaxRegimeComparisonDto TaxRegimeComparison { get; set; } = new();

    public string Disclaimer { get; set; } = "Estimates based on Indian Income Tax FY 2024-25/2025-26 rules and standard corporate pay structures. Actual in-hand may vary based on exact employer benefits and exemptions.";
}

public class TaxRegimeComparisonDto
{
    public decimal NewRegimeTaxAnnual { get; set; }
    public decimal OldRegimeTaxAnnual { get; set; }
    public decimal AnnualSavings { get; set; }
    public string RecommendedRegime { get; set; } = "New";
    public string AdviceNote { get; set; } = string.Empty;
}

public class UserSalaryProfileDto
{
    public string UserId { get; set; } = string.Empty;
    public string CurrentRole { get; set; } = string.Empty;
    public string TargetRole { get; set; } = string.Empty;
    public decimal TotalExperienceYears { get; set; }
    public decimal? CurrentCtc { get; set; }
    public decimal? CurrentInHand { get; set; }
    public decimal? ExpectedCtc { get; set; }
    public string? PreferredLocation { get; set; }
    public string? TechnicalSkills { get; set; }
    public string? Industry { get; set; }
    public string? EmploymentType { get; set; }
    public DateTime? LastUpdated { get; set; }
}

