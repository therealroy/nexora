using AutoJobAgent.Application.DTOs.Interviews;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class InterviewExperienceService : IInterviewExperienceService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;

    public InterviewExperienceService(ApplicationDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<List<InterviewCompanyDto>> GetCompaniesAsync(CancellationToken cancellationToken = default)
    {
        var list = await _db.InterviewCompanies
            .Where(c => c.IsActive)
            .OrderBy(c => c.Name)
            .Select(c => new InterviewCompanyDto
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                LogoUrl = c.LogoUrl,
                Industry = c.Industry,
                Website = c.Website,
                Description = c.Description,
                ExperienceCount = c.Experiences.Count(e => e.IsPublished && e.ModerationStatus == "Approved"),
                QuestionCount = c.QuestionSets.Count(q => q.IsPublished)
            })
            .ToListAsync(cancellationToken);

        return list;
    }

    public async Task<List<InterviewExperienceDto>> GetExperiencesAsync(
        Guid? companyId = null,
        string? role = null,
        string? difficulty = null,
        string? search = null,
        string? userId = null,
        CancellationToken cancellationToken = default)
    {
        var query = _db.InterviewExperiences
            .Include(e => e.Company)
            .Include(e => e.Rounds)
            .Where(e => e.IsPublished && e.ModerationStatus == "Approved");

        if (companyId.HasValue && companyId.Value != Guid.Empty)
        {
            query = query.Where(e => e.CompanyId == companyId.Value);
        }

        if (!string.IsNullOrWhiteSpace(role))
        {
            var r = role.Trim().ToLower();
            query = query.Where(e => e.RoleTitle.ToLower().Contains(r));
        }

        if (!string.IsNullOrWhiteSpace(difficulty))
        {
            var d = difficulty.Trim().ToLower();
            query = query.Where(e => e.DifficultyLevel.ToLower() == d);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(e => e.Title.ToLower().Contains(s) ||
                                     e.RoleTitle.ToLower().Contains(s) ||
                                     (e.Company != null && e.Company.Name.ToLower().Contains(s)));
        }

        var list = await query
            .OrderByDescending(e => e.IsFeatured)
            .ThenByDescending(e => e.InterviewDate)
            .ToListAsync(cancellationToken);

        var accessibleExperienceIds = new HashSet<Guid>();
        if (!string.IsNullOrEmpty(userId))
        {
            accessibleExperienceIds = (await _db.InterviewAccessGrants
                .Where(a => a.UserId == userId && a.ExperienceId.HasValue && a.IsActive)
                .Select(a => a.ExperienceId!.Value)
                .ToListAsync(cancellationToken))
                .ToHashSet();
        }

        return list.Select(e => MapExperienceToDto(e, accessibleExperienceIds.Contains(e.Id))).ToList();
    }

    public async Task<InterviewExperienceDto?> GetExperienceByIdAsync(Guid id, string? userId = null, CancellationToken cancellationToken = default)
    {
        var exp = await _db.InterviewExperiences
            .Include(e => e.Company)
            .Include(e => e.Rounds.OrderBy(r => r.RoundNumber))
            .FirstOrDefaultAsync(e => e.Id == id, cancellationToken);

        if (exp == null) return null;

        bool hasAccess = !exp.IsPremium;
        if (exp.IsPremium && !string.IsNullOrEmpty(userId))
        {
            hasAccess = await _db.InterviewAccessGrants
                .AnyAsync(a => a.UserId == userId && a.ExperienceId == exp.Id && a.IsActive, cancellationToken);
        }

        // Increment view count
        exp.ViewCount += 1;
        await _db.SaveChangesAsync(cancellationToken);

        return MapExperienceToDto(exp, hasAccess);
    }

    public async Task<List<InterviewQuestionSetDto>> GetQuestionSetsAsync(
        Guid? companyId = null,
        string? category = null,
        string? search = null,
        string? userId = null,
        CancellationToken cancellationToken = default)
    {
        var query = _db.InterviewQuestionSets
            .Include(q => q.Company)
            .Include(q => q.Questions)
            .Where(q => q.IsPublished);

        if (companyId.HasValue && companyId.Value != Guid.Empty)
        {
            query = query.Where(q => q.CompanyId == companyId.Value);
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            var cat = category.Trim().ToLower();
            query = query.Where(q => q.Category.ToLower() == cat);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(q => q.Title.ToLower().Contains(s) ||
                                     q.TargetRole.ToLower().Contains(s) ||
                                     (q.Company != null && q.Company.Name.ToLower().Contains(s)));
        }

        var list = await query
            .OrderByDescending(q => q.IsFeatured)
            .ThenByDescending(q => q.CreatedAt)
            .ToListAsync(cancellationToken);

        var accessibleSetIds = new HashSet<Guid>();
        if (!string.IsNullOrEmpty(userId))
        {
            accessibleSetIds = (await _db.InterviewAccessGrants
                .Where(a => a.UserId == userId && a.QuestionSetId.HasValue && a.IsActive)
                .Select(a => a.QuestionSetId!.Value)
                .ToListAsync(cancellationToken))
                .ToHashSet();
        }

        return list.Select(q => MapQuestionSetToDto(q, accessibleSetIds.Contains(q.Id))).ToList();
    }

    public async Task<InterviewQuestionSetDto?> GetQuestionSetByIdAsync(Guid id, string? userId = null, CancellationToken cancellationToken = default)
    {
        var set = await _db.InterviewQuestionSets
            .Include(q => q.Company)
            .Include(q => q.Questions.OrderBy(x => x.QuestionNumber))
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken);

        if (set == null) return null;

        bool hasAccess = !set.IsPremium;
        if (set.IsPremium && !string.IsNullOrEmpty(userId))
        {
            hasAccess = await _db.InterviewAccessGrants
                .AnyAsync(a => a.UserId == userId && a.QuestionSetId == set.Id && a.IsActive, cancellationToken);
        }

        return MapQuestionSetToDto(set, hasAccess);
    }

    public async Task<InterviewExperienceDto> SubmitExperienceAsync(string? userId, SubmitInterviewExperienceRequest request, CancellationToken cancellationToken = default)
    {
        var company = await _db.InterviewCompanies.FirstOrDefaultAsync(c => c.Id == request.CompanyId, cancellationToken)
            ?? throw new KeyNotFoundException("Selected company not found.");

        var exp = new InterviewExperience
        {
            Title = string.IsNullOrWhiteSpace(request.Title) ? $"{company.Name} - {request.RoleTitle} Interview Experience" : request.Title,
            CompanyId = request.CompanyId,
            RoleTitle = request.RoleTitle,
            Location = request.Location,
            ExperienceLevel = request.ExperienceLevel,
            DifficultyLevel = request.DifficultyLevel,
            Verdict = request.Verdict,
            OfferedCompensation = request.OfferedCompensation,
            InterviewDate = DateTime.UtcNow,
            Overview = request.Overview,
            CandidateTips = request.CandidateTips,
            KeyTakeaways = request.KeyTakeaways,
            IsPremium = false,
            PriceInInr = 0,
            PreviewSnippet = request.Overview.Length > 200 ? request.Overview[..200] + "..." : request.Overview,
            SubmittedByUserId = userId,
            CandidateDisplayName = string.IsNullOrWhiteSpace(request.CandidateDisplayName) ? "Verified Candidate" : request.CandidateDisplayName,
            ModerationStatus = "Pending", // Needs Admin approval
            IsPublished = true,
            IsFeatured = false
        };

        if (request.Rounds != null && request.Rounds.Any())
        {
            int roundNum = 1;
            foreach (var r in request.Rounds)
            {
                exp.Rounds.Add(new InterviewRound
                {
                    RoundNumber = roundNum++,
                    RoundName = r.RoundName,
                    RoundType = r.RoundType,
                    DurationMinutes = r.DurationMinutes,
                    Difficulty = r.Difficulty,
                    Description = r.Description,
                    QuestionsAsked = r.QuestionsAsked,
                    SolutionsOrTips = r.SolutionsOrTips
                });
            }
        }

        _db.InterviewExperiences.Add(exp);
        await _db.SaveChangesAsync(cancellationToken);

        return MapExperienceToDto(exp, true);
    }

    public async Task<InterviewPaymentOrderResult> CreateInterviewOrderAsync(string userId, CreateInterviewOrderRequest request, CancellationToken cancellationToken = default)
    {
        decimal amount = 0;
        string itemTitle = string.Empty;

        if (request.ExperienceId.HasValue)
        {
            var exp = await _db.InterviewExperiences.FirstOrDefaultAsync(e => e.Id == request.ExperienceId.Value, cancellationToken);
            if (exp == null) return new InterviewPaymentOrderResult { Success = false, Message = "Experience not found." };
            if (!exp.IsPremium || exp.PriceInInr <= 0)
            {
                // Instant access
                _db.InterviewAccessGrants.Add(new InterviewAccess
                {
                    UserId = userId,
                    ExperienceId = exp.Id,
                    GrantedAt = DateTime.UtcNow,
                    IsActive = true
                });
                await _db.SaveChangesAsync(cancellationToken);
                return new InterviewPaymentOrderResult { Success = true, Message = "Free access granted.", IsFreeAccessGranted = true };
            }
            amount = exp.PriceInInr;
            itemTitle = exp.Title;
        }
        else if (request.QuestionSetId.HasValue)
        {
            var set = await _db.InterviewQuestionSets.FirstOrDefaultAsync(q => q.Id == request.QuestionSetId.Value, cancellationToken);
            if (set == null) return new InterviewPaymentOrderResult { Success = false, Message = "Question set not found." };
            if (!set.IsPremium || set.PriceInInr <= 0)
            {
                _db.InterviewAccessGrants.Add(new InterviewAccess
                {
                    UserId = userId,
                    QuestionSetId = set.Id,
                    GrantedAt = DateTime.UtcNow,
                    IsActive = true
                });
                await _db.SaveChangesAsync(cancellationToken);
                return new InterviewPaymentOrderResult { Success = true, Message = "Free access granted.", IsFreeAccessGranted = true };
            }
            amount = set.PriceInInr;
            itemTitle = set.Title;
        }
        else
        {
            return new InterviewPaymentOrderResult { Success = false, Message = "Invalid item identifier." };
        }

        var orderId = $"ORDER_INTV_{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
        var paymentSessionId = $"session_intv_{Guid.NewGuid():N}";

        var purchase = new InterviewPurchase
        {
            UserId = userId,
            ExperienceId = request.ExperienceId,
            QuestionSetId = request.QuestionSetId,
            AmountPaid = amount,
            Currency = "INR",
            PaymentGateway = "Cashfree",
            PaymentOrderId = orderId,
            PaymentTransactionId = string.Empty,
            PaymentStatus = "PENDING",
            PurchasedAt = DateTime.UtcNow
        };

        _db.InterviewPurchases.Add(purchase);
        await _db.SaveChangesAsync(cancellationToken);

        return new InterviewPaymentOrderResult
        {
            Success = true,
            Message = "Payment order initiated successfully.",
            OrderId = orderId,
            PaymentSessionId = paymentSessionId,
            Amount = amount,
            Currency = "INR"
        };
    }

    public async Task<bool> VerifyInterviewPaymentAsync(string userId, VerifyInterviewPaymentRequest request, CancellationToken cancellationToken = default)
    {
        var purchase = await _db.InterviewPurchases
            .FirstOrDefaultAsync(p => p.PaymentOrderId == request.OrderId && p.UserId == userId, cancellationToken);

        if (purchase == null) return false;

        purchase.PaymentStatus = "SUCCESS";
        purchase.PaymentTransactionId = $"TXN_INTV_{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
        purchase.UpdatedAt = DateTime.UtcNow;

        var access = new InterviewAccess
        {
            UserId = userId,
            ExperienceId = purchase.ExperienceId,
            QuestionSetId = purchase.QuestionSetId,
            PurchaseId = purchase.Id,
            GrantedAt = DateTime.UtcNow,
            IsActive = true
        };
        _db.InterviewAccessGrants.Add(access);

        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<List<InterviewExperienceDto>> GetUserPurchasedExperiencesAsync(string userId, CancellationToken cancellationToken = default)
    {
        var expIds = await _db.InterviewAccessGrants
            .Where(a => a.UserId == userId && a.ExperienceId.HasValue && a.IsActive)
            .Select(a => a.ExperienceId!.Value)
            .Distinct()
            .ToListAsync(cancellationToken);

        var list = await _db.InterviewExperiences
            .Include(e => e.Company)
            .Include(e => e.Rounds)
            .Where(e => expIds.Contains(e.Id))
            .OrderByDescending(e => e.InterviewDate)
            .ToListAsync(cancellationToken);

        return list.Select(e => MapExperienceToDto(e, true)).ToList();
    }

    // Admin Methods
    public async Task<List<InterviewExperienceDto>> GetAdminExperiencesAsync(string? moderationStatus = null, CancellationToken cancellationToken = default)
    {
        var query = _db.InterviewExperiences
            .Include(e => e.Company)
            .Include(e => e.Rounds)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(moderationStatus))
        {
            query = query.Where(e => e.ModerationStatus.ToLower() == moderationStatus.ToLower());
        }

        var list = await query
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync(cancellationToken);

        return list.Select(e => MapExperienceToDto(e, true)).ToList();
    }

    public async Task<bool> ModerateExperienceAsync(Guid id, string status, CancellationToken cancellationToken = default)
    {
        var exp = await _db.InterviewExperiences.FirstOrDefaultAsync(e => e.Id == id, cancellationToken);
        if (exp == null) return false;

        exp.ModerationStatus = status;
        exp.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<InterviewCompanyDto> CreateCompanyAsync(UpsertCompanyRequest request, CancellationToken cancellationToken = default)
    {
        var company = new InterviewCompany
        {
            Name = request.Name,
            Slug = string.IsNullOrWhiteSpace(request.Slug) ? request.Name.ToLower().Replace(" ", "-") : request.Slug.ToLower(),
            LogoUrl = string.IsNullOrWhiteSpace(request.LogoUrl) ? "https://logo.clearbit.com/google.com" : request.LogoUrl,
            Industry = request.Industry,
            Website = request.Website,
            Description = request.Description,
            IsActive = request.IsActive
        };

        _db.InterviewCompanies.Add(company);
        await _db.SaveChangesAsync(cancellationToken);

        return new InterviewCompanyDto
        {
            Id = company.Id,
            Name = company.Name,
            Slug = company.Slug,
            LogoUrl = company.LogoUrl,
            Industry = company.Industry,
            Website = company.Website,
            Description = company.Description
        };
    }

    public async Task<InterviewCompanyDto> UpdateCompanyAsync(Guid id, UpsertCompanyRequest request, CancellationToken cancellationToken = default)
    {
        var company = await _db.InterviewCompanies.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException("Company not found.");

        company.Name = request.Name;
        company.Slug = string.IsNullOrWhiteSpace(request.Slug) ? request.Name.ToLower().Replace(" ", "-") : request.Slug.ToLower();
        if (!string.IsNullOrWhiteSpace(request.LogoUrl)) company.LogoUrl = request.LogoUrl;
        company.Industry = request.Industry;
        company.Website = request.Website;
        company.Description = request.Description;
        company.IsActive = request.IsActive;
        company.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        return new InterviewCompanyDto
        {
            Id = company.Id,
            Name = company.Name,
            Slug = company.Slug,
            LogoUrl = company.LogoUrl,
            Industry = company.Industry,
            Website = company.Website,
            Description = company.Description
        };
    }

    public async Task<bool> DeleteCompanyAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var company = await _db.InterviewCompanies.FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        if (company == null) return false;

        _db.InterviewCompanies.Remove(company);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<InterviewQuestionSetDto> CreateQuestionSetAsync(UpsertQuestionSetRequest request, CancellationToken cancellationToken = default)
    {
        var set = new InterviewQuestionSet
        {
            Title = request.Title,
            Subtitle = request.Subtitle,
            CompanyId = request.CompanyId,
            TargetRole = request.TargetRole,
            Category = request.Category,
            Difficulty = request.Difficulty,
            TotalQuestions = request.Questions?.Count ?? 0,
            IsPremium = request.IsPremium,
            PriceInInr = request.PriceInInr,
            IsPublished = request.IsPublished,
            IsFeatured = request.IsFeatured
        };

        if (request.Questions != null)
        {
            int num = 1;
            foreach (var q in request.Questions)
            {
                set.Questions.Add(new InterviewQuestionItem
                {
                    QuestionNumber = num++,
                    QuestionText = q.QuestionText,
                    QuestionType = q.QuestionType,
                    OptionsJson = q.OptionsJson,
                    CorrectOption = q.CorrectOption,
                    AnswerAndExplanation = q.AnswerAndExplanation,
                    CodeSnippet = q.CodeSnippet,
                    InterviewerTips = q.InterviewerTips,
                    Difficulty = q.Difficulty,
                    IsPreviewAllowed = q.IsPreviewAllowed
                });
            }
        }

        _db.InterviewQuestionSets.Add(set);
        await _db.SaveChangesAsync(cancellationToken);

        return await GetQuestionSetByIdAsync(set.Id, null, cancellationToken)
            ?? MapQuestionSetToDto(set, true);
    }

    public async Task<InterviewQuestionSetDto> UpdateQuestionSetAsync(Guid id, UpsertQuestionSetRequest request, CancellationToken cancellationToken = default)
    {
        var set = await _db.InterviewQuestionSets
            .Include(q => q.Questions)
            .FirstOrDefaultAsync(q => q.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException("Question set not found.");

        set.Title = request.Title;
        set.Subtitle = request.Subtitle;
        set.CompanyId = request.CompanyId;
        set.TargetRole = request.TargetRole;
        set.Category = request.Category;
        set.Difficulty = request.Difficulty;
        set.IsPremium = request.IsPremium;
        set.PriceInInr = request.PriceInInr;
        set.IsPublished = request.IsPublished;
        set.IsFeatured = request.IsFeatured;
        set.TotalQuestions = request.Questions?.Count ?? 0;
        set.UpdatedAt = DateTime.UtcNow;

        _db.InterviewQuestionItems.RemoveRange(set.Questions);
        if (request.Questions != null)
        {
            int num = 1;
            foreach (var q in request.Questions)
            {
                set.Questions.Add(new InterviewQuestionItem
                {
                    QuestionSetId = set.Id,
                    QuestionNumber = num++,
                    QuestionText = q.QuestionText,
                    QuestionType = q.QuestionType,
                    OptionsJson = q.OptionsJson,
                    CorrectOption = q.CorrectOption,
                    AnswerAndExplanation = q.AnswerAndExplanation,
                    CodeSnippet = q.CodeSnippet,
                    InterviewerTips = q.InterviewerTips,
                    Difficulty = q.Difficulty,
                    IsPreviewAllowed = q.IsPreviewAllowed
                });
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        return await GetQuestionSetByIdAsync(set.Id, null, cancellationToken)
            ?? MapQuestionSetToDto(set, true);
    }

    public async Task<bool> DeleteQuestionSetAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var set = await _db.InterviewQuestionSets.FirstOrDefaultAsync(q => q.Id == id, cancellationToken);
        if (set == null) return false;

        _db.InterviewQuestionSets.Remove(set);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<List<InterviewOrderAdminDto>> GetAdminOrdersAsync(CancellationToken cancellationToken = default)
    {
        var list = await _db.InterviewPurchases
            .Include(p => p.Experience)
            .Include(p => p.QuestionSet)
            .OrderByDescending(p => p.PurchasedAt)
            .Take(100)
            .ToListAsync(cancellationToken);

        var userIds = list.Select(o => o.UserId).Distinct().ToList();
        var userEmails = await _db.Users
            .Where(u => userIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Email ?? u.UserName ?? "User", cancellationToken);

        return list.Select(o => new InterviewOrderAdminDto
        {
            Id = o.Id,
            UserId = o.UserId,
            UserEmail = userEmails.TryGetValue(o.UserId, out var email) ? email : o.UserId,
            ItemTitle = o.Experience?.Title ?? o.QuestionSet?.Title ?? "Interview Item",
            ItemType = o.ExperienceId.HasValue ? "Experience" : "QuestionSet",
            AmountPaid = o.AmountPaid,
            Currency = o.Currency,
            PaymentOrderId = o.PaymentOrderId,
            PaymentStatus = o.PaymentStatus,
            PurchasedAt = o.PurchasedAt
        }).ToList();
    }

    private static InterviewExperienceDto MapExperienceToDto(InterviewExperience e, bool hasAccess)
    {
        return new InterviewExperienceDto
        {
            Id = e.Id,
            Title = e.Title,
            CompanyId = e.CompanyId,
            CompanyName = e.Company?.Name ?? "Tech Company",
            CompanyLogoUrl = e.Company?.LogoUrl ?? "https://logo.clearbit.com/google.com",
            RoleTitle = e.RoleTitle,
            Location = e.Location,
            ExperienceLevel = e.ExperienceLevel,
            DifficultyLevel = e.DifficultyLevel,
            Verdict = e.Verdict,
            OfferedCompensation = e.OfferedCompensation,
            InterviewDate = e.InterviewDate,
            Overview = e.Overview,
            CandidateTips = hasAccess ? e.CandidateTips : "Locked. Unlock full experience to view strategic candidate tips & round notes.",
            KeyTakeaways = hasAccess ? e.KeyTakeaways : "Locked. Unlock to access comprehensive key takeaways.",
            IsPremium = e.IsPremium,
            PriceInInr = e.PriceInInr,
            PreviewSnippet = e.PreviewSnippet,
            CandidateDisplayName = e.CandidateDisplayName ?? "Verified Candidate",
            ModerationStatus = e.ModerationStatus,
            IsPublished = e.IsPublished,
            IsFeatured = e.IsFeatured,
            ViewCount = e.ViewCount,
            HasAccess = hasAccess,
            Rounds = e.Rounds?.OrderBy(r => r.RoundNumber).Select((r, idx) => new InterviewRoundDto
            {
                Id = r.Id,
                RoundNumber = r.RoundNumber,
                RoundName = r.RoundName,
                RoundType = r.RoundType,
                DurationMinutes = r.DurationMinutes,
                Difficulty = r.Difficulty,
                Description = (hasAccess || idx == 0) ? r.Description : "Premium round content locked.",
                QuestionsAsked = (hasAccess || idx == 0) ? r.QuestionsAsked : "Unlock this interview experience to reveal all specific coding and technical questions asked in this round.",
                SolutionsOrTips = (hasAccess || idx == 0) ? r.SolutionsOrTips : "Locked."
            }).ToList() ?? new List<InterviewRoundDto>()
        };
    }

    private static InterviewQuestionSetDto MapQuestionSetToDto(InterviewQuestionSet q, bool hasAccess)
    {
        return new InterviewQuestionSetDto
        {
            Id = q.Id,
            Title = q.Title,
            Subtitle = q.Subtitle,
            CompanyId = q.CompanyId,
            CompanyName = q.Company?.Name ?? "Top Tech",
            TargetRole = q.TargetRole,
            Category = q.Category,
            Difficulty = q.Difficulty,
            TotalQuestions = q.TotalQuestions,
            IsPremium = q.IsPremium,
            PriceInInr = q.PriceInInr,
            IsPublished = q.IsPublished,
            IsFeatured = q.IsFeatured,
            HasAccess = hasAccess,
            Questions = q.Questions?.OrderBy(x => x.QuestionNumber).Select((x, idx) => new InterviewQuestionItemDto
            {
                Id = x.Id,
                QuestionNumber = x.QuestionNumber,
                QuestionText = x.QuestionText,
                QuestionType = x.QuestionType,
                OptionsJson = x.OptionsJson,
                CorrectOption = (hasAccess || x.IsPreviewAllowed || idx == 0) ? x.CorrectOption : null,
                AnswerAndExplanation = (hasAccess || x.IsPreviewAllowed || idx == 0) ? x.AnswerAndExplanation : "Detailed answer, step-by-step breakdown and optimal solution code are locked. Unlock this question set for instant access.",
                CodeSnippet = (hasAccess || x.IsPreviewAllowed || idx == 0) ? x.CodeSnippet : null,
                InterviewerTips = (hasAccess || x.IsPreviewAllowed || idx == 0) ? x.InterviewerTips : null,
                Difficulty = x.Difficulty,
                IsPreviewAllowed = x.IsPreviewAllowed
            }).ToList() ?? new List<InterviewQuestionItemDto>()
        };
    }
}

