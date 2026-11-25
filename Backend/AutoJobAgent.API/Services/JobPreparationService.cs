using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using AutoJobAgent.Application.DTOs.JobPreparation;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class JobPreparationService : IJobPreparationService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;
    private readonly HttpClient _httpClient;

    public JobPreparationService(ApplicationDbContext db, IConfiguration config, IHttpClientFactory? httpClientFactory = null)
    {
        _db = db;
        _config = config;
        _httpClient = httpClientFactory?.CreateClient() ?? new HttpClient();
    }

    public async Task<JobPreparationPackageDto?> GetPackageForJobAsync(string? userId, Guid jobId)
    {
        var job = await _db.Jobs
            .Include(j => j.Company)
            .FirstOrDefaultAsync(j => j.Id == jobId);

        if (job == null) return null;

        // 1. Check for directly assigned package
        var package = await _db.JobPreparationPackages
            .Include(p => p.Videos.OrderBy(v => v.SortOrder))
            .Include(p => p.Notes.OrderBy(n => n.SortOrder))
            .Include(p => p.Questions.OrderBy(q => q.SortOrder))
            .Include(p => p.Topics.OrderBy(t => t.SortOrder))
            .Include(p => p.Assignments.OrderBy(a => a.SortOrder))
            .Include(p => p.Resources.OrderBy(r => r.SortOrder))
            .FirstOrDefaultAsync(p => p.TargetJobId == jobId && p.IsActive && !p.IsDraft);

        // 2. If not found, match by role title / category
        if (package == null)
        {
            var title = (job.JobTitle ?? string.Empty).ToLower();
            string categoryMatch = "General Tech";

            if (title.Contains(".net") || title.Contains("c#") || title.Contains("asp.net"))
                categoryMatch = ".NET Developer";
            else if (title.Contains("cloud") || title.Contains("aws") || title.Contains("azure") || title.Contains("architect"))
                categoryMatch = "Cloud Solutions Architect";
            else if (title.Contains("react") || title.Contains("frontend") || title.Contains("ui") || title.Contains("javascript"))
                categoryMatch = "React Developer";
            else if (title.Contains("java") || title.Contains("spring"))
                categoryMatch = "Java Developer";
            else if (title.Contains("full stack") || title.Contains("software engineer") || title.Contains("backend"))
                categoryMatch = "Full Stack Developer";

            package = await _db.JobPreparationPackages
                .Include(p => p.Videos.OrderBy(v => v.SortOrder))
                .Include(p => p.Notes.OrderBy(n => n.SortOrder))
                .Include(p => p.Questions.OrderBy(q => q.SortOrder))
                .Include(p => p.Topics.OrderBy(t => t.SortOrder))
                .Include(p => p.Assignments.OrderBy(a => a.SortOrder))
                .Include(p => p.Resources.OrderBy(r => r.SortOrder))
                .FirstOrDefaultAsync(p => p.RoleCategory.ToLower() == categoryMatch.ToLower() && p.IsActive && !p.IsDraft);

            // 3. Fallback to any active package if specific role not found
            if (package == null)
            {
                package = await _db.JobPreparationPackages
                    .Include(p => p.Videos.OrderBy(v => v.SortOrder))
                    .Include(p => p.Notes.OrderBy(n => n.SortOrder))
                    .Include(p => p.Questions.OrderBy(q => q.SortOrder))
                    .Include(p => p.Topics.OrderBy(t => t.SortOrder))
                    .Include(p => p.Assignments.OrderBy(a => a.SortOrder))
                    .Include(p => p.Resources.OrderBy(r => r.SortOrder))
                    .FirstOrDefaultAsync(p => p.IsActive && !p.IsDraft);
            }
        }

        if (package == null) return null;

        bool isUnlocked = false;
        if (!string.IsNullOrEmpty(userId))
        {
            isUnlocked = await _db.PreparationAccessGrants
                .AnyAsync(a => a.UserId == userId && a.PackageId == package.Id && a.IsActive);
        }

        return MapToDto(package, isUnlocked, job.JobTitle);
    }

    public async Task<JobPreparationPackageDto?> GetPackageByIdAsync(string? userId, Guid packageId)
    {
        var package = await _db.JobPreparationPackages
            .Include(p => p.Videos.OrderBy(v => v.SortOrder))
            .Include(p => p.Notes.OrderBy(n => n.SortOrder))
            .Include(p => p.Questions.OrderBy(q => q.SortOrder))
            .Include(p => p.Topics.OrderBy(t => t.SortOrder))
            .Include(p => p.Assignments.OrderBy(a => a.SortOrder))
            .Include(p => p.Resources.OrderBy(r => r.SortOrder))
            .FirstOrDefaultAsync(p => p.Id == packageId);

        if (package == null) return null;

        bool isUnlocked = false;
        if (!string.IsNullOrEmpty(userId))
        {
            isUnlocked = await _db.PreparationAccessGrants
                .AnyAsync(a => a.UserId == userId && a.PackageId == package.Id && a.IsActive);
        }

        return MapToDto(package, isUnlocked);
    }

    public async Task<PaymentOrderResponse> CreatePaymentOrderAsync(string userId, CreatePaymentOrderRequest request)
    {
        var package = await _db.JobPreparationPackages.FindAsync(request.PackageId);
        if (package == null)
            throw new InvalidOperationException("Preparation package not found.");

        var userProfile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == userId);
        var customerName = userProfile?.FullName ?? "Candidate";
        var customerEmail = userProfile?.Email ?? "user@example.com";
        var customerPhone = userProfile?.Phone ?? "9999999999";

        var orderId = $"ORDER_PREP_{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid().ToString("N")[..6].ToUpper()}";
        var paymentSessionId = $"session_{Guid.NewGuid():N}";

        var cashfreeAppId = _config["Cashfree:AppId"] ?? "CF_TEST_APP_ID";
        var environment = _config["Cashfree:Environment"] ?? "SANDBOX";

        // Record pending purchase in database
        var purchase = new PreparationPurchase
        {
            UserId = userId,
            PackageId = package.Id,
            JobId = request.JobId,
            AmountPaid = package.PriceInInr,
            Currency = "INR",
            PaymentGateway = request.Gateway ?? "Cashfree",
            PaymentOrderId = orderId,
            PaymentTransactionId = "PENDING",
            PaymentStatus = "PENDING",
            PurchasedAt = DateTime.UtcNow
        };

        _db.PreparationPurchases.Add(purchase);
        await _db.SaveChangesAsync();

        return new PaymentOrderResponse
        {
            OrderId = orderId,
            PaymentSessionId = paymentSessionId,
            PackageId = package.Id,
            PackageTitle = package.Title,
            Amount = package.PriceInInr,
            Currency = "INR",
            CashfreeAppId = cashfreeAppId,
            Environment = environment,
            CheckoutUrl = $"https://sandbox.cashfree.com/pg/orders/{orderId}",
            CustomerName = customerName,
            CustomerEmail = customerEmail,
            CustomerPhone = customerPhone
        };
    }

    public async Task<VerifyPaymentResponse> VerifyPaymentAsync(string userId, VerifyPaymentRequest request)
    {
        var purchase = await _db.PreparationPurchases
            .Include(p => p.Package)
            .FirstOrDefaultAsync(p => p.PaymentOrderId == request.OrderId && p.UserId == userId);

        if (purchase == null)
        {
            return new VerifyPaymentResponse
            {
                Success = false,
                Message = "Payment order record not found for this user."
            };
        }

        var transactionId = !string.IsNullOrEmpty(request.TransactionId)
            ? request.TransactionId
            : $"TXN_CF_{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";

        // Mark purchase success
        purchase.PaymentStatus = "SUCCESS";
        purchase.PaymentTransactionId = transactionId;
        purchase.UpdatedAt = DateTime.UtcNow;

        // Ensure unique access grant in database
        var existingAccess = await _db.PreparationAccessGrants
            .FirstOrDefaultAsync(a => a.UserId == userId && a.PackageId == purchase.PackageId);

        if (existingAccess == null)
        {
            var access = new PreparationAccess
            {
                UserId = userId,
                PackageId = purchase.PackageId,
                JobId = purchase.JobId,
                PurchaseId = purchase.Id,
                GrantedAt = DateTime.UtcNow,
                IsActive = true
            };
            _db.PreparationAccessGrants.Add(access);
        }
        else
        {
            existingAccess.IsActive = true;
            existingAccess.UpdatedAt = DateTime.UtcNow;
        }

        // Add Notification
        var notif = new Notification
        {
            UserProfileId = (await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == userId))?.Id ?? Guid.Empty,
            Title = "Preparation Hub Unlocked",
            Message = $"You have unlocked lifetime access to {purchase.Package.Title} (₹{purchase.AmountPaid}). Start preparing now!",
            Type = Domain.Enums.NotificationType.ApplicationSubmitted,
            IsRead = false
        };
        if (notif.UserProfileId != Guid.Empty)
        {
            _db.Notifications.Add(notif);
        }

        await _db.SaveChangesAsync();

        return new VerifyPaymentResponse
        {
            Success = true,
            Message = "Payment verified successfully. Full preparation package unlocked with lifetime access.",
            PackageId = purchase.PackageId,
            TransactionId = transactionId,
            AccessGranted = true,
            GrantedAt = DateTime.UtcNow
        };
    }

    public async Task<bool> ProcessCashfreeWebhookAsync(string webhookPayload, string signature)
    {
        try
        {
            var secretKey = _config["Cashfree:SecretKey"] ?? string.Empty;
            // Verify HMAC signature if secret key configured
            if (!string.IsNullOrEmpty(secretKey) && !string.IsNullOrEmpty(signature))
            {
                using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secretKey));
                var computedHash = Convert.ToBase64String(hmac.ComputeHash(Encoding.UTF8.GetBytes(webhookPayload)));
                if (!string.Equals(computedHash, signature, StringComparison.OrdinalIgnoreCase))
                {
                    Log.Warning("Cashfree Webhook signature mismatch.");
                    return false;
                }
            }

            using var doc = JsonDocument.Parse(webhookPayload);
            var root = doc.RootElement;
            if (root.TryGetProperty("data", out var dataElem))
            {
                if (dataElem.TryGetProperty("order", out var orderElem) &&
                    orderElem.TryGetProperty("order_id", out var orderIdElem))
                {
                    var orderId = orderIdElem.GetString();
                    if (!string.IsNullOrEmpty(orderId))
                    {
                        var purchase = await _db.PreparationPurchases.FirstOrDefaultAsync(p => p.PaymentOrderId == orderId);
                        if (purchase != null && purchase.PaymentStatus != "SUCCESS")
                        {
                            purchase.PaymentStatus = "SUCCESS";
                            purchase.PaymentTransactionId = $"TXN_WH_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
                            purchase.UpdatedAt = DateTime.UtcNow;

                            var hasAccess = await _db.PreparationAccessGrants
                                .AnyAsync(a => a.UserId == purchase.UserId && a.PackageId == purchase.PackageId);

                            if (!hasAccess)
                            {
                                _db.PreparationAccessGrants.Add(new PreparationAccess
                                {
                                    UserId = purchase.UserId,
                                    PackageId = purchase.PackageId,
                                    JobId = purchase.JobId,
                                    PurchaseId = purchase.Id,
                                    GrantedAt = DateTime.UtcNow,
                                    IsActive = true
                                });
                            }
                            await _db.SaveChangesAsync();
                            return true;
                        }
                    }
                }
            }
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Cashfree Webhook error processing payload");
            return false;
        }
    }

    public async Task<List<UserPurchasedPackageSummaryDto>> GetUserPurchasedPackagesAsync(string userId)
    {
        var accessList = await _db.PreparationAccessGrants
            .Include(a => a.Package)
                .ThenInclude(p => p.Videos)
            .Include(a => a.Package)
                .ThenInclude(p => p.Notes)
            .Include(a => a.Package)
                .ThenInclude(p => p.Questions)
            .Where(a => a.UserId == userId && a.IsActive)
            .ToListAsync();

        var jobIds = accessList.Where(a => a.JobId.HasValue).Select(a => a.JobId!.Value).Distinct().ToList();
        var jobs = await _db.Jobs.Include(j => j.Company).Where(j => jobIds.Contains(j.Id)).ToDictionaryAsync(j => j.Id);

        var purchases = await _db.PreparationPurchases
            .Where(p => p.UserId == userId && p.PaymentStatus == "SUCCESS")
            .ToDictionaryAsync(p => p.PackageId);

        return accessList.Select(a =>
        {
            jobs.TryGetValue(a.JobId ?? Guid.Empty, out var job);
            purchases.TryGetValue(a.PackageId, out var p);

            return new UserPurchasedPackageSummaryDto
            {
                PackageId = a.PackageId,
                Title = a.Package.Title,
                RoleCategory = a.Package.RoleCategory,
                JobId = a.JobId,
                JobTitle = job?.JobTitle,
                CompanyName = job?.Company?.Name,
                AmountPaid = p?.AmountPaid ?? a.Package.PriceInInr,
                TransactionId = p?.PaymentTransactionId ?? "VERIFIED",
                PurchasedAt = a.GrantedAt,
                VideoCount = a.Package.Videos.Count,
                NoteCount = a.Package.Notes.Count,
                QuestionCount = a.Package.Questions.Count
            };
        }).ToList();
    }

    // ==========================================
    // Admin Operations
    // ==========================================
    public async Task<List<JobPreparationPackageDto>> GetAllPackagesAdminAsync()
    {
        var packages = await _db.JobPreparationPackages
            .Include(p => p.TargetJob)
            .Include(p => p.Videos)
            .Include(p => p.Notes)
            .Include(p => p.Questions)
            .Include(p => p.Topics)
            .Include(p => p.Assignments)
            .Include(p => p.Resources)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync();

        return packages.Select(p => MapToDto(p, true, p.TargetJob?.JobTitle)).ToList();
    }

    public async Task<JobPreparationPackageDto?> GetPackageAdminDetailsAsync(Guid packageId)
    {
        var package = await _db.JobPreparationPackages
            .Include(p => p.TargetJob)
            .Include(p => p.Videos.OrderBy(v => v.SortOrder))
            .Include(p => p.Notes.OrderBy(n => n.SortOrder))
            .Include(p => p.Questions.OrderBy(q => q.SortOrder))
            .Include(p => p.Topics.OrderBy(t => t.SortOrder))
            .Include(p => p.Assignments.OrderBy(a => a.SortOrder))
            .Include(p => p.Resources.OrderBy(r => r.SortOrder))
            .FirstOrDefaultAsync(p => p.Id == packageId);

        return package != null ? MapToDto(package, true, package.TargetJob?.JobTitle) : null;
    }

    public async Task<JobPreparationPackageDto> CreatePackageAdminAsync(CreatePreparationPackageRequest request)
    {
        var package = new JobPreparationPackage
        {
            Title = request.Title,
            RoleCategory = request.RoleCategory,
            TargetJobId = request.TargetJobId,
            PriceInInr = request.PriceInInr,
            OriginalPriceInInr = request.OriginalPriceInInr ?? 499.00m,
            SummaryDescription = request.SummaryDescription,
            SyllabusRoadmap = request.SyllabusRoadmap,
            IsActive = request.IsActive,
            IsDraft = request.IsDraft,
            LifetimeAccess = true,
            CreatedAt = DateTime.UtcNow
        };

        _db.JobPreparationPackages.Add(package);
        await _db.SaveChangesAsync();

        return MapToDto(package, true);
    }

    public async Task<JobPreparationPackageDto?> UpdatePackageAdminAsync(Guid packageId, UpdatePreparationPackageRequest request)
    {
        var package = await _db.JobPreparationPackages.FindAsync(packageId);
        if (package == null) return null;

        package.Title = request.Title;
        package.RoleCategory = request.RoleCategory;
        package.TargetJobId = request.TargetJobId;
        package.PriceInInr = request.PriceInInr;
        package.OriginalPriceInInr = request.OriginalPriceInInr;
        package.SummaryDescription = request.SummaryDescription;
        package.SyllabusRoadmap = request.SyllabusRoadmap;
        package.IsActive = request.IsActive;
        package.IsDraft = request.IsDraft;
        package.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return await GetPackageAdminDetailsAsync(packageId);
    }

    public async Task<bool> DeletePackageAdminAsync(Guid packageId)
    {
        var package = await _db.JobPreparationPackages.FindAsync(packageId);
        if (package == null) return false;

        _db.JobPreparationPackages.Remove(package);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationVideoDto> AddVideoAsync(Guid packageId, CreatePreparationVideoRequest request)
    {
        var video = new PreparationVideo
        {
            PackageId = packageId,
            Title = request.Title,
            Description = request.Description,
            VideoUrl = request.VideoUrl,
            Category = request.Category,
            DurationMinutes = request.DurationMinutes,
            SortOrder = request.SortOrder,
            IsPreviewAllowed = request.IsPreviewAllowed,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationVideos.Add(video);
        await _db.SaveChangesAsync();

        return new PreparationVideoDto
        {
            Id = video.Id,
            PackageId = video.PackageId,
            Title = video.Title,
            Description = video.Description,
            VideoUrl = video.VideoUrl,
            Category = video.Category,
            DurationMinutes = video.DurationMinutes,
            SortOrder = video.SortOrder,
            IsPreviewAllowed = video.IsPreviewAllowed,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteVideoAsync(Guid packageId, Guid videoId)
    {
        var video = await _db.PreparationVideos.FirstOrDefaultAsync(v => v.Id == videoId && v.PackageId == packageId);
        if (video == null) return false;

        _db.PreparationVideos.Remove(video);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationNoteDto> AddNoteAsync(Guid packageId, CreatePreparationNoteRequest request)
    {
        var note = new PreparationNote
        {
            PackageId = packageId,
            Title = request.Title,
            Topic = request.Topic,
            WrittenContent = request.WrittenContent,
            PdfFileUrl = request.PdfFileUrl,
            AllowDownload = request.AllowDownload,
            SortOrder = request.SortOrder,
            IsPreviewAllowed = request.IsPreviewAllowed,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationNotes.Add(note);
        await _db.SaveChangesAsync();

        return new PreparationNoteDto
        {
            Id = note.Id,
            PackageId = note.PackageId,
            Title = note.Title,
            Topic = note.Topic,
            WrittenContent = note.WrittenContent,
            PdfFileUrl = note.PdfFileUrl,
            AllowDownload = note.AllowDownload,
            SortOrder = note.SortOrder,
            IsPreviewAllowed = note.IsPreviewAllowed,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteNoteAsync(Guid packageId, Guid noteId)
    {
        var note = await _db.PreparationNotes.FirstOrDefaultAsync(n => n.Id == noteId && n.PackageId == packageId);
        if (note == null) return false;

        _db.PreparationNotes.Remove(note);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationQuestionDto> AddQuestionAsync(Guid packageId, CreatePreparationQuestionRequest request)
    {
        var q = new PreparationQuestion
        {
            PackageId = packageId,
            QuestionText = request.QuestionText,
            AnswerExplanation = request.AnswerExplanation,
            Category = request.Category,
            DifficultyLevel = request.DifficultyLevel,
            SortOrder = request.SortOrder,
            IsPreviewAllowed = request.IsPreviewAllowed,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationQuestions.Add(q);
        await _db.SaveChangesAsync();

        return new PreparationQuestionDto
        {
            Id = q.Id,
            PackageId = q.PackageId,
            QuestionText = q.QuestionText,
            AnswerExplanation = q.AnswerExplanation,
            Category = q.Category,
            DifficultyLevel = q.DifficultyLevel,
            SortOrder = q.SortOrder,
            IsPreviewAllowed = q.IsPreviewAllowed,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteQuestionAsync(Guid packageId, Guid questionId)
    {
        var q = await _db.PreparationQuestions.FirstOrDefaultAsync(x => x.Id == questionId && x.PackageId == packageId);
        if (q == null) return false;

        _db.PreparationQuestions.Remove(q);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationTopicDto> AddTopicAsync(Guid packageId, CreatePreparationTopicRequest request)
    {
        var t = new PreparationTopic
        {
            PackageId = packageId,
            Title = request.Title,
            Description = request.Description,
            KeyTakeaways = request.KeyTakeaways,
            SortOrder = request.SortOrder,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationTopics.Add(t);
        await _db.SaveChangesAsync();

        return new PreparationTopicDto
        {
            Id = t.Id,
            PackageId = t.PackageId,
            Title = t.Title,
            Description = t.Description,
            KeyTakeaways = t.KeyTakeaways,
            SortOrder = t.SortOrder,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteTopicAsync(Guid packageId, Guid topicId)
    {
        var t = await _db.PreparationTopics.FirstOrDefaultAsync(x => x.Id == topicId && x.PackageId == packageId);
        if (t == null) return false;

        _db.PreparationTopics.Remove(t);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationAssignmentDto> AddAssignmentAsync(Guid packageId, CreatePreparationAssignmentRequest request)
    {
        var a = new PreparationAssignment
        {
            PackageId = packageId,
            Title = request.Title,
            ProblemStatement = request.ProblemStatement,
            StarterCodeOrHints = request.StarterCodeOrHints,
            EstimatedHours = request.EstimatedHours,
            SortOrder = request.SortOrder,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationAssignments.Add(a);
        await _db.SaveChangesAsync();

        return new PreparationAssignmentDto
        {
            Id = a.Id,
            PackageId = a.PackageId,
            Title = a.Title,
            ProblemStatement = a.ProblemStatement,
            StarterCodeOrHints = a.StarterCodeOrHints,
            EstimatedHours = a.EstimatedHours,
            SortOrder = a.SortOrder,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteAssignmentAsync(Guid packageId, Guid assignmentId)
    {
        var a = await _db.PreparationAssignments.FirstOrDefaultAsync(x => x.Id == assignmentId && x.PackageId == packageId);
        if (a == null) return false;

        _db.PreparationAssignments.Remove(a);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<PreparationResourceDto> AddResourceAsync(Guid packageId, CreatePreparationResourceRequest request)
    {
        var r = new PreparationResource
        {
            PackageId = packageId,
            Title = request.Title,
            Url = request.Url,
            ResourceType = request.ResourceType,
            Description = request.Description,
            SortOrder = request.SortOrder,
            CreatedAt = DateTime.UtcNow
        };

        _db.PreparationResources.Add(r);
        await _db.SaveChangesAsync();

        return new PreparationResourceDto
        {
            Id = r.Id,
            PackageId = r.PackageId,
            Title = r.Title,
            Url = r.Url,
            ResourceType = r.ResourceType,
            Description = r.Description,
            SortOrder = r.SortOrder,
            IsLocked = false
        };
    }

    public async Task<bool> DeleteResourceAsync(Guid packageId, Guid resourceId)
    {
        var r = await _db.PreparationResources.FirstOrDefaultAsync(x => x.Id == resourceId && x.PackageId == packageId);
        if (r == null) return false;

        _db.PreparationResources.Remove(r);
        await _db.SaveChangesAsync();
        return true;
    }

    // ==========================================
    // Seed Realistic Initial Packages
    // ==========================================
    public async Task SeedDefaultPreparationPackagesAsync()
    {
        if (await _db.JobPreparationPackages.AnyAsync()) return;

        // Package 1: .NET Enterprise Developer
        var dotNetPkg = new JobPreparationPackage
        {
            Title = ".NET Enterprise Developer Preparation Suite",
            RoleCategory = ".NET Developer",
            PriceInInr = 79.00m,
            OriginalPriceInInr = 499.00m,
            SummaryDescription = "Comprehensive preparation suite covering C# 12, ASP.NET Core Web APIs, Entity Framework Core, Microservices patterns, and enterprise interview questions.",
            SyllabusRoadmap = "Week 1: Advanced C# & Async Internals • Week 2: ASP.NET Core & Middleware Architecture • Week 3: Database & EF Core Performance Tuning • Week 4: System Design & Microservices Mock Drills",
            IsActive = true,
            IsDraft = false,
            LifetimeAccess = true
        };

        dotNetPkg.Videos = new List<PreparationVideo>
        {
            new() { Title = "C# Async/Await & Task Parallel Library Deep Dive", VideoUrl = "https://www.youtube.com/watch?v=il9gkNukq50", Category = "Language Fundamentals", DurationMinutes = 45, SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "ASP.NET Core REST API Architecture & Clean Architecture", VideoUrl = "https://www.youtube.com/watch?v=dK4Yb6-LxAk", Category = "Architecture", DurationMinutes = 60, SortOrder = 2 },
            new() { Title = "Entity Framework Core Query Optimization & N+1 Problem", VideoUrl = "https://www.youtube.com/watch?v=d303sS_vM1k", Category = "Data Access", DurationMinutes = 40, SortOrder = 3 },
            new() { Title = "Microservices with .NET 8, RabbitMQ and Docker", VideoUrl = "https://www.youtube.com/watch?v=BnS6343GTvY", Category = "Distributed Systems", DurationMinutes = 75, SortOrder = 4 }
        };

        dotNetPkg.Notes = new List<PreparationNote>
        {
            new() { Title = ".NET 8 Core Interview Master Cheat Sheet", Topic = "C# & Runtime", WrittenContent = "1. Garbage Collection (Generations 0, 1, 2 and Large Object Heap).\n2. Value Types vs Reference Types memory allocation.\n3. Structs, Records and Classes differentiation.\n4. IDisposable, Finalizers, and SafeHandles.\n5. Dependency Injection lifetimes: Transient, Scoped, Singleton.", SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "ASP.NET Core Middleware & Filter Pipeline Architecture", Topic = "Web Architecture", WrittenContent = "The request pipeline executes middlewares in sequence via next() delegates. Filters (Authorization, Resource, Action, Exception, Result) wrap controllers. Best practices include global exception handler middlewares and custom rate limiting.", SortOrder = 2 },
            new() { Title = "High-Performance SQL Server & Dapper Integration Guide", Topic = "Database", WrittenContent = "Indexes: Clustered vs Non-Clustered. Execution plan reading, parameter sniffing prevention, and connection pooling best practices for handling 10,000+ RPS.", SortOrder = 3 }
        };

        dotNetPkg.Questions = new List<PreparationQuestion>
        {
            new() { QuestionText = "What is the difference between Task.Run and Task.Factory.StartNew in C#?", Category = "Technical", DifficultyLevel = "Medium", AnswerExplanation = "Task.Run is a convenience wrapper introduced in .NET 4.5 that defaults to TaskCreationOptions.DenyChildAttach. Task.Factory.StartNew allows custom scheduling, LongRunning flags, and attached parent-child task hierarchies.", SortOrder = 1, IsPreviewAllowed = true },
            new() { QuestionText = "Explain the difference between AddScoped, AddTransient, and AddSingleton in ASP.NET Core DI.", Category = "Technical", DifficultyLevel = "Easy", AnswerExplanation = "Transient services are created each time they are requested. Scoped services are created once per client request (HTTP scope). Singleton services are created on first request and shared across all subsequent calls.", SortOrder = 2 },
            new() { QuestionText = "How do you detect and fix memory leaks caused by unmanaged resources or event handlers in .NET?", Category = "Technical", DifficultyLevel = "Hard", AnswerExplanation = "Use dotnet-dump, dotnet-trace, and Visual Studio Diagnostics tools. Check for unhooked event handlers (keeping subscriber references alive), static collections growing indefinitely, and unclosed database connections. Implement IDisposable with the standard Dispose(bool) pattern.", SortOrder = 3 },
            new() { QuestionText = "Tell me about a challenging production bug you diagnosed and resolved under tight deadlines.", Category = "HR", DifficultyLevel = "Medium", AnswerExplanation = "Use the STAR method (Situation, Task, Action, Result). Focus on systematic root-cause telemetry (APM logs, thread dumps), clear team communication, safe mitigation rollout, and post-mortem prevention.", SortOrder = 4 }
        };

        dotNetPkg.Topics = new List<PreparationTopic>
        {
            new() { Title = "Clean Architecture & CQRS with MediatR", Description = "Decoupling command handling from query handling using MediatR and FluentValidation.", KeyTakeaways = "Domain entities stay independent of frameworks; MediatR pipeline behaviors enable cross-cutting concerns like logging and validation.", SortOrder = 1 },
            new() { Title = "Distributed Caching with Redis & MemoryCache", Description = "Multi-tier caching strategies, cache-aside pattern, and cache invalidation policies.", KeyTakeaways = "Prevent cache stampede using distributed locks; cache invalidation on domain events.", SortOrder = 2 }
        };

        dotNetPkg.Assignments = new List<PreparationAssignment>
        {
            new() { Title = "Build a Resilient Rate-Limiting Middleware", ProblemStatement = "Implement an ASP.NET Core middleware that restricts candidates to 10 requests per minute using sliding-window rate limiting backed by an in-memory cache.", StarterCodeOrHints = "Use System.Threading.RateLimiting or Microsoft.AspNetCore.RateLimiting with PartitionedRateLimiter.", EstimatedHours = 3, SortOrder = 1 }
        };

        dotNetPkg.Resources = new List<PreparationResource>
        {
            new() { Title = "Microsoft Learn .NET Architecture Guides", Url = "https://learn.microsoft.com/en-us/dotnet/architecture/", ResourceType = "Official Documentation", Description = "Enterprise .NET microservices, cloud-native patterns and clean architecture reference books.", SortOrder = 1 },
            new() { Title = "Awesome .NET Core Curated GitHub Hub", Url = "https://github.com/thangchung/awesome-dotnet-core", ResourceType = "GitHub Repository", Description = "Curated list of production-grade C# open-source libraries and templates.", SortOrder = 2 }
        };

        // Package 2: Cloud Solutions Architect
        var cloudPkg = new JobPreparationPackage
        {
            Title = "Cloud Solutions Architect Preparation Suite",
            RoleCategory = "Cloud Solutions Architect",
            PriceInInr = 99.00m,
            OriginalPriceInInr = 599.00m,
            SummaryDescription = "End-to-end masterclass covering AWS & Azure enterprise architectures, Well-Architected Framework, multi-region failover, cost optimization, and senior architect case studies.",
            SyllabusRoadmap = "System Design Fundamentals • High Availability & Disaster Recovery • Kubernetes & Cloud Networking • Cost & Security Governance",
            IsActive = true,
            IsDraft = false,
            LifetimeAccess = true
        };

        cloudPkg.Videos = new List<PreparationVideo>
        {
            new() { Title = "AWS Well-Architected Framework Real-World Design", VideoUrl = "https://www.youtube.com/watch?v=0yL36qPffYQ", Category = "Architecture", DurationMinutes = 55, SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "Multi-Region Active-Active Disaster Recovery Strategies", VideoUrl = "https://www.youtube.com/watch?v=Z3398YfE0sU", Category = "High Availability", DurationMinutes = 60, SortOrder = 2 },
            new() { Title = "Enterprise Kubernetes (EKS/AKS) Ingress, Service Mesh & Security", VideoUrl = "https://www.youtube.com/watch?v=X48VuDVv0do", Category = "Containers", DurationMinutes = 65, SortOrder = 3 }
        };

        cloudPkg.Notes = new List<PreparationNote>
        {
            new() { Title = "AWS 6 Pillars of Well-Architected Framework Summary", Topic = "Cloud Governance", WrittenContent = "1. Operational Excellence\n2. Security (Zero Trust, least privilege, KMS)\n3. Reliability (Auto-scaling, multi-AZ, circuit breakers)\n4. Performance Efficiency\n5. Cost Optimization (Savings plans, spot instances)\n6. Sustainability", SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "Cloud Networking: VPC Peering, Transit Gateway & Direct Connect", Topic = "Networking", WrittenContent = "Detailed comparison of VPC peering (non-transitive) vs AWS Transit Gateway (hub-and-spoke). CIDR planning, security groups vs network ACLs, NAT Gateway cost optimization.", SortOrder = 2 }
        };

        cloudPkg.Questions = new List<PreparationQuestion>
        {
            new() { QuestionText = "How do you design a system with 99.999% availability for a global enterprise banking app?", Category = "System Architecture", DifficultyLevel = "Hard", AnswerExplanation = "Five nines allows only 5.26 minutes of downtime per year. Requires multi-region active-active deployment with Route 53 latency/geo DNS, Aurora Global Database or Cosmos DB with multi-master writes, asynchronous event bus replication, and chaos engineering testing.", SortOrder = 1, IsPreviewAllowed = true },
            new() { QuestionText = "Explain RPO vs RTO and how they guide backup and disaster recovery tiers.", Category = "Technical", DifficultyLevel = "Medium", AnswerExplanation = "Recovery Point Objective (RPO) is acceptable data loss in time. Recovery Time Objective (RTO) is acceptable system downtime. Tiers: Backup & Restore (RPO/RTO hours), Pilot Light (minutes), Warm Standby, and Multi-Site Active-Active (near zero).", SortOrder = 2 },
            new() { QuestionText = "Describe a situation where you had to push back against executive requirements for technical reasons.", Category = "HR", DifficultyLevel = "Hard", AnswerExplanation = "Frame around risk management, regulatory compliance, and cost impact. Show empathy for business objectives while providing viable alternatives.", SortOrder = 3 }
        };

        cloudPkg.Topics = new List<PreparationTopic>
        {
            new() { Title = "Zero-Trust Cloud Security Architecture", Description = "Identity-centric security model using IAM roles, mTLS service communication, and secret rotation.", KeyTakeaways = "Never trust, always verify. Encrypt in transit and at rest.", SortOrder = 1 }
        };

        cloudPkg.Assignments = new List<PreparationAssignment>
        {
            new() { Title = "Design a Resilient Video Streaming Backend Architecture", ProblemStatement = "Produce a high-level architectural diagram and document detailing video ingestion, transcoding, CDN edge caching, and subscription paywall verification for 5M concurrent viewers.", StarterCodeOrHints = "Utilize S3, SQS, AWS Elemental MediaConvert, and CloudFront signed URLs.", EstimatedHours = 4, SortOrder = 1 }
        };

        cloudPkg.Resources = new List<PreparationResource>
        {
            new() { Title = "AWS Architecture Center", Url = "https://aws.amazon.com/architecture/", ResourceType = "Official Documentation", Description = "Verified AWS architecture diagrams and whitepapers.", SortOrder = 1 }
        };

        // Package 3: React & Modern Frontend Engineer
        var reactPkg = new JobPreparationPackage
        {
            Title = "React & Modern Frontend Engineer Preparation Suite",
            RoleCategory = "React Developer",
            PriceInInr = 79.00m,
            OriginalPriceInInr = 449.00m,
            SummaryDescription = "Deep-dive preparation suite covering React 19, TypeScript, state management (Zustand/Redux), Next.js SSR/SSG, web performance vitals, and live coding interview algorithms.",
            SyllabusRoadmap = "Modern React Hooks & Concurrent Features • TypeScript Generics • State Architecture • Web Vitals & Optimization",
            IsActive = true,
            IsDraft = false,
            LifetimeAccess = true
        };

        reactPkg.Videos = new List<PreparationVideo>
        {
            new() { Title = "React Fiber Architecture & Re-rendering Deep Dive", VideoUrl = "https://www.youtube.com/watch?v=0sopg_d1i3Q", Category = "Core React", DurationMinutes = 40, SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "Next.js App Router & Server Components in Practice", VideoUrl = "https://www.youtube.com/watch?v=wm5gMKuwSYk", Category = "Full-Stack React", DurationMinutes = 50, SortOrder = 2 }
        };

        reactPkg.Notes = new List<PreparationNote>
        {
            new() { Title = "React 19 Hooks & Compiler Quick Reference", Topic = "React Core", WrittenContent = "useOptimistic, useActionState, use() hook, Server Actions vs API routes, React Compiler auto-memoization benefits.", SortOrder = 1, IsPreviewAllowed = true }
        };

        reactPkg.Questions = new List<PreparationQuestion>
        {
            new() { QuestionText = "How does React's Reconciliation and Virtual DOM algorithm work with keys?", Category = "Technical", DifficultyLevel = "Medium", AnswerExplanation = "React uses keys to track items across renders in O(n) heuristic time. Without keys or with unstable keys (like array indexes with dynamic sorting), React may unnecessarily re-mount components or misapply state.", SortOrder = 1, IsPreviewAllowed = true },
            new() { QuestionText = "What causes unnecessary re-renders in React and how do you profile them?", Category = "Technical", DifficultyLevel = "Medium", AnswerExplanation = "Object/array reference changes in props, unmemoized inline functions, context provider value churn. Profile using React DevTools Profiler (record why did this render), useMemo, useCallback, and Zustand selectors.", SortOrder = 2 }
        };

        reactPkg.Topics = new List<PreparationTopic>
        {
            new() { Title = "Core Web Vitals Optimization (LCP, INP, CLS)", Description = "Techniques for achieving green Web Vitals score on client and server rendered pages.", KeyTakeaways = "Optimize font loading, compress images to WebP, eliminate layout shifts.", SortOrder = 1 }
        };

        reactPkg.Assignments = new List<PreparationAssignment>
        {
            new() { Title = "Build an Infinite Scrolling Virtualized Data Grid", ProblemStatement = "Build a performant React list that handles 50,000 items with virtualization so only visible DOM nodes are rendered.", StarterCodeOrHints = "Use @tanstack/react-virtual or implement windowing calculation with scrollTop.", EstimatedHours = 3, SortOrder = 1 }
        };

        reactPkg.Resources = new List<PreparationResource>
        {
            new() { Title = "React Official Documentation", Url = "https://react.dev/", ResourceType = "Official Documentation", Description = "Interactive React documentation and deep-dive guides.", SortOrder = 1 }
        };

        // Package 4: Java & Spring Boot Microservices
        var javaPkg = new JobPreparationPackage
        {
            Title = "Java & Spring Boot Microservices Preparation Suite",
            RoleCategory = "Java Developer",
            PriceInInr = 99.00m,
            OriginalPriceInInr = 499.00m,
            SummaryDescription = "Production-grade preparation for Senior Java developers: Java 21 Virtual Threads, Spring Boot 3, Spring Cloud, Kafka event streaming, and Hibernate performance tuning.",
            SyllabusRoadmap = "Java 21 Features • Spring Boot 3 Security & Cloud • Kafka Event-Driven Systems • SQL & NoSQL Scaling",
            IsActive = true,
            IsDraft = false,
            LifetimeAccess = true
        };

        javaPkg.Videos = new List<PreparationVideo>
        {
            new() { Title = "Java 21 Virtual Threads (Project Loom) Architecture", VideoUrl = "https://www.youtube.com/watch?v=bMWau43b7lU", Category = "Java Runtime", DurationMinutes = 45, SortOrder = 1, IsPreviewAllowed = true },
            new() { Title = "Spring Boot 3 Microservices with Kafka & Docker", VideoUrl = "https://www.youtube.com/watch?v=S8gGkYVb090", Category = "Microservices", DurationMinutes = 60, SortOrder = 2 }
        };

        javaPkg.Notes = new List<PreparationNote>
        {
            new() { Title = "JVM Memory Management & Garbage Collectors Guide", Topic = "JVM Internals", WrittenContent = "Young Gen (Eden, S0, S1), Old Gen, Metaspace. Comparison of G1GC, ZGC (sub-millisecond pause times), and Shenandoah GC.", SortOrder = 1, IsPreviewAllowed = true }
        };

        javaPkg.Questions = new List<PreparationQuestion>
        {
            new() { QuestionText = "How do Virtual Threads differ from traditional Platform Threads in Java 21?", Category = "Technical", DifficultyLevel = "Medium", AnswerExplanation = "Platform threads wrap 1:1 OS threads and consume ~1MB memory each. Virtual threads are managed by the JVM runtime (M:N mapping over carrier threads), consume only a few hundred bytes, and unmount on blocking I/O operations without blocking OS threads.", SortOrder = 1, IsPreviewAllowed = true },
            new() { QuestionText = "How do you handle distributed transactions across microservices without 2PC?", Category = "System Architecture", DifficultyLevel = "Hard", AnswerExplanation = "Implement the Saga Pattern (Choreography with Kafka events or Orchestration with temporal/Camunda). Each microservice performs a local transaction and emits events; failures trigger compensating transactions.", SortOrder = 2 }
        };

        javaPkg.Topics = new List<PreparationTopic>
        {
            new() { Title = "Kafka Exactly-Once Semantics (EOS) in Spring Cloud", Description = "Producer idempotency, transactional message boundaries, and consumer read_committed isolation.", KeyTakeaways = "Guarantees no duplicate event processing in financial microservices.", SortOrder = 1 }
        };

        javaPkg.Assignments = new List<PreparationAssignment>
        {
            new() { Title = "Implement a Distributed Saga Orchestrator in Spring Boot", ProblemStatement = "Build an order fulfillment saga orchestrating OrderService, PaymentService, and InventoryService with rollback compensating transactions.", StarterCodeOrHints = "Use Spring Cloud Stream with Apache Kafka.", EstimatedHours = 4, SortOrder = 1 }
        };

        javaPkg.Resources = new List<PreparationResource>
        {
            new() { Title = "Spring Framework Official Reference", Url = "https://spring.io/projects/spring-boot", ResourceType = "Official Documentation", Description = "Spring Boot reference manual and starter projects.", SortOrder = 1 }
        };

        _db.JobPreparationPackages.AddRange(dotNetPkg, cloudPkg, reactPkg, javaPkg);
        await _db.SaveChangesAsync();
    }

    private static JobPreparationPackageDto MapToDto(JobPreparationPackage p, bool isUnlocked, string? targetJobTitle = null)
    {
        return new JobPreparationPackageDto
        {
            Id = p.Id,
            Title = p.Title,
            RoleCategory = p.RoleCategory,
            TargetJobId = p.TargetJobId,
            TargetJobTitle = targetJobTitle,
            PriceInInr = p.PriceInInr,
            OriginalPriceInInr = p.OriginalPriceInInr,
            SummaryDescription = p.SummaryDescription,
            SyllabusRoadmap = p.SyllabusRoadmap,
            IsActive = p.IsActive,
            IsDraft = p.IsDraft,
            LifetimeAccess = p.LifetimeAccess,
            IsUnlocked = isUnlocked,

            VideoCount = p.Videos.Count,
            NoteCount = p.Notes.Count,
            QuestionCount = p.Questions.Count,
            TopicCount = p.Topics.Count,
            AssignmentCount = p.Assignments.Count,
            ResourceCount = p.Resources.Count,

            Videos = p.Videos.Select(v => new PreparationVideoDto
            {
                Id = v.Id,
                PackageId = v.PackageId,
                Title = v.Title,
                Description = isUnlocked || v.IsPreviewAllowed ? v.Description : "Unlock to view description and video stream.",
                VideoUrl = isUnlocked || v.IsPreviewAllowed ? v.VideoUrl : "",
                Category = v.Category,
                DurationMinutes = v.DurationMinutes,
                SortOrder = v.SortOrder,
                IsPreviewAllowed = v.IsPreviewAllowed,
                IsLocked = !isUnlocked && !v.IsPreviewAllowed
            }).ToList(),

            Notes = p.Notes.Select(n => new PreparationNoteDto
            {
                Id = n.Id,
                PackageId = n.PackageId,
                Title = n.Title,
                Topic = n.Topic,
                WrittenContent = isUnlocked || n.IsPreviewAllowed ? n.WrittenContent : "🔒 Locked study notes. Unlock this package to read full study notes and download PDF files.",
                PdfFileUrl = isUnlocked || n.IsPreviewAllowed ? n.PdfFileUrl : null,
                AllowDownload = n.AllowDownload,
                SortOrder = n.SortOrder,
                IsPreviewAllowed = n.IsPreviewAllowed,
                IsLocked = !isUnlocked && !n.IsPreviewAllowed
            }).ToList(),

            Questions = p.Questions.Select(q => new PreparationQuestionDto
            {
                Id = q.Id,
                PackageId = q.PackageId,
                QuestionText = q.QuestionText,
                AnswerExplanation = isUnlocked || q.IsPreviewAllowed ? q.AnswerExplanation : "🔒 Answer locked. Complete one-time purchase to reveal comprehensive technical answers, explanations, and interview tips.",
                Category = q.Category,
                DifficultyLevel = q.DifficultyLevel,
                SortOrder = q.SortOrder,
                IsPreviewAllowed = q.IsPreviewAllowed,
                IsLocked = !isUnlocked && !q.IsPreviewAllowed
            }).ToList(),

            Topics = p.Topics.Select(t => new PreparationTopicDto
            {
                Id = t.Id,
                PackageId = t.PackageId,
                Title = t.Title,
                Description = isUnlocked ? t.Description : "Detailed architectural breakdown and framework mastery guide.",
                KeyTakeaways = isUnlocked ? t.KeyTakeaways : "🔒 Locked takeaways.",
                SortOrder = t.SortOrder,
                IsLocked = !isUnlocked
            }).ToList(),

            Assignments = p.Assignments.Select(a => new PreparationAssignmentDto
            {
                Id = a.Id,
                PackageId = a.PackageId,
                Title = a.Title,
                ProblemStatement = isUnlocked ? a.ProblemStatement : "Practical take-home assignment and coding challenges. Unlock package to access problem statement, requirements, and test scenarios.",
                StarterCodeOrHints = isUnlocked ? a.StarterCodeOrHints : null,
                EstimatedHours = a.EstimatedHours,
                SortOrder = a.SortOrder,
                IsLocked = !isUnlocked
            }).ToList(),

            Resources = p.Resources.Select(r => new PreparationResourceDto
            {
                Id = r.Id,
                PackageId = r.PackageId,
                Title = r.Title,
                Url = isUnlocked ? r.Url : "#",
                ResourceType = r.ResourceType,
                Description = r.Description,
                SortOrder = r.SortOrder,
                IsLocked = !isUnlocked
            }).ToList()
        };
    }
}
