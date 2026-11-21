using System.Text.Json;
using AutoJobAgent.Application.DTOs.Salary;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AutoJobAgent.Infrastructure.Services;

public class SalaryService : ISalaryService
{
    private readonly ApplicationDbContext _db;
    private readonly ILogger<SalaryService> _logger;

    public SalaryService(ApplicationDbContext db, ILogger<SalaryService> logger)
    {
        _db = db;
        _logger = logger;
    }

    public async Task<SalaryDashboardSummaryDto> GetDashboardSummaryAsync(string? userId = null, CancellationToken ct = default)
    {
        // 1. Resolve user profile if available
        UserSalaryProfile? userProfile = null;
        if (!string.IsNullOrWhiteSpace(userId))
        {
            userProfile = await _db.UserSalaryProfiles
                .FirstOrDefaultAsync(u => u.UserId == userId, ct);
        }

        // 2. Fetch baseline benchmarks
        var benchmarks = await _db.SalaryBenchmarks
            .Where(b => b.IsActive)
            .ToListAsync(ct);

        decimal expectedSalary = userProfile?.ExpectedCtcInInr ?? 1800000m;
        decimal? currentSalary = userProfile?.CurrentCtcInInr;

        decimal marketAvg = benchmarks.Count > 0
            ? Math.Round(benchmarks.Average(b => b.AverageSalaryInInr), 0)
            : 1550000m;

        decimal highestMarket = benchmarks.Count > 0
            ? benchmarks.Max(b => b.MaxSalaryInInr)
            : 4800000m;

        decimal lowestMarket = benchmarks.Count > 0
            ? benchmarks.Min(b => b.MinSalaryInInr)
            : 450000m;

        decimal growthPotential = 38.5m;
        if (currentSalary.HasValue && currentSalary.Value > 0)
        {
            growthPotential = Math.Round(((expectedSalary - currentSalary.Value) / currentSalary.Value) * 100m, 1);
            if (growthPotential < 15m) growthPotential = 28.0m;
        }

        // Top Paying Roles
        var topRoles = benchmarks
            .GroupBy(b => b.RoleTitle)
            .Select(g => new TopRoleSalaryDto
            {
                RoleTitle = g.Key,
                AverageSalary = Math.Round(g.Average(x => x.AverageSalaryInInr), 0),
                MaxSalary = g.Max(x => x.MaxSalaryInInr),
                ExperienceRange = g.OrderByDescending(x => x.MaxExperienceYears).First().ExperienceRange
            })
            .OrderByDescending(x => x.AverageSalary)
            .Take(5)
            .ToList();

        // Top Paying Companies
        var companies = await _db.CompanySalaryRecords.ToListAsync(ct);
        var topCompanies = companies
            .GroupBy(c => c.CompanyName)
            .Select(g => new TopCompanySalaryDto
            {
                CompanyName = g.Key,
                CompanyTier = g.First().CompanyTier,
                AverageSalary = Math.Round(g.Average(x => x.AverageSalaryInInr), 0),
                MaxSalary = g.Max(x => x.MaxSalaryInInr),
                SampleCount = g.Sum(x => x.SampleSize)
            })
            .OrderByDescending(x => x.AverageSalary)
            .Take(6)
            .ToList();

        // Experience Ladders
        var experienceLadders = new List<ExperienceProgressionDto>
        {
            new() { Level = "Entry-Level / Fresher", ExperienceRange = "0-2 Years", MedianSalary = 650000m, TopTierSalary = 1600000m },
            new() { Level = "Mid-Level Professional", ExperienceRange = "2-5 Years", MedianSalary = 1350000m, TopTierSalary = 2800000m },
            new() { Level = "Senior Engineer / Specialist", ExperienceRange = "5-8 Years", MedianSalary = 2200000m, TopTierSalary = 4500000m },
            new() { Level = "Staff / Lead Engineer", ExperienceRange = "8-12 Years", MedianSalary = 3400000m, TopTierSalary = 6500000m },
            new() { Level = "Principal / Architect / Director", ExperienceRange = "12+ Years", MedianSalary = 5200000m, TopTierSalary = 9500000m }
        };

        return new SalaryDashboardSummaryDto
        {
            ExpectedSalary = expectedSalary,
            CurrentSalary = currentSalary,
            MarketAverageSalary = marketAvg,
            HighestMarketSalary = highestMarket,
            LowestMarketSalary = lowestMarket,
            SalaryGrowthPotentialPercent = growthPotential,
            Currency = "INR",
            TopRoles = topRoles,
            TopCompanies = topCompanies,
            ExperienceGrowthLadders = experienceLadders
        };
    }

    public async Task<ExpectedSalaryCalculationResult> CalculateExpectedSalaryAsync(ExpectedSalaryCalculationRequest request, CancellationToken ct = default)
    {
        var targetRole = string.IsNullOrWhiteSpace(request.TargetRole) ? request.CurrentRole : request.TargetRole;
        if (string.IsNullOrWhiteSpace(targetRole)) targetRole = "Full Stack Developer";

        var exp = request.TotalExperienceYears <= 0 ? 3m : request.TotalExperienceYears;

        // Base baseline for target role
        var matchedBenchmark = await _db.SalaryBenchmarks
            .Where(b => b.RoleTitle.Contains(targetRole) || targetRole.Contains(b.RoleTitle))
            .OrderBy(b => Math.Abs(b.MinExperienceYears - (int)exp))
            .FirstOrDefaultAsync(ct);

        decimal baseMin = matchedBenchmark?.MinSalaryInInr ?? (350000m + exp * 180000m);
        decimal baseMedian = matchedBenchmark?.MedianSalaryInInr ?? (550000m + exp * 260000m);
        decimal baseMax = matchedBenchmark?.MaxSalaryInInr ?? (850000m + exp * 450000m);

        // Location Multiplier
        decimal locationMultiplier = 1.0m;
        var loc = (request.PreferredLocation ?? "").ToLowerInvariant();
        if (loc.Contains("bengaluru") || loc.Contains("bangalore")) locationMultiplier = 1.15m;
        else if (loc.Contains("hyderabad")) locationMultiplier = 1.08m;
        else if (loc.Contains("mumbai")) locationMultiplier = 1.10m;
        else if (loc.Contains("delhi") || loc.Contains("gurugram") || loc.Contains("noida")) locationMultiplier = 1.07m;
        else if (loc.Contains("pune")) locationMultiplier = 1.03m;
        else if (loc.Contains("chennai")) locationMultiplier = 1.02m;
        else if (loc.Contains("remote")) locationMultiplier = 1.05m;
        else locationMultiplier = 0.92m;

        // Industry Multiplier
        decimal industryMultiplier = 1.0m;
        var ind = (request.Industry ?? "").ToLowerInvariant();
        if (ind.Contains("product") || ind.Contains("saas")) industryMultiplier = 1.25m;
        else if (ind.Contains("fintech") || ind.Contains("banking") || ind.Contains("quant")) industryMultiplier = 1.22m;
        else if (ind.Contains("e-commerce")) industryMultiplier = 1.15m;
        else if (ind.Contains("ai") || ind.Contains("deep tech")) industryMultiplier = 1.30m;
        else if (ind.Contains("consulting") || ind.Contains("it services")) industryMultiplier = 0.95m;

        // Skill Scarcity Bonus
        decimal skillBonus = 0m;
        var skills = (request.TechnicalSkills ?? "").ToLowerInvariant();
        if (skills.Contains("ai") || skills.Contains("llm") || skills.Contains("langchain") || skills.Contains("pytorch") || skills.Contains("rag"))
            skillBonus += 0.20m;
        if (skills.Contains("kubernetes") || skills.Contains("devops") || skills.Contains("aws") || skills.Contains("terraform"))
            skillBonus += 0.12m;
        if (skills.Contains("distributed") || skills.Contains("microservices") || skills.Contains("kafka") || skills.Contains("system design"))
            skillBonus += 0.10m;
        if (skills.Contains("golang") || skills.Contains("rust") || skills.Contains("next.js") || skills.Contains("react"))
            skillBonus += 0.08m;

        decimal totalSkillMultiplier = 1.0m + Math.Min(skillBonus, 0.40m);

        // Combined adjusted market numbers
        decimal adjMin = Math.Round(baseMin * locationMultiplier * industryMultiplier * totalSkillMultiplier, 0);
        decimal adjMedian = Math.Round(baseMedian * locationMultiplier * industryMultiplier * totalSkillMultiplier, 0);
        decimal adjMax = Math.Round(baseMax * locationMultiplier * industryMultiplier * totalSkillMultiplier, 0);

        // Recommended expected salary
        decimal recommendedSalary;
        decimal hikePercentage;

        if (request.CurrentCtc.HasValue && request.CurrentCtc.Value > 0)
        {
            decimal current = request.CurrentCtc.Value;
            // Market standard hike for skilled lateral hire is 30% - 45%
            decimal standardHikeSalary = Math.Round(current * 1.35m, 0);
            recommendedSalary = Math.Max(standardHikeSalary, adjMedian);
            hikePercentage = Math.Round(((recommendedSalary - current) / current) * 100m, 1);
        }
        else
        {
            recommendedSalary = adjMedian;
            hikePercentage = 35.0m;
        }

        decimal minAcceptable = Math.Round(recommendedSalary * 0.88m, 0);

        var factors = new List<SalaryCalculationFactorDto>
        {
            new() { FactorName = "Role & Seniority Benchmark", ImpactDescription = $"{targetRole} with {exp:F1} years experience baseline", ValueFormatted = $"₹{baseMedian / 100000m:F1} LPA" },
            new() { FactorName = "Location Cost-of-Living Factor", ImpactDescription = $"{request.PreferredLocation} regional tech multiplier", ValueFormatted = $"{((locationMultiplier - 1.0m) * 100m):+0.0;-0.0}%" },
            new() { FactorName = "Industry Tier Index", ImpactDescription = $"{request.Industry} compensation band adjustment", ValueFormatted = $"{((industryMultiplier - 1.0m) * 100m):+0.0;-0.0}%" },
            new() { FactorName = "High-Demand Skill Premium", ImpactDescription = $"Market scarcity premium for verified tech stack", ValueFormatted = $"+{skillBonus * 100m:F0}%" },
        };

        var explanation = $"Based on analysis of {exp:F1} years of experience in {targetRole}, located in {request.PreferredLocation} within the {request.Industry} sector. " +
            $"Top tech competencies add a +{skillBonus * 100m:F0}% market premium over traditional IT service baselines. A target compensation of ₹{recommendedSalary / 100000m:F2} LPA ({hikePercentage:+0.0}% hike) places you in the competitive 65th-75th percentile of active hiring offers.";

        return new ExpectedSalaryCalculationResult
        {
            RecommendedExpectedSalary = recommendedSalary,
            MinimumAcceptableSalary = minAcceptable,
            AverageMarketSalary = adjMedian,
            MaximumPotentialSalary = adjMax,
            EstimatedSalaryHikePercentage = hikePercentage,
            Explanation = explanation,
            Factors = factors
        };
    }

    public async Task<List<MarketSalaryComparisonDto>> GetMarketSalaryComparisonsAsync(MarketSalaryQuery query, CancellationToken ct = default)
    {
        var q = _db.SalaryBenchmarks.Where(b => b.IsActive);

        if (!string.IsNullOrWhiteSpace(query.Role))
        {
            var role = query.Role.Trim();
            q = q.Where(b => b.RoleTitle.Contains(role));
        }

        if (!string.IsNullOrWhiteSpace(query.Location))
        {
            var loc = query.Location.Trim();
            q = q.Where(b => b.Location.Contains(loc));
        }

        if (!string.IsNullOrWhiteSpace(query.Industry))
        {
            var ind = query.Industry.Trim();
            q = q.Where(b => b.Industry.Contains(ind));
        }

        if (!string.IsNullOrWhiteSpace(query.ExperienceLevel))
        {
            var exp = query.ExperienceLevel.Trim();
            q = q.Where(b => b.ExperienceRange.Contains(exp));
        }

        var list = await q.OrderByDescending(b => b.AverageSalaryInInr).ToListAsync(ct);

        return list.Select(b => new MarketSalaryComparisonDto
        {
            Id = b.Id,
            RoleTitle = b.RoleTitle,
            ExperienceRange = b.ExperienceRange,
            Location = b.Location,
            Industry = b.Industry,
            TechSkills = b.TechSkills,
            MinSalary = b.MinSalaryInInr,
            AverageSalary = b.AverageSalaryInInr,
            MedianSalary = b.MedianSalaryInInr,
            MaxSalary = b.MaxSalaryInInr,
            Percentile25 = Math.Round(b.MinSalaryInInr + (b.MedianSalaryInInr - b.MinSalaryInInr) * 0.45m, 0),
            Percentile75 = Math.Round(b.MedianSalaryInInr + (b.MaxSalaryInInr - b.MedianSalaryInInr) * 0.55m, 0),
            Percentile90 = Math.Round(b.MedianSalaryInInr + (b.MaxSalaryInInr - b.MedianSalaryInInr) * 0.85m, 0),
            SampleSize = b.SampleSize,
            DataSource = b.DataSource,
            LastUpdated = b.UpdatedAt ?? b.CreatedAt
        }).ToList();
    }

    public async Task<List<CompanySalaryRecordDto>> GetCompanySalariesAsync(string? company = null, string? role = null, string? location = null, CancellationToken ct = default)
    {
        var q = _db.CompanySalaryRecords.AsQueryable();

        if (!string.IsNullOrWhiteSpace(company))
        {
            var c = company.Trim();
            q = q.Where(x => x.CompanyName.Contains(c));
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var r = role.Trim();
            q = q.Where(x => x.RoleTitle.Contains(r));
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            var loc = location.Trim();
            q = q.Where(x => x.Location.Contains(loc));
        }

        var list = await q.OrderByDescending(x => x.AverageSalaryInInr).ToListAsync(ct);

        return list.Select(c => new CompanySalaryRecordDto
        {
            Id = c.Id,
            CompanyName = c.CompanyName,
            CompanyTier = c.CompanyTier,
            RoleTitle = c.RoleTitle,
            ExperienceRange = c.ExperienceRange,
            MinSalary = c.MinSalaryInInr,
            AverageSalary = c.AverageSalaryInInr,
            MaxSalary = c.MaxSalaryInInr,
            Location = c.Location,
            SampleSize = c.SampleSize,
            DataSource = c.DataSource,
            IsVerified = c.IsVerified,
            LastUpdated = c.UpdatedAt ?? c.CreatedAt
        }).ToList();
    }

    public async Task<AiSalaryNegotiationResult> GenerateNegotiationStrategyAsync(string userId, AiSalaryNegotiationRequest request, CancellationToken ct = default)
    {
        decimal offered = request.OfferedCtc;
        decimal exp = request.YearsOfExperience <= 0 ? 3m : request.YearsOfExperience;
        decimal expected = request.ExpectedCtc > 0 ? request.ExpectedCtc : Math.Round(offered * 1.25m, 0);

        // Counter offer logic: Target 10% to 18% higher than offer, anchored around expected
        decimal counterOffer = Math.Max(expected, Math.Round(offered * 1.15m, 0));
        decimal rangeMin = Math.Round(offered * 1.05m, 0); // Walk-away floor
        decimal rangeMax = Math.Round(counterOffer * 1.08m, 0); // Stretch aspiration

        decimal suggestedHike = 0m;
        if (request.CurrentCtc.HasValue && request.CurrentCtc.Value > 0)
        {
            suggestedHike = Math.Round(((counterOffer - request.CurrentCtc.Value) / request.CurrentCtc.Value) * 100m, 1);
        }
        else
        {
            suggestedHike = Math.Round(((counterOffer - offered) / offered) * 100m, 1);
        }

        // Supporting reasons
        var reasons = new List<string>
        {
            $"Market benchmark for {request.JobRole} with {exp:F1} years experience in competitive firms currently trends between ₹{rangeMin / 100000m:F1}L – ₹{rangeMax / 100000m:F1}L.",
            $"Core competency in {request.Skills ?? "Modern Architecture & Full-Stack Development"} minimizes ramp-up time to near zero, providing immediate Day-1 velocity.",
            string.IsNullOrWhiteSpace(request.CompetingOffers)
                ? "Demonstrated cross-functional technical leadership and business impact in previous production deliveries."
                : $"Parallel evaluation in late-stage hiring rounds with competing offers ({request.CompetingOffers}) confirms strong current market valuation.",
            "Prepared to commit immediately and drive team roadmaps upon alignment on standard market parity."
        };

        // Objections & Counter-rebuttals
        var objections = new List<EmployerObjectionDto>
        {
            new()
            {
                Objection = "This request is at the absolute top of our salary band for this grade.",
                RecommendedResponse = $"I completely respect grade budget parameters. Given my track record in {(request.Skills ?? "end-to-end architecture")}, I will be performing at the senior threshold of this grade from Day 1. If base compensation is strictly capped at ₹{offered / 100000m:F1}L, could we bridge the gap via a joining bonus or an accelerated 6-month performance review cycle?"
            },
            new()
            {
                Objection = "Our corporate policy strictly caps compensation hikes at 20-25% over your previous CTC.",
                RecommendedResponse = $"I understand internal HR guidelines; however, compensation should reflect the market value of the responsibilities and the direct business impact of the {request.JobRole} role, rather than my past baseline. My skills and market offers align with ₹{counterOffer / 100000m:F1}L."
            },
            new()
            {
                Objection = "We provide substantial ESOPs / variable bonuses which make the total package much higher.",
                RecommendedResponse = $"I am very enthusiastic about the long-term equity upside. However, fixed base pay provides day-to-day stability. If we can reach ₹{counterOffer / 100000m:F1}L in fixed CTC, I am eager to formally sign and conclude all ongoing discussions today."
            },
            new()
            {
                Objection = "We have multiple candidates interviewed and cannot hold this offer open indefinitely.",
                RecommendedResponse = $"I appreciate your transparency and respect your hiring timeline. {request.CompanyName} remains my number one choice for this next career chapter. Aligning on ₹{counterOffer / 100000m:F1}L allows me to sign the offer letter immediately and withdraw from all other interview processes."
            }
        };

        // Channel message drafts in chosen tone
        string tone = string.IsNullOrWhiteSpace(request.PreferredTone) ? "Confident" : request.PreferredTone;
        var messages = GenerateNegotiationMessages(request.CompanyName, request.JobRole, offered, counterOffer, request.Skills, request.CompetingOffers, tone);

        // Personalized Strategy
        string strategy = $"Strategic Playbook for {request.CompanyName}: " +
            $"Anchor on value delivery and quick closure. You are positioned to counter at ₹{counterOffer / 100000m:F2} LPA ({suggestedHike:+0.0}% hike). " +
            $"Emphasize enthusiasm for the {request.JobRole} mission while maintaining a firm walk-away boundary of ₹{rangeMin / 100000m:F2} LPA. " +
            $"If the hiring team hesitates on fixed base CTC, immediately introduce variable flex points: sign-on bonus, retention milestone, or remote work perks.";

        // Save session in DB
        var session = new SalaryNegotiationSession
        {
            UserId = userId,
            CompanyName = request.CompanyName,
            JobRole = request.JobRole,
            OfferedCtcInInr = offered,
            CurrentCtcInInr = request.CurrentCtc,
            ExpectedCtcInInr = expected,
            ExperienceYears = exp,
            KeySkills = request.Skills,
            CompetingOffers = request.CompetingOffers,
            RecommendedCounterOfferInInr = counterOffer,
            NegotiationRangeMinInInr = rangeMin,
            NegotiationRangeMaxInInr = rangeMax,
            SuggestedHikePercentage = suggestedHike,
            StrategyNotes = strategy,
            ObjectionRebuttalsJson = JsonSerializer.Serialize(objections),
            GeneratedMessagesJson = JsonSerializer.Serialize(messages),
            SelectedTone = tone
        };

        _db.SalaryNegotiationSessions.Add(session);
        await _db.SaveChangesAsync(ct);

        return new AiSalaryNegotiationResult
        {
            OfferedCtc = offered,
            RecommendedCounterOffer = counterOffer,
            NegotiationRangeMin = rangeMin,
            NegotiationRangeMax = rangeMax,
            MinimumAcceptablePackage = rangeMin,
            SuggestedSalaryHikePercentage = suggestedHike,
            PersonalizedStrategy = strategy,
            SupportingReasons = reasons,
            EmployerObjections = objections,
            Messages = messages,
            SelectedTone = tone
        };
    }

    private NegotiationMessagesDto GenerateNegotiationMessages(string company, string role, decimal offered, decimal counter, string? skills, string? competing, string tone)
    {
        string ctcOfferLpa = $"{offered / 100000m:F2} LPA";
        string ctcCounterLpa = $"{counter / 100000m:F2} LPA";
        string tech = string.IsNullOrWhiteSpace(skills) ? "technical requirements" : skills;

        string email;
        string linkedin;
        string whatsapp;
        string script;

        if (tone.Equals("Assertive", StringComparison.OrdinalIgnoreCase))
        {
            email = $"Subject: Offer Discussion – {role} – Compensation Review\n\nDear Hiring Team,\n\n" +
                $"Thank you for extending the formal offer for the {role} position at {company}. I am excited about the impact this team is driving.\n\n" +
                $"Reviewing the current market benchmarks and the technical ownership expected ({tech}), the initial proposal of ₹{ctcOfferLpa} does not reflect the current market standard for this level of seniority. Based on my track record and parallel evaluation in ongoing hiring pipelines, I am seeking a fixed CTC of ₹{ctcCounterLpa}.\n\n" +
                $"At ₹{ctcCounterLpa}, I am ready to accept the offer without delay and decline competing discussions. Please let me know if we can finalize the revised agreement.\n\nWarm regards,\n[Your Name]";

            linkedin = $"Hi [Recruiter Name], thank you for sharing the offer details for {role} at {company}. I'm very keen on the technical scope! To ensure alignment with current market valuation and my competing opportunities, I'm requesting an adjustment to ₹{ctcCounterLpa}. If we can align on this number, I will gladly sign and conclude the search today.";

            whatsapp = $"Hi [Recruiter Name]! Reviewed the {role} offer for {company} — thank you! To finalize our agreement today and conclude other ongoing discussions, can we adjust the package to ₹{ctcCounterLpa}? Let me know when is best to touch base briefly on a call.";

            script = $"\"Thank you so much for the offer. I'm genuinely energized by the challenges at {company}. Looking at the scope and my verified track record in {tech}, I expected the compensation to be aligned around ₹{ctcCounterLpa}. At that level, I am ready to sign the agreement today and immediately start planning my transition.\"";
        }
        else if (tone.Equals("Polite", StringComparison.OrdinalIgnoreCase))
        {
            email = $"Subject: Thank You – {role} Offer Discussion – {company}\n\nDear [Hiring Manager / HR Team],\n\n" +
                $"I want to express my sincere appreciation for the offer to join {company} as {role}. I truly enjoyed the conversations with the team and remain deeply inspired by your engineering vision.\n\n" +
                $"I would love to make this work. Considering my expertise in {tech} and the cost of living requirements, I was hoping for compensation closer to ₹{ctcCounterLpa} to make this move feasible. Is there any flexibility within your team's budget to consider this revision?\n\n" +
                $"I am very eager to collaborate and would welcome the chance to discuss this further.\n\nSincerely,\n[Your Name]";

            linkedin = $"Hello [Recruiter Name], thank you so much for the offer for the {role} role! I'm genuinely excited about joining {company}. Given my background in {tech}, would it be possible to explore a package closer to ₹{ctcCounterLpa}? I'd be very grateful to find a mutually comfortable middle ground.";

            whatsapp = $"Hello [Recruiter Name], hope you're having a great day! Thank you again for the offer letter from {company}. I'm very enthusiastic about this opportunity. Would you have 5 minutes for a quick chat regarding the possibility of adjusting the CTC towards ₹{ctcCounterLpa}?";

            script = $"\"I am so grateful for the team's trust in extending this offer. I love the culture and mission of {company}. Would there be room in the compensation budget to come closer to ₹{ctcCounterLpa}? That would make this decision effortless for me and my family.\"";
        }
        else
        {
            // Default "Confident" / "Professional"
            email = $"Subject: Offer of Employment – {role} – {company} [Counter-Offer Proposal]\n\nDear [Hiring Manager / Talent Acquisition Team],\n\n" +
                $"Thank you very much for extending the offer to join {company} as {role}. I am very excited about the opportunity to partner with the team and contribute to your product growth.\n\n" +
                $"After carefully reviewing the offer details of ₹{ctcOfferLpa} alongside current industry benchmarks for {role} and my proven delivery in {tech}, I would like to propose a compensation package of ₹{ctcCounterLpa}.\n\n" +
                $"I am confident that my experience will allow me to deliver immediate value to {company}. Alignment at ₹{ctcCounterLpa} will make accepting this offer an easy decision and enable me to withdraw from other active interview cycles.\n\n" +
                $"Thank you again for your time and support throughout this process. I look forward to your thoughts.\n\nBest regards,\n[Your Name]";

            linkedin = $"Hi [Recruiter Name], thank you for the formal offer for {role} at {company}! I'm very excited about the mission. Looking at industry benchmarks and the impact I will bring in {tech}, I'd like to propose a package of ₹{ctcCounterLpa}. If we can align on this, I'm ready to sign right away. Let me know what you think!";

            whatsapp = $"Hi [Recruiter Name]! Thank you for the offer for {role} at {company}. The team and culture seem fantastic. To finalize everything today, could we explore bringing the CTC to ₹{ctcCounterLpa}? I'm prepared to confirm my joining immediately upon alignment.";

            script = $"\"Thank you for extending this offer. {company} is my preferred choice, and I am confident I will make an immediate impact. Given market benchmarks and my technical depth in {tech}, I am looking for a package of ₹{ctcCounterLpa}. If we can agree on this figure, I am ready to sign the offer letter today.\"";
        }

        return new NegotiationMessagesDto
        {
            Email = email,
            LinkedIn = linkedin,
            WhatsApp = whatsapp,
            HrDiscussionScript = script
        };
    }

    public SalaryBreakdownResult CalculateSalaryBreakdown(SalaryBreakdownRequest request)
    {
        decimal ctc = request.AnnualCtc <= 0 ? 1200000m : request.AnnualCtc;
        bool isMetro = request.IsMetroCity;
        bool capPf = request.CapProvidentFund;
        string regime = string.IsNullOrWhiteSpace(request.TaxRegime) ? "New" : request.TaxRegime;

        // 1. Basic Salary: typically 40% of CTC in India (50% in some modern wage code structures)
        decimal basicAnnual = Math.Round(ctc * 0.40m, 0);
        decimal basicMonthly = Math.Round(basicAnnual / 12m, 0);

        // 2. HRA: 50% of Basic in Metro, 40% in Non-Metro
        decimal hraAnnual = Math.Round(basicAnnual * (isMetro ? 0.50m : 0.40m), 0);
        decimal hraMonthly = Math.Round(hraAnnual / 12m, 0);

        // 3. Employee & Employer PF: 12% of Basic or statutory cap (₹1,800/mo = ₹21,600/yr)
        decimal employeePfAnnual = capPf
            ? Math.Min(21600m, basicAnnual * 0.12m)
            : Math.Round(basicAnnual * 0.12m, 0);
        decimal employeePfMonthly = Math.Round(employeePfAnnual / 12m, 0);

        decimal employerPfAnnual = employeePfAnnual;
        decimal employerPfMonthly = employeePfMonthly;

        // 4. Gratuity: 4.81% of Basic (statutory 15/26 days per year)
        decimal gratuityAnnual = Math.Round(basicAnnual * 0.0481m, 0);

        // 5. Special Allowance = CTC - (Basic + HRA + Employer PF + Gratuity)
        decimal fixedComponents = basicAnnual + hraAnnual + employerPfAnnual + gratuityAnnual;
        decimal specialAllowanceAnnual = Math.Max(0m, ctc - fixedComponents);
        decimal specialAllowanceMonthly = Math.Round(specialAllowanceAnnual / 12m, 0);

        // 6. Monthly Gross = Basic + HRA + Special Allowance
        decimal monthlyGross = basicMonthly + hraMonthly + specialAllowanceMonthly;

        // 7. Professional Tax: Standard ₹2,400/yr (₹200/mo) in major states
        decimal profTaxAnnual = 2400m;
        decimal profTaxMonthly = 200m;

        // 8. Income Tax Calculation
        decimal newTax = ComputeNewRegimeTax(ctc);
        decimal oldTax = ComputeOldRegimeTax(ctc, basicAnnual, hraAnnual, employeePfAnnual);

        decimal chosenTax = regime.Equals("Old", StringComparison.OrdinalIgnoreCase) ? oldTax : newTax;
        decimal taxMonthly = Math.Round(chosenTax / 12m, 0);

        // 9. Net In-Hand Salary
        decimal netMonthly = monthlyGross - employeePfMonthly - profTaxMonthly - taxMonthly;
        if (netMonthly < 0) netMonthly = 0;
        decimal netAnnual = netMonthly * 12m;

        decimal effectiveTaxRate = ctc > 0 ? Math.Round((chosenTax / ctc) * 100m, 1) : 0m;

        decimal savings = Math.Abs(oldTax - newTax);
        string recommended = newTax <= oldTax ? "New" : "Old";
        string advice = newTax <= oldTax
            ? $"The New Tax Regime saves you approx ₹{savings:N0}/yr due to the ₹75,000 standard deduction and lower slab rates."
            : $"The Old Tax Regime saves you approx ₹{savings:N0}/yr assuming you claim full 80C, HRA, and 80D deductions.";

        return new SalaryBreakdownResult
        {
            AnnualCtc = ctc,
            MonthlyGrossSalary = monthlyGross,
            EstimatedMonthlyInHand = netMonthly,
            AnnualInHand = netAnnual,
            BasicSalaryAnnual = basicAnnual,
            BasicSalaryMonthly = basicMonthly,
            HraAnnual = hraAnnual,
            HraMonthly = hraMonthly,
            SpecialAllowanceAnnual = specialAllowanceAnnual,
            SpecialAllowanceMonthly = specialAllowanceMonthly,
            EmployeePfAnnual = employeePfAnnual,
            EmployeePfMonthly = employeePfMonthly,
            EmployerPfAnnual = employerPfAnnual,
            EmployerPfMonthly = employerPfMonthly,
            GratuityAnnual = gratuityAnnual,
            ProfessionalTaxAnnual = profTaxAnnual,
            ProfessionalTaxMonthly = profTaxMonthly,
            IncomeTaxAnnual = chosenTax,
            IncomeTaxMonthly = taxMonthly,
            EffectiveTaxRatePercent = effectiveTaxRate,
            SelectedTaxRegime = regime,
            TaxRegimeComparison = new TaxRegimeComparisonDto
            {
                NewRegimeTaxAnnual = newTax,
                OldRegimeTaxAnnual = oldTax,
                AnnualSavings = savings,
                RecommendedRegime = recommended,
                AdviceNote = advice
            }
        };
    }

    private decimal ComputeNewRegimeTax(decimal annualIncome)
    {
        // Standard deduction for salaried individuals in New Regime (FY 2024-25/25-26): ₹75,000
        decimal taxable = Math.Max(0m, annualIncome - 75000m);

        // Section 87A rebate: Taxable income up to ₹7,00,000 has zero tax
        if (taxable <= 700000m) return 0m;

        decimal tax = 0m;

        // 0 to 3L: 0%
        // 3L to 7L: 5%
        if (taxable > 300000m)
            tax += Math.Min(taxable - 300000m, 400000m) * 0.05m;

        // 7L to 10L: 10%
        if (taxable > 700000m)
            tax += Math.Min(taxable - 700000m, 300000m) * 0.10m;

        // 10L to 12L: 15%
        if (taxable > 1000000m)
            tax += Math.Min(taxable - 1000000m, 200000m) * 0.15m;

        // 12L to 15L: 20%
        if (taxable > 1200000m)
            tax += Math.Min(taxable - 1200000m, 300000m) * 0.20m;

        // Above 15L: 30%
        if (taxable > 1500000m)
            tax += (taxable - 1500000m) * 0.30m;

        // 4% Health & Education Cess
        decimal totalTax = tax * 1.04m;
        return Math.Round(totalTax, 0);
    }

    private decimal ComputeOldRegimeTax(decimal annualIncome, decimal basic, decimal hra, decimal pf)
    {
        // Old regime standard deduction: ₹50,000
        // Section 80C deduction: max ₹1,50,000 (PF included)
        decimal section80C = Math.Min(150000m, pf + 50000m);
        // HRA exemption assumption (conservative 40% of HRA)
        decimal hraExemption = Math.Round(hra * 0.50m, 0);

        decimal totalDeductions = 50000m + section80C + hraExemption;
        decimal taxable = Math.Max(0m, annualIncome - totalDeductions);

        if (taxable <= 500000m) return 0m; // Rebate under 87A for Old Regime up to 5L

        decimal tax = 0m;

        // 0 to 2.5L: Nil
        // 2.5L to 5L: 5%
        if (taxable > 250000m)
            tax += Math.Min(taxable - 250000m, 250000m) * 0.05m;

        // 5L to 10L: 20%
        if (taxable > 500000m)
            tax += Math.Min(taxable - 500000m, 500000m) * 0.20m;

        // Above 10L: 30%
        if (taxable > 1000000m)
            tax += (taxable - 1000000m) * 0.30m;

        decimal totalTax = tax * 1.04m;
        return Math.Round(totalTax, 0);
    }

    public async Task<UserSalaryProfileDto?> GetUserSalaryProfileAsync(string userId, CancellationToken ct = default)
    {
        var profile = await _db.UserSalaryProfiles
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        if (profile == null)
        {
            // Fallback to core UserProfile
            var coreUser = await _db.UserProfiles
                .Include(u => u.UserSkills).ThenInclude(s => s.Skill)
                .Include(u => u.JobPreference)
                .FirstOrDefaultAsync(u => u.UserId == userId, ct);

            if (coreUser != null)
            {
                var skills = coreUser.UserSkills != null
                    ? string.Join(", ", coreUser.UserSkills.Select(s => s.Skill?.Name).Where(n => !string.IsNullOrEmpty(n)))
                    : "";

                return new UserSalaryProfileDto
                {
                    UserId = userId,
                    CurrentRole = "Software Engineer",
                    TargetRole = "Full Stack Developer",
                    TotalExperienceYears = coreUser.TotalExperienceYears > 0 ? coreUser.TotalExperienceYears : 3.0m,
                    CurrentCtc = coreUser.ExpectedSalary > 0 ? coreUser.ExpectedSalary * 0.75m : 1200000m,
                    ExpectedCtc = coreUser.ExpectedSalary > 0 ? coreUser.ExpectedSalary : 1800000m,
                    PreferredLocation = coreUser.CurrentLocation ?? "Bengaluru",
                    TechnicalSkills = skills,
                    Industry = "Product & SaaS",
                    EmploymentType = "Full-Time",
                    LastUpdated = coreUser.UpdatedAt ?? coreUser.CreatedAt
                };
            }
            return null;
        }

        return new UserSalaryProfileDto
        {
            UserId = profile.UserId,
            CurrentRole = profile.CurrentRole,
            TargetRole = profile.TargetRole,
            TotalExperienceYears = profile.TotalExperienceYears,
            CurrentCtc = profile.CurrentCtcInInr,
            CurrentInHand = profile.CurrentInHandInInr,
            ExpectedCtc = profile.ExpectedCtcInInr,
            PreferredLocation = profile.PreferredLocation,
            TechnicalSkills = profile.TechnicalSkills,
            Industry = profile.Industry,
            EmploymentType = profile.EmploymentType,
            LastUpdated = profile.UpdatedAt ?? profile.CreatedAt
        };
    }

    public async Task<UserSalaryProfileDto> SaveUserSalaryProfileAsync(string userId, UserSalaryProfileDto dto, CancellationToken ct = default)
    {
        var profile = await _db.UserSalaryProfiles
            .FirstOrDefaultAsync(u => u.UserId == userId, ct);

        if (profile == null)
        {
            profile = new UserSalaryProfile
            {
                UserId = userId,
                CurrentRole = dto.CurrentRole ?? "Software Engineer",
                TargetRole = dto.TargetRole ?? "Senior Software Engineer",
                TotalExperienceYears = dto.TotalExperienceYears,
                CurrentCtcInInr = dto.CurrentCtc,
                CurrentInHandInInr = dto.CurrentInHand,
                ExpectedCtcInInr = dto.ExpectedCtc,
                PreferredLocation = dto.PreferredLocation ?? "Bengaluru",
                TechnicalSkills = dto.TechnicalSkills,
                Industry = dto.Industry ?? "Product & SaaS",
                EmploymentType = dto.EmploymentType ?? "Full-Time"
            };
            _db.UserSalaryProfiles.Add(profile);
        }
        else
        {
            profile.CurrentRole = dto.CurrentRole ?? profile.CurrentRole;
            profile.TargetRole = dto.TargetRole ?? profile.TargetRole;
            profile.TotalExperienceYears = dto.TotalExperienceYears;
            profile.CurrentCtcInInr = dto.CurrentCtc;
            profile.CurrentInHandInInr = dto.CurrentInHand;
            profile.ExpectedCtcInInr = dto.ExpectedCtc;
            profile.PreferredLocation = dto.PreferredLocation ?? profile.PreferredLocation;
            profile.TechnicalSkills = dto.TechnicalSkills ?? profile.TechnicalSkills;
            profile.Industry = dto.Industry ?? profile.Industry;
            profile.EmploymentType = dto.EmploymentType ?? profile.EmploymentType;
            profile.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);

        dto.LastUpdated = profile.UpdatedAt ?? profile.CreatedAt;
        return dto;
    }
}
