using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class SalaryBenchmark : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string RoleTitle { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string ExperienceRange { get; set; } = "2-5 Years";

    public int MinExperienceYears { get; set; } = 2;
    public int MaxExperienceYears { get; set; } = 5;

    [Required]
    [MaxLength(100)]
    public string Location { get; set; } = "Bengaluru";

    [Required]
    [MaxLength(100)]
    public string Industry { get; set; } = "Product & SaaS";

    [MaxLength(250)]
    public string TechSkills { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal MinSalaryInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal MedianSalaryInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal AverageSalaryInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal MaxSalaryInInr { get; set; }

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";

    public int SampleSize { get; set; } = 150;

    [MaxLength(150)]
    public string DataSource { get; set; } = "NEXORA Verified Salary Intelligence";

    public bool IsActive { get; set; } = true;
}

public class CompanySalaryRecord : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;

    [MaxLength(50)]
    public string CompanyTier { get; set; } = "Tier 1 IT Services";

    [Required]
    [MaxLength(150)]
    public string RoleTitle { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string ExperienceRange { get; set; } = "3-5 Years";

    public int MinExperienceYears { get; set; } = 3;
    public int MaxExperienceYears { get; set; } = 5;

    [Column(TypeName = "decimal(18,2)")]
    public decimal MinSalaryInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal AverageSalaryInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal MaxSalaryInInr { get; set; }

    [MaxLength(100)]
    public string Location { get; set; } = "Pan-India";

    public int SampleSize { get; set; } = 85;

    [MaxLength(150)]
    public string DataSource { get; set; } = "Employee Verified / Placement Ledger";

    public bool IsVerified { get; set; } = true;

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";
}

public class UserSalaryProfile : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string UserId { get; set; } = string.Empty;

    [MaxLength(150)]
    public string CurrentRole { get; set; } = string.Empty;

    [MaxLength(150)]
    public string TargetRole { get; set; } = string.Empty;

    [Column(TypeName = "decimal(5,2)")]
    public decimal TotalExperienceYears { get; set; } = 3.0m;

    [Column(TypeName = "decimal(18,2)")]
    public decimal? CurrentCtcInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal? CurrentInHandInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal? ExpectedCtcInInr { get; set; }

    [MaxLength(100)]
    public string? PreferredLocation { get; set; } = "Bengaluru";

    [MaxLength(300)]
    public string? TechnicalSkills { get; set; }

    [MaxLength(100)]
    public string? Industry { get; set; } = "Product & SaaS";

    [MaxLength(50)]
    public string? EmploymentType { get; set; } = "Full-Time";
}

public class SalaryNegotiationSession : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string JobRole { get; set; } = string.Empty;

    [Column(TypeName = "decimal(18,2)")]
    public decimal OfferedCtcInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal? CurrentCtcInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal ExpectedCtcInInr { get; set; }

    [Column(TypeName = "decimal(5,2)")]
    public decimal ExperienceYears { get; set; }

    [MaxLength(300)]
    public string? KeySkills { get; set; }

    [MaxLength(300)]
    public string? CompetingOffers { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal RecommendedCounterOfferInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal NegotiationRangeMinInInr { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal NegotiationRangeMaxInInr { get; set; }

    [Column(TypeName = "decimal(5,2)")]
    public decimal SuggestedHikePercentage { get; set; }

    public string? StrategyNotes { get; set; }

    public string? ObjectionRebuttalsJson { get; set; }

    public string? GeneratedMessagesJson { get; set; }

    [MaxLength(50)]
    public string SelectedTone { get; set; } = "Confident";
}

