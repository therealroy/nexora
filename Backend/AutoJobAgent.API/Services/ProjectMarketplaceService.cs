using System.Text.Json;
using AutoJobAgent.Application.DTOs.Projects;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class ProjectMarketplaceService : IProjectMarketplaceService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;
    private readonly IServiceProvider _serviceProvider;

    public ProjectMarketplaceService(ApplicationDbContext db, IConfiguration config, IServiceProvider serviceProvider)
    {
        _db = db;
        _config = config;
        _serviceProvider = serviceProvider;
    }

    #region Public & Buyer Methods

    public async Task<List<ProjectCategoryDto>> GetCategoriesAsync(CancellationToken cancellationToken = default)
    {
        var categories = await _db.ProjectCategories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new ProjectCategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                IconName = c.IconName,
                DisplayOrder = c.DisplayOrder,
                IsActive = c.IsActive,
                ProjectCount = c.Projects.Count(p => p.IsPublished && p.Status == "Published")
            })
            .ToListAsync(cancellationToken);

        return categories;
    }

    public async Task<List<ProjectProductDto>> GetProjectsAsync(
        Guid? categoryId = null,
        string? search = null,
        bool? isFree = null,
        string? userId = null,
        CancellationToken cancellationToken = default)
    {
        var query = _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources)
            .Include(p => p.Reviews)
            .Where(p => p.IsPublished && p.Status == "Published");

        if (categoryId.HasValue && categoryId.Value != Guid.Empty)
        {
            query = query.Where(p => p.CategoryId == categoryId.Value);
        }

        if (isFree.HasValue)
        {
            query = query.Where(p => p.IsFree == isFree.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p => p.Title.ToLower().Contains(s) ||
                                     p.Technologies.ToLower().Contains(s) ||
                                     p.Subtitle.ToLower().Contains(s) ||
                                     p.ShortDescription.ToLower().Contains(s));
        }

        var list = await query
            .OrderByDescending(p => p.IsFeatured)
            .ThenByDescending(p => p.CreatedAt)
            .ToListAsync(cancellationToken);

        var purchasedProjectIds = new HashSet<Guid>();
        if (!string.IsNullOrEmpty(userId))
        {
            purchasedProjectIds = (await _db.ProjectAccessGrants
                .Where(a => a.UserId == userId && a.IsActive)
                .Select(a => a.ProjectId)
                .ToListAsync(cancellationToken))
                .ToHashSet();
        }

        return list.Select(p => MapToDto(p, purchasedProjectIds.Contains(p.Id), p.SellerId == userId)).ToList();
    }

    public async Task<ProjectProductDto?> GetProjectBySlugOrIdAsync(string identifier, string? userId = null, CancellationToken cancellationToken = default)
    {
        var isGuid = Guid.TryParse(identifier, out var idGuid);

        var project = await _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources.OrderBy(r => r.SortOrder))
            .Include(p => p.Reviews.OrderByDescending(r => r.CreatedAt))
            .FirstOrDefaultAsync(p => (isGuid && p.Id == idGuid) || p.Slug == identifier, cancellationToken);

        if (project == null) return null;

        bool hasPurchased = false;
        bool isSeller = false;
        if (!string.IsNullOrEmpty(userId))
        {
            hasPurchased = await _db.ProjectAccessGrants
                .AnyAsync(a => a.UserId == userId && a.ProjectId == project.Id && a.IsActive, cancellationToken);
            isSeller = project.SellerId == userId;
        }

        return MapToDto(project, hasPurchased, isSeller);
    }

    public async Task<List<ProjectProductDto>> GetUserPurchasedProjectsAsync(string userId, CancellationToken cancellationToken = default)
    {
        var projectIds = await _db.ProjectAccessGrants
            .Where(a => a.UserId == userId && a.IsActive)
            .Select(a => a.ProjectId)
            .Distinct()
            .ToListAsync(cancellationToken);

        var list = await _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources.OrderBy(r => r.SortOrder))
            .Include(p => p.Reviews)
            .Where(p => projectIds.Contains(p.Id))
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(cancellationToken);

        return list.Select(p => MapToDto(p, true, p.SellerId == userId)).ToList();
    }

    public async Task<ProjectPaymentOrderResult> CreateProjectOrderAsync(string userId, Guid projectId, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts.FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken);
        if (project == null)
        {
            return new ProjectPaymentOrderResult { Success = false, Message = "Project not found." };
        }

        // Check if already owned
        var existingAccess = await _db.ProjectAccessGrants
            .FirstOrDefaultAsync(a => a.UserId == userId && a.ProjectId == projectId && a.IsActive, cancellationToken);
        if (existingAccess != null)
        {
            return new ProjectPaymentOrderResult
            {
                Success = true,
                Message = "You already have access to this project.",
                IsFreeAccessGranted = true
            };
        }

        // If project is free, grant access immediately
        if (project.IsFree || project.PriceInInr <= 0)
        {
            var access = new ProjectAccess
            {
                UserId = userId,
                ProjectId = projectId,
                GrantedAt = DateTime.UtcNow,
                IsActive = true
            };
            _db.ProjectAccessGrants.Add(access);
            await _db.SaveChangesAsync(cancellationToken);

            return new ProjectPaymentOrderResult
            {
                Success = true,
                Message = "Free project unlocked successfully!",
                IsFreeAccessGranted = true,
                Amount = 0
            };
        }

        var orderId = $"ORDER_PROJ_{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
        var paymentSessionId = $"session_proj_{Guid.NewGuid():N}";

        var purchase = new ProjectPurchase
        {
            UserId = userId,
            ProjectId = projectId,
            AmountPaid = project.PriceInInr,
            Currency = "INR",
            PaymentGateway = "NEXORA Pay Gateway",
            PaymentOrderId = orderId,
            PaymentTransactionId = string.Empty,
            PaymentStatus = "PENDING",
            PurchasedAt = DateTime.UtcNow
        };

        _db.ProjectPurchases.Add(purchase);
        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectPaymentOrderResult
        {
            Success = true,
            Message = "Payment order created successfully.",
            OrderId = orderId,
            PaymentSessionId = paymentSessionId,
            Amount = project.PriceInInr,
            Currency = "INR"
        };
    }

    public async Task<bool> VerifyProjectPaymentAsync(string userId, VerifyProjectPaymentRequest request, CancellationToken cancellationToken = default)
    {
        var purchase = await _db.ProjectPurchases
            .Include(p => p.Project)
            .FirstOrDefaultAsync(p => p.PaymentOrderId == request.OrderId && p.UserId == userId, cancellationToken);

        if (purchase == null)
        {
            Log.Warning("Project purchase order not found for orderId: {OrderId}", request.OrderId);
            return false;
        }

        var txnId = $"TXN_PROJ_{DateTime.UtcNow:yyyyMMdd}_{Guid.NewGuid().ToString("N")[..8].ToUpper()}";
        purchase.PaymentStatus = "SUCCESS";
        purchase.PaymentTransactionId = txnId;
        purchase.UpdatedAt = DateTime.UtcNow;

        var existingAccess = await _db.ProjectAccessGrants
            .FirstOrDefaultAsync(a => a.UserId == userId && a.ProjectId == purchase.ProjectId, cancellationToken);

        if (existingAccess == null)
        {
            var access = new ProjectAccess
            {
                UserId = userId,
                ProjectId = purchase.ProjectId,
                PurchaseId = purchase.Id,
                GrantedAt = DateTime.UtcNow,
                IsActive = true
            };
            _db.ProjectAccessGrants.Add(access);
        }
        else
        {
            existingAccess.IsActive = true;
            existingAccess.UpdatedAt = DateTime.UtcNow;
        }

        // Increment purchase counter
        if (purchase.Project != null)
        {
            purchase.Project.PurchaseCount += 1;

            // Handle Seller Earnings & Marketplace Commission
            if (!string.IsNullOrEmpty(purchase.Project.SellerId))
            {
                var settings = await GetMarketplaceSettingsAsync(cancellationToken);
                var commissionPercent = settings.CommissionPercentage;
                var platformFee = Math.Round(purchase.AmountPaid * (commissionPercent / 100m), 2);
                var sellerAmount = purchase.AmountPaid - platformFee;

                var earning = new SellerEarning
                {
                    SellerId = purchase.Project.SellerId,
                    ProjectId = purchase.ProjectId,
                    ProjectTitle = purchase.Project.Title,
                    PurchaseId = purchase.Id,
                    OrderAmount = purchase.AmountPaid,
                    CommissionPercent = commissionPercent,
                    PlatformFee = platformFee,
                    SellerAmount = sellerAmount,
                    CreatedAt = DateTime.UtcNow
                };
                _db.SellerEarnings.Add(earning);

                // Update or create SellerWallet
                var wallet = await _db.SellerWallets.FirstOrDefaultAsync(w => w.UserId == purchase.Project.SellerId, cancellationToken);
                if (wallet == null)
                {
                    wallet = new SellerWallet
                    {
                        UserId = purchase.Project.SellerId,
                        Balance = sellerAmount,
                        TotalEarned = sellerAmount,
                        PendingPayout = 0m,
                        Currency = "INR"
                    };
                    _db.SellerWallets.Add(wallet);
                }
                else
                {
                    wallet.Balance += sellerAmount;
                    wallet.TotalEarned += sellerAmount;
                    wallet.UpdatedAt = DateTime.UtcNow;
                }

                // Notify Seller
                var sellerProfile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == purchase.Project.SellerId, cancellationToken);
                if (sellerProfile != null)
                {
                    _db.Notifications.Add(new Notification
                    {
                        UserProfileId = sellerProfile.Id,
                        Title = "🎉 Your Project Was Purchased!",
                        Message = $"Congratulations! Someone purchased '{purchase.Project.Title}' for ₹{purchase.AmountPaid:N0}. Your net earnings of ₹{sellerAmount:N0} have been credited to your wallet.",
                        Type = Domain.Enums.NotificationType.ApplicationSubmitted,
                        IsRead = false
                    });
                }
            }
        }

        // Notify Buyer
        var buyerProfile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == userId, cancellationToken);
        if (buyerProfile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = buyerProfile.Id,
                Title = "Project Unlocked Successfully",
                Message = $"You now have full access to download source code, documentation, and installation deliverables for '{purchase.Project?.Title}'.",
                Type = Domain.Enums.NotificationType.ApplicationSubmitted,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(cancellationToken);

        // Optional Email notification dispatch
        _ = Task.Run(async () =>
        {
            try
            {
                using var scope = _serviceProvider.CreateScope();
                var emailService = scope.ServiceProvider.GetService<IEmailService>();
                if (emailService != null && buyerProfile != null)
                {
                    var buyerUser = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId);
                    if (buyerUser != null && !string.IsNullOrWhiteSpace(buyerUser.Email))
                    {
                        var subject = $"✨ Order Confirmed: {purchase.Project?.Title} - NEXORA AI Marketplace";
                        var body = $@"<h2>Thank you for your purchase!</h2>
<p>Your order for <strong>{purchase.Project?.Title}</strong> has been confirmed.</p>
<p><strong>Order ID:</strong> {purchase.PaymentOrderId}<br/>
<strong>Amount Paid:</strong> ₹{purchase.AmountPaid:N2}<br/>
<strong>License:</strong> {purchase.Project?.LicenseType ?? "Standard License"}</p>
<p>You can access and download your project files anytime from your <a href='https://nexora.winpritam.dev/projects'>My Purchased Projects</a> dashboard.</p>";
                        await emailService.SendEmailAsync(buyerUser.Email, subject, body, isHtml: true);
                    }
                }
            }
            catch (Exception ex)
            {
                Log.Warning(ex, "Failed to send purchase confirmation email");
            }
        });

        return true;
    }

    public async Task<bool> IncrementProjectViewAsync(Guid projectId, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts.FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken);
        if (project == null) return false;
        project.ViewCount += 1;
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    #endregion

    #region Reviews & Ratings

    public async Task<ProjectReviewDto> AddProjectReviewAsync(
        string userId,
        string buyerName,
        Guid projectId,
        CreateProjectReviewRequest request,
        CancellationToken cancellationToken = default)
    {
        // Must have purchased to leave a review
        var hasAccess = await _db.ProjectAccessGrants.AnyAsync(a => a.UserId == userId && a.ProjectId == projectId && a.IsActive, cancellationToken);
        if (!hasAccess)
        {
            throw new UnauthorizedAccessException("Only verified purchasers can submit a review for this project.");
        }

        var existingReview = await _db.ProjectReviews.FirstOrDefaultAsync(r => r.UserId == userId && r.ProjectId == projectId, cancellationToken);
        if (existingReview != null)
        {
            existingReview.Rating = Math.Clamp(request.Rating, 1, 5);
            existingReview.ReviewText = request.ReviewText.Trim();
            existingReview.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            existingReview = new ProjectReview
            {
                ProjectId = projectId,
                UserId = userId,
                BuyerName = string.IsNullOrWhiteSpace(buyerName) ? "Verified Buyer" : buyerName,
                Rating = Math.Clamp(request.Rating, 1, 5),
                ReviewText = request.ReviewText.Trim(),
                IsApproved = true
            };
            _db.ProjectReviews.Add(existingReview);
        }

        await _db.SaveChangesAsync(cancellationToken);

        // Recalculate average rating for project
        var allReviews = await _db.ProjectReviews.Where(r => r.ProjectId == projectId && r.IsApproved).ToListAsync(cancellationToken);
        if (allReviews.Count > 0)
        {
            var project = await _db.ProjectProducts.FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken);
            if (project != null)
            {
                project.Rating = Math.Round(allReviews.Average(r => r.Rating), 1);
                await _db.SaveChangesAsync(cancellationToken);
            }
        }

        return new ProjectReviewDto
        {
            Id = existingReview.Id,
            ProjectId = existingReview.ProjectId,
            UserId = existingReview.UserId,
            BuyerName = existingReview.BuyerName,
            Rating = existingReview.Rating,
            ReviewText = existingReview.ReviewText,
            CreatedAt = existingReview.CreatedAt
        };
    }

    public async Task<List<ProjectReviewDto>> GetProjectReviewsAsync(Guid projectId, CancellationToken cancellationToken = default)
    {
        return await _db.ProjectReviews
            .Where(r => r.ProjectId == projectId && r.IsApproved)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ProjectReviewDto
            {
                Id = r.Id,
                ProjectId = r.ProjectId,
                UserId = r.UserId,
                BuyerName = r.BuyerName,
                Rating = r.Rating,
                ReviewText = r.ReviewText,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync(cancellationToken);
    }

    #endregion

    #region Seller Methods

    public async Task<ProjectProductDto> SubmitProjectAsync(
        string userId,
        string userName,
        string userEmail,
        SubmitProjectRequest request,
        CancellationToken cancellationToken = default)
    {
        var settings = await GetMarketplaceSettingsAsync(cancellationToken);
        if (request.PriceInInr < settings.MinProjectPrice || request.PriceInInr > settings.MaxProjectPrice)
        {
            throw new ArgumentException($"Project price must be between ₹{settings.MinProjectPrice:N0} and ₹{settings.MaxProjectPrice:N0}.");
        }

        var baseSlug = GenerateSlug(request.Title);
        var slug = baseSlug;
        var counter = 1;
        while (await _db.ProjectProducts.AnyAsync(p => p.Slug == slug, cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }

        int discountPercent = 0;
        if (request.OriginalPriceInInr.HasValue && request.OriginalPriceInInr.Value > request.PriceInInr)
        {
            discountPercent = (int)Math.Round((1 - (request.PriceInInr / request.OriginalPriceInInr.Value)) * 100);
        }

        var initialStatus = settings.AutoApproveProjects ? "Published" : "Pending Review";
        var isPublished = settings.AutoApproveProjects;

        var project = new ProjectProduct
        {
            Title = request.Title.Trim(),
            Subtitle = request.ShortDescription.Trim(),
            ShortDescription = request.ShortDescription.Trim(),
            Slug = slug,
            CategoryId = request.CategoryId,
            SellerId = userId,
            SellerName = string.IsNullOrWhiteSpace(userName) ? "Independent Developer" : userName,
            SellerEmail = userEmail,
            PriceInInr = request.PriceInInr,
            OriginalPriceInInr = request.OriginalPriceInInr,
            DiscountPercentage = discountPercent,
            IsFree = request.PriceInInr <= 0,
            BadgeText = "Community Project",
            ThumbnailUrl = string.IsNullOrWhiteSpace(request.ThumbnailUrl)
                ? "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80"
                : request.ThumbnailUrl,
            DemoVideoUrl = request.DemoVideoUrl ?? string.Empty,
            LivePreviewUrl = request.LivePreviewUrl,
            GithubUrl = request.GithubUrl,
            LicenseType = string.IsNullOrWhiteSpace(request.LicenseType) ? "Standard License" : request.LicenseType,
            CustomLicenseDetails = request.CustomLicenseDetails,
            Technologies = request.Technologies.Trim(),
            OverviewDescription = request.OverviewDescription.Trim(),
            FeaturesList = request.FeaturesList.Trim(),
            SystemRequirements = request.SystemRequirements ?? "Modern Web Browser / Runtime environment",
            DeliverablesIncluded = request.DeliverablesIncluded ?? "Full Source Code (ZIP), Setup Documentation, Readme Guide",
            DifficultyLevel = request.DifficultyLevel,
            ZipFileUrl = request.ZipFileUrl,
            DocumentationUrl = request.DocumentationUrl,
            InstallationGuide = request.InstallationGuide,
            DatabaseFileUrl = request.DatabaseFileUrl,
            ScreenshotsJson = request.Screenshots.Count > 0 ? JsonSerializer.Serialize(request.Screenshots) : null,
            Rating = 5.0,
            PurchaseCount = 0,
            ViewCount = 0,
            Status = initialStatus,
            IsPublished = isPublished,
            IsFeatured = false
        };

        // Attach resources
        if (!string.IsNullOrWhiteSpace(request.ZipFileUrl))
        {
            project.Resources.Add(new ProjectResource
            {
                ResourceName = "Source Code (ZIP Archive)",
                ResourceType = "Source Code (ZIP)",
                FileUrl = request.ZipFileUrl,
                FileSize = "ZIP Archive",
                IsPreviewAllowed = false,
                SortOrder = 1
            });
        }

        if (!string.IsNullOrWhiteSpace(request.DocumentationUrl))
        {
            project.Resources.Add(new ProjectResource
            {
                ResourceName = "Project Documentation (PDF)",
                ResourceType = "Project Report (PDF)",
                FileUrl = request.DocumentationUrl,
                FileSize = "PDF Document",
                IsPreviewAllowed = true,
                SortOrder = 2
            });
        }

        if (!string.IsNullOrWhiteSpace(request.DatabaseFileUrl))
        {
            project.Resources.Add(new ProjectResource
            {
                ResourceName = "Database Schema / Dump",
                ResourceType = "Database File",
                FileUrl = request.DatabaseFileUrl,
                FileSize = "SQL / DB File",
                IsPreviewAllowed = false,
                SortOrder = 3
            });
        }

        _db.ProjectProducts.Add(project);

        // Notify Admin of new submission
        var adminProfile = await _db.UserProfiles.FirstOrDefaultAsync(cancellationToken);
        if (adminProfile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = adminProfile.Id,
                Title = "New Marketplace Project Submitted",
                Message = $"{userName} submitted '{project.Title}' for review in the Project Marketplace.",
                Type = Domain.Enums.NotificationType.ApplicationSubmitted,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(cancellationToken);
        return MapToDto(project, hasPurchased: false, isSeller: true);
    }

    public async Task<ProjectProductDto> ResubmitProjectAsync(
        string userId,
        Guid projectId,
        SubmitProjectRequest request,
        CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts
            .Include(p => p.Resources)
            .FirstOrDefaultAsync(p => p.Id == projectId && p.SellerId == userId, cancellationToken)
            ?? throw new KeyNotFoundException("Project not found or you are not authorized to edit it.");

        project.Title = request.Title.Trim();
        project.Subtitle = request.ShortDescription.Trim();
        project.ShortDescription = request.ShortDescription.Trim();
        project.CategoryId = request.CategoryId;
        project.PriceInInr = request.PriceInInr;
        project.OriginalPriceInInr = request.OriginalPriceInInr;
        project.LicenseType = request.LicenseType;
        project.CustomLicenseDetails = request.CustomLicenseDetails;
        project.Technologies = request.Technologies.Trim();
        project.OverviewDescription = request.OverviewDescription.Trim();
        project.FeaturesList = request.FeaturesList.Trim();
        project.SystemRequirements = request.SystemRequirements ?? project.SystemRequirements;
        project.DeliverablesIncluded = request.DeliverablesIncluded ?? project.DeliverablesIncluded;
        project.DifficultyLevel = request.DifficultyLevel;
        project.DemoVideoUrl = request.DemoVideoUrl ?? project.DemoVideoUrl;
        project.LivePreviewUrl = request.LivePreviewUrl ?? project.LivePreviewUrl;
        project.GithubUrl = request.GithubUrl ?? project.GithubUrl;
        project.ThumbnailUrl = !string.IsNullOrWhiteSpace(request.ThumbnailUrl) ? request.ThumbnailUrl : project.ThumbnailUrl;
        project.ZipFileUrl = request.ZipFileUrl ?? project.ZipFileUrl;
        project.DocumentationUrl = request.DocumentationUrl ?? project.DocumentationUrl;
        project.InstallationGuide = request.InstallationGuide ?? project.InstallationGuide;
        project.DatabaseFileUrl = request.DatabaseFileUrl ?? project.DatabaseFileUrl;

        if (request.Screenshots.Count > 0)
        {
            project.ScreenshotsJson = JsonSerializer.Serialize(request.Screenshots);
        }

        // Reset status to Pending Review after edits
        project.Status = "Pending Review";
        project.AdminFeedback = null;
        project.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return MapToDto(project, hasPurchased: false, isSeller: true);
    }

    public async Task<SellerDashboardDto> GetSellerDashboardAsync(string userId, CancellationToken cancellationToken = default)
    {
        var projects = await _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources)
            .Include(p => p.Reviews)
            .Where(p => p.SellerId == userId)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(cancellationToken);

        var wallet = await _db.SellerWallets.FirstOrDefaultAsync(w => w.UserId == userId, cancellationToken);
        var earnings = await _db.SellerEarnings
            .Where(e => e.SellerId == userId)
            .OrderByDescending(e => e.CreatedAt)
            .Take(15)
            .ToListAsync(cancellationToken);

        var payouts = await _db.SellerPayouts
            .Where(p => p.SellerId == userId)
            .OrderByDescending(p => p.RequestedAt)
            .Take(15)
            .ToListAsync(cancellationToken);

        var totalSubmitted = projects.Count;
        var approvedCount = projects.Count(p => p.Status == "Published" || p.Status == "Approved");
        var pendingCount = projects.Count(p => p.Status == "Pending Review" || p.Status == "Under Review");
        var totalSales = projects.Sum(p => p.PurchaseCount);
        var grossRev = earnings.Sum(e => e.OrderAmount);
        var totalComm = earnings.Sum(e => e.PlatformFee);
        var netEarn = earnings.Sum(e => e.SellerAmount);

        return new SellerDashboardDto
        {
            TotalProjectsSubmitted = totalSubmitted,
            ApprovedProjectsCount = approvedCount,
            PendingProjectsCount = pendingCount,
            TotalSalesCount = totalSales,
            GrossRevenue = grossRev,
            TotalCommission = totalComm,
            NetEarnings = netEarn,
            AvailableBalance = wallet?.Balance ?? 0m,
            PendingPayoutAmount = wallet?.PendingPayout ?? 0m,
            Projects = projects.Select(p => MapToDto(p, hasPurchased: false, isSeller: true)).ToList(),
            RecentEarnings = earnings.Select(e => new SellerEarningDto
            {
                Id = e.Id,
                ProjectId = e.ProjectId,
                ProjectTitle = e.ProjectTitle,
                OrderAmount = e.OrderAmount,
                CommissionPercent = e.CommissionPercent,
                PlatformFee = e.PlatformFee,
                SellerAmount = e.SellerAmount,
                CreatedAt = e.CreatedAt
            }).ToList(),
            RecentPayouts = payouts.Select(p => new SellerPayoutDto
            {
                Id = p.Id,
                SellerId = p.SellerId,
                SellerName = p.SellerName,
                Amount = p.Amount,
                PayoutMethod = p.PayoutMethod,
                AccountDetails = p.AccountDetails,
                Status = p.Status,
                AdminNotes = p.AdminNotes,
                TransactionReference = p.TransactionReference,
                RequestedAt = p.RequestedAt,
                ProcessedAt = p.ProcessedAt
            }).ToList()
        };
    }

    public async Task<List<ProjectProductDto>> GetSellerProjectsAsync(string userId, CancellationToken cancellationToken = default)
    {
        var list = await _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources)
            .Include(p => p.Reviews)
            .Where(p => p.SellerId == userId)
            .OrderByDescending(p => p.CreatedAt)
            .ToListAsync(cancellationToken);

        return list.Select(p => MapToDto(p, hasPurchased: false, isSeller: true)).ToList();
    }

    public async Task<SellerPayoutDto> RequestPayoutAsync(
        string userId,
        string userName,
        RequestPayoutRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.Amount < 500m)
        {
            throw new ArgumentException("Minimum payout withdrawal amount is ₹500.");
        }

        var wallet = await _db.SellerWallets.FirstOrDefaultAsync(w => w.UserId == userId, cancellationToken);
        if (wallet == null || wallet.Balance < request.Amount)
        {
            throw new InvalidOperationException($"Insufficient balance. Your available balance is ₹{wallet?.Balance ?? 0:N2}.");
        }

        wallet.Balance -= request.Amount;
        wallet.PendingPayout += request.Amount;
        wallet.UpdatedAt = DateTime.UtcNow;

        var payout = new SellerPayout
        {
            SellerId = userId,
            SellerName = string.IsNullOrWhiteSpace(userName) ? "Seller" : userName,
            Amount = request.Amount,
            PayoutMethod = request.PayoutMethod,
            AccountDetails = request.AccountDetails.Trim(),
            Status = "Pending",
            RequestedAt = DateTime.UtcNow
        };

        _db.SellerPayouts.Add(payout);
        await _db.SaveChangesAsync(cancellationToken);

        return new SellerPayoutDto
        {
            Id = payout.Id,
            SellerId = payout.SellerId,
            SellerName = payout.SellerName,
            Amount = payout.Amount,
            PayoutMethod = payout.PayoutMethod,
            AccountDetails = payout.AccountDetails,
            Status = payout.Status,
            RequestedAt = payout.RequestedAt
        };
    }

    public async Task<List<SellerPayoutDto>> GetSellerPayoutsAsync(string userId, CancellationToken cancellationToken = default)
    {
        return await _db.SellerPayouts
            .Where(p => p.SellerId == userId)
            .OrderByDescending(p => p.RequestedAt)
            .Select(p => new SellerPayoutDto
            {
                Id = p.Id,
                SellerId = p.SellerId,
                SellerName = p.SellerName,
                Amount = p.Amount,
                PayoutMethod = p.PayoutMethod,
                AccountDetails = p.AccountDetails,
                Status = p.Status,
                AdminNotes = p.AdminNotes,
                TransactionReference = p.TransactionReference,
                RequestedAt = p.RequestedAt,
                ProcessedAt = p.ProcessedAt
            })
            .ToListAsync(cancellationToken);
    }

    #endregion

    #region Admin Methods

    public async Task<List<ProjectProductDto>> GetAdminProjectsAsync(string? status = null, string? search = null, CancellationToken cancellationToken = default)
    {
        var query = _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources)
            .Include(p => p.Reviews)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
        {
            var s = status.Trim().ToLower();
            query = query.Where(p => p.Status.ToLower() == s);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p => p.Title.ToLower().Contains(s) ||
                                     p.Technologies.ToLower().Contains(s) ||
                                     p.SellerName.ToLower().Contains(s));
        }

        var list = await query.OrderByDescending(p => p.CreatedAt).ToListAsync(cancellationToken);
        return list.Select(p => MapToDto(p, hasPurchased: true, isSeller: false)).ToList();
    }

    public async Task<ProjectProductDto> UpdateProjectStatusAsync(Guid id, UpdateProjectStatusRequest request, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts
            .Include(p => p.Category)
            .Include(p => p.Resources)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException("Project not found.");

        project.Status = request.Status;
        project.AdminFeedback = request.AdminFeedback;

        if (request.ApprovedPriceInInr.HasValue && request.ApprovedPriceInInr.Value > 0)
        {
            project.PriceInInr = request.ApprovedPriceInInr.Value;
        }

        if (request.IsFeatured.HasValue)
        {
            project.IsFeatured = request.IsFeatured.Value;
        }

        if (request.Status == "Approved" || request.Status == "Published")
        {
            project.IsPublished = true;
        }
        else if (request.Status == "Rejected" || request.Status == "Suspended")
        {
            project.IsPublished = false;
        }

        project.UpdatedAt = DateTime.UtcNow;

        // Notify seller about status update
        if (!string.IsNullOrEmpty(project.SellerId))
        {
            var sellerProfile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == project.SellerId, cancellationToken);
            if (sellerProfile != null)
            {
                string noteTitle = request.Status switch
                {
                    "Published" or "Approved" => "🎉 Your Project Has Been Approved!",
                    "Rejected" => "⚠️ Project Submission Update",
                    "Changes Requested" => "✏️ Modifications Requested For Your Project",
                    _ => $"Project Status: {request.Status}"
                };

                string noteMsg = request.Status switch
                {
                    "Published" or "Approved" => $"Great news! Your project '{project.Title}' has been approved and published to the marketplace.",
                    "Changes Requested" => $"The review team requested modifications on '{project.Title}'. Notes: {request.AdminFeedback ?? "Please review and resubmit."}",
                    "Rejected" => $"Your project '{project.Title}' was not approved. Reason: {request.AdminFeedback ?? "Does not meet guidelines."}",
                    _ => $"Status of '{project.Title}' updated to {request.Status}."
                };

                _db.Notifications.Add(new Notification
                {
                    UserProfileId = sellerProfile.Id,
                    Title = noteTitle,
                    Message = noteMsg,
                    Type = Domain.Enums.NotificationType.ApplicationSubmitted,
                    IsRead = false
                });
            }
        }

        await _db.SaveChangesAsync(cancellationToken);
        return MapToDto(project, hasPurchased: true, isSeller: false);
    }

    public async Task<MarketplaceSettingsDto> GetMarketplaceSettingsAsync(CancellationToken cancellationToken = default)
    {
        var settings = await _db.MarketplaceSettings.FirstOrDefaultAsync(cancellationToken);
        if (settings == null)
        {
            settings = new MarketplaceSetting
            {
                CommissionPercentage = 10.00m,
                MinProjectPrice = 99.00m,
                MaxProjectPrice = 50000.00m,
                AutoApproveProjects = false,
                AdminAlertEmail = "support@nexora-ai.com"
            };
            _db.MarketplaceSettings.Add(settings);
            await _db.SaveChangesAsync(cancellationToken);
        }

        return new MarketplaceSettingsDto
        {
            CommissionPercentage = settings.CommissionPercentage,
            MinProjectPrice = settings.MinProjectPrice,
            MaxProjectPrice = settings.MaxProjectPrice,
            AutoApproveProjects = settings.AutoApproveProjects,
            AdminAlertEmail = settings.AdminAlertEmail
        };
    }

    public async Task<MarketplaceSettingsDto> UpdateMarketplaceSettingsAsync(MarketplaceSettingsDto dto, CancellationToken cancellationToken = default)
    {
        var settings = await _db.MarketplaceSettings.FirstOrDefaultAsync(cancellationToken);
        if (settings == null)
        {
            settings = new MarketplaceSetting();
            _db.MarketplaceSettings.Add(settings);
        }

        settings.CommissionPercentage = Math.Clamp(dto.CommissionPercentage, 0m, 50m);
        settings.MinProjectPrice = Math.Max(0m, dto.MinProjectPrice);
        settings.MaxProjectPrice = Math.Max(settings.MinProjectPrice, dto.MaxProjectPrice);
        settings.AutoApproveProjects = dto.AutoApproveProjects;
        settings.AdminAlertEmail = string.IsNullOrWhiteSpace(dto.AdminAlertEmail) ? "support@nexora-ai.com" : dto.AdminAlertEmail.Trim();
        settings.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        return dto;
    }

    public async Task<List<SellerPayoutDto>> GetAdminPayoutsAsync(CancellationToken cancellationToken = default)
    {
        return await _db.SellerPayouts
            .OrderByDescending(p => p.RequestedAt)
            .Select(p => new SellerPayoutDto
            {
                Id = p.Id,
                SellerId = p.SellerId,
                SellerName = p.SellerName,
                Amount = p.Amount,
                PayoutMethod = p.PayoutMethod,
                AccountDetails = p.AccountDetails,
                Status = p.Status,
                AdminNotes = p.AdminNotes,
                TransactionReference = p.TransactionReference,
                RequestedAt = p.RequestedAt,
                ProcessedAt = p.ProcessedAt
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<SellerPayoutDto> ProcessAdminPayoutAsync(
        Guid payoutId,
        AdminProcessPayoutRequest request,
        CancellationToken cancellationToken = default)
    {
        var payout = await _db.SellerPayouts.FirstOrDefaultAsync(p => p.Id == payoutId, cancellationToken)
            ?? throw new KeyNotFoundException("Payout request not found.");

        var wallet = await _db.SellerWallets.FirstOrDefaultAsync(w => w.UserId == payout.SellerId, cancellationToken);

        payout.Status = request.Status;
        payout.AdminNotes = request.AdminNotes;
        payout.TransactionReference = request.TransactionReference;
        payout.ProcessedAt = DateTime.UtcNow;

        if (wallet != null)
        {
            if (request.Status == "Processed" || request.Status == "Approved")
            {
                wallet.PendingPayout = Math.Max(0m, wallet.PendingPayout - payout.Amount);
            }
            else if (request.Status == "Rejected")
            {
                // Refund back to balance
                wallet.PendingPayout = Math.Max(0m, wallet.PendingPayout - payout.Amount);
                wallet.Balance += payout.Amount;
            }
            wallet.UpdatedAt = DateTime.UtcNow;
        }

        // Notify seller
        var sellerProfile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == payout.SellerId, cancellationToken);
        if (sellerProfile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = sellerProfile.Id,
                Title = request.Status == "Processed" ? "✅ Payout Processed Successfully" : $"Payout Request {request.Status}",
                Message = request.Status == "Processed"
                    ? $"Your payout of ₹{payout.Amount:N2} via {payout.PayoutMethod} has been completed. Ref: {payout.TransactionReference ?? "N/A"}"
                    : $"Your payout request for ₹{payout.Amount:N2} was marked as {request.Status}. Notes: {payout.AdminNotes ?? "None"}",
                Type = Domain.Enums.NotificationType.ApplicationSubmitted,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(cancellationToken);

        return new SellerPayoutDto
        {
            Id = payout.Id,
            SellerId = payout.SellerId,
            SellerName = payout.SellerName,
            Amount = payout.Amount,
            PayoutMethod = payout.PayoutMethod,
            AccountDetails = payout.AccountDetails,
            Status = payout.Status,
            AdminNotes = payout.AdminNotes,
            TransactionReference = payout.TransactionReference,
            RequestedAt = payout.RequestedAt,
            ProcessedAt = payout.ProcessedAt
        };
    }

    #endregion

    #region Admin Category & Project CRUD

    public async Task<ProjectCategoryDto> CreateCategoryAsync(UpsertProjectCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = new ProjectCategory
        {
            Name = request.Name,
            Slug = string.IsNullOrWhiteSpace(request.Slug) ? GenerateSlug(request.Name) : request.Slug.ToLower().Trim(),
            Description = request.Description,
            IconName = string.IsNullOrWhiteSpace(request.IconName) ? "Folder" : request.IconName,
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive
        };

        _db.ProjectCategories.Add(category);
        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectCategoryDto
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            Description = category.Description,
            IconName = category.IconName,
            DisplayOrder = category.DisplayOrder,
            IsActive = category.IsActive,
            ProjectCount = 0
        };
    }

    public async Task<ProjectCategoryDto> UpdateCategoryAsync(Guid id, UpsertProjectCategoryRequest request, CancellationToken cancellationToken = default)
    {
        var category = await _db.ProjectCategories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException("Category not found.");

        category.Name = request.Name;
        category.Slug = string.IsNullOrWhiteSpace(request.Slug) ? GenerateSlug(request.Name) : request.Slug.ToLower().Trim();
        category.Description = request.Description;
        category.IconName = request.IconName;
        category.DisplayOrder = request.DisplayOrder;
        category.IsActive = request.IsActive;
        category.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        return new ProjectCategoryDto
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            Description = category.Description,
            IconName = category.IconName,
            DisplayOrder = category.DisplayOrder,
            IsActive = category.IsActive,
            ProjectCount = await _db.ProjectProducts.CountAsync(p => p.CategoryId == category.Id, cancellationToken)
        };
    }

    public async Task<bool> DeleteCategoryAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var category = await _db.ProjectCategories.FirstOrDefaultAsync(c => c.Id == id, cancellationToken);
        if (category == null) return false;

        _db.ProjectCategories.Remove(category);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<ProjectProductDto> CreateProjectAsync(UpsertProjectProductRequest request, CancellationToken cancellationToken = default)
    {
        var slug = string.IsNullOrWhiteSpace(request.Slug) ? GenerateSlug(request.Title) : request.Slug.ToLower().Trim();
        var baseSlug = slug;
        var counter = 1;
        while (await _db.ProjectProducts.AnyAsync(p => p.Slug == slug, cancellationToken))
        {
            slug = $"{baseSlug}-{counter++}";
        }

        int discountPercent = 0;
        if (request.OriginalPriceInInr.HasValue && request.OriginalPriceInInr.Value > request.PriceInInr)
        {
            discountPercent = (int)Math.Round((1 - (request.PriceInInr / request.OriginalPriceInInr.Value)) * 100);
        }

        var project = new ProjectProduct
        {
            Title = request.Title,
            Subtitle = request.Subtitle,
            ShortDescription = !string.IsNullOrWhiteSpace(request.ShortDescription) ? request.ShortDescription : request.Subtitle,
            Slug = slug,
            CategoryId = request.CategoryId,
            SellerName = "NEXORA Curated",
            PriceInInr = request.PriceInInr,
            OriginalPriceInInr = request.OriginalPriceInInr,
            DiscountPercentage = discountPercent,
            IsFree = request.IsFree,
            BadgeText = request.BadgeText,
            ThumbnailUrl = string.IsNullOrWhiteSpace(request.ThumbnailUrl)
                ? "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80"
                : request.ThumbnailUrl,
            DemoVideoUrl = request.DemoVideoUrl,
            LivePreviewUrl = request.LivePreviewUrl,
            GithubUrl = request.GithubUrl,
            LicenseType = request.LicenseType,
            CustomLicenseDetails = request.CustomLicenseDetails,
            Technologies = request.Technologies,
            OverviewDescription = request.OverviewDescription,
            FeaturesList = request.FeaturesList,
            SystemRequirements = request.SystemRequirements,
            DeliverablesIncluded = request.DeliverablesIncluded,
            DifficultyLevel = request.DifficultyLevel,
            ZipFileUrl = request.ZipFileUrl,
            DocumentationUrl = request.DocumentationUrl,
            InstallationGuide = request.InstallationGuide,
            DatabaseFileUrl = request.DatabaseFileUrl,
            ScreenshotsJson = request.Screenshots.Count > 0 ? JsonSerializer.Serialize(request.Screenshots) : null,
            IsPublished = request.IsPublished,
            IsFeatured = request.IsFeatured,
            Status = string.IsNullOrWhiteSpace(request.Status) ? (request.IsPublished ? "Published" : "Draft") : request.Status,
            Rating = 4.9,
            PurchaseCount = 0
        };

        if (request.Resources?.Count > 0)
        {
            foreach (var r in request.Resources)
            {
                project.Resources.Add(new ProjectResource
                {
                    ResourceName = r.ResourceName,
                    ResourceType = r.ResourceType,
                    FileUrl = r.FileUrl,
                    FileSize = r.FileSize,
                    IsPreviewAllowed = r.IsPreviewAllowed,
                    SortOrder = r.SortOrder
                });
            }
        }

        _db.ProjectProducts.Add(project);
        await _db.SaveChangesAsync(cancellationToken);

        return MapToDto(project, hasPurchased: true, isSeller: false);
    }

    public async Task<ProjectProductDto> UpdateProjectAsync(Guid id, UpsertProjectProductRequest request, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts
            .Include(p => p.Resources)
            .Include(p => p.Category)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken)
            ?? throw new KeyNotFoundException("Project not found.");

        project.Title = request.Title;
        project.Subtitle = request.Subtitle;
        project.ShortDescription = !string.IsNullOrWhiteSpace(request.ShortDescription) ? request.ShortDescription : request.Subtitle;
        project.CategoryId = request.CategoryId;
        project.PriceInInr = request.PriceInInr;
        project.OriginalPriceInInr = request.OriginalPriceInInr;
        project.IsFree = request.IsFree;
        project.BadgeText = request.BadgeText;
        project.ThumbnailUrl = request.ThumbnailUrl;
        project.DemoVideoUrl = request.DemoVideoUrl;
        project.LivePreviewUrl = request.LivePreviewUrl;
        project.GithubUrl = request.GithubUrl;
        project.LicenseType = request.LicenseType;
        project.CustomLicenseDetails = request.CustomLicenseDetails;
        project.Technologies = request.Technologies;
        project.OverviewDescription = request.OverviewDescription;
        project.FeaturesList = request.FeaturesList;
        project.SystemRequirements = request.SystemRequirements;
        project.DeliverablesIncluded = request.DeliverablesIncluded;
        project.DifficultyLevel = request.DifficultyLevel;
        project.ZipFileUrl = request.ZipFileUrl;
        project.DocumentationUrl = request.DocumentationUrl;
        project.InstallationGuide = request.InstallationGuide;
        project.DatabaseFileUrl = request.DatabaseFileUrl;

        if (request.Screenshots.Count > 0)
        {
            project.ScreenshotsJson = JsonSerializer.Serialize(request.Screenshots);
        }

        project.IsPublished = request.IsPublished;
        project.IsFeatured = request.IsFeatured;
        project.Status = request.Status;
        project.UpdatedAt = DateTime.UtcNow;

        if (request.OriginalPriceInInr.HasValue && request.OriginalPriceInInr.Value > request.PriceInInr)
        {
            project.DiscountPercentage = (int)Math.Round((1 - (request.PriceInInr / request.OriginalPriceInInr.Value)) * 100);
        }

        await _db.SaveChangesAsync(cancellationToken);
        return MapToDto(project, hasPurchased: true, isSeller: false);
    }

    public async Task<bool> DeleteProjectAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);
        if (project == null) return false;

        _db.ProjectProducts.Remove(project);
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> ToggleProjectStatusAsync(Guid id, bool? isPublished = null, bool? isFeatured = null, CancellationToken cancellationToken = default)
    {
        var project = await _db.ProjectProducts.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);
        if (project == null) return false;

        if (isPublished.HasValue)
        {
            project.IsPublished = isPublished.Value;
            project.Status = isPublished.Value ? "Published" : "Suspended";
        }

        if (isFeatured.HasValue)
        {
            project.IsFeatured = isFeatured.Value;
        }

        project.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<List<ProjectOrderAdminDto>> GetAdminOrdersAsync(CancellationToken cancellationToken = default)
    {
        var settings = await GetMarketplaceSettingsAsync(cancellationToken);
        var commissionPercent = settings.CommissionPercentage;

        var list = await _db.ProjectPurchases
            .Include(p => p.Project)
            .OrderByDescending(p => p.PurchasedAt)
            .ToListAsync(cancellationToken);

        var userIds = list.Select(p => p.UserId).Distinct().ToList();
        var users = await _db.Users.Where(u => userIds.Contains(u.Id)).ToDictionaryAsync(u => u.Id, u => u.Email, cancellationToken);

        return list.Select(p =>
        {
            var platformFee = Math.Round(p.AmountPaid * (commissionPercent / 100m), 2);
            var sellerAmount = p.AmountPaid - platformFee;

            return new ProjectOrderAdminDto
            {
                Id = p.Id,
                UserId = p.UserId,
                UserEmail = users.TryGetValue(p.UserId, out var email) ? (email ?? "user@nexora.ai") : "user@nexora.ai",
                ProjectId = p.ProjectId,
                ProjectTitle = p.Project?.Title ?? "Project",
                AmountPaid = p.AmountPaid,
                PlatformFee = platformFee,
                SellerAmount = sellerAmount,
                Currency = p.Currency,
                PaymentOrderId = p.PaymentOrderId,
                PaymentStatus = p.PaymentStatus,
                PurchasedAt = p.PurchasedAt
            };
        }).ToList();
    }

    #endregion

    #region Helper Mapper

    private static ProjectProductDto MapToDto(ProjectProduct p, bool hasPurchased = false, bool isSeller = false)
    {
        var screenshots = new List<string>();
        if (!string.IsNullOrWhiteSpace(p.ScreenshotsJson))
        {
            try
            {
                screenshots = JsonSerializer.Deserialize<List<string>>(p.ScreenshotsJson) ?? new();
            }
            catch { /* ignore json parse */ }
        }

        if (screenshots.Count == 0 && !string.IsNullOrWhiteSpace(p.ThumbnailUrl))
        {
            screenshots.Add(p.ThumbnailUrl);
        }

        var reviews = p.Reviews?
            .Where(r => r.IsApproved)
            .Select(r => new ProjectReviewDto
            {
                Id = r.Id,
                ProjectId = r.ProjectId,
                UserId = r.UserId,
                BuyerName = r.BuyerName,
                Rating = r.Rating,
                ReviewText = r.ReviewText,
                CreatedAt = r.CreatedAt
            })
            .ToList() ?? new();

        var resources = p.Resources?
            .OrderBy(r => r.SortOrder)
            .Select(r => new ProjectResourceDto
            {
                Id = r.Id,
                ProjectId = r.ProjectId,
                ResourceName = r.ResourceName,
                ResourceType = r.ResourceType,
                // Hide file URL if user hasn't purchased and is not the seller
                FileUrl = (hasPurchased || isSeller || r.IsPreviewAllowed) ? r.FileUrl : string.Empty,
                FileSize = r.FileSize,
                IsPreviewAllowed = r.IsPreviewAllowed,
                SortOrder = r.SortOrder
            })
            .ToList() ?? new();

        return new ProjectProductDto
        {
            Id = p.Id,
            Title = p.Title,
            Subtitle = p.Subtitle,
            ShortDescription = !string.IsNullOrWhiteSpace(p.ShortDescription) ? p.ShortDescription : p.Subtitle,
            Slug = p.Slug,
            CategoryId = p.CategoryId,
            CategoryName = p.Category?.Name ?? "General",
            SellerId = p.SellerId,
            SellerName = !string.IsNullOrWhiteSpace(p.SellerName) ? p.SellerName : "NEXORA Team",
            SellerEmail = p.SellerEmail,
            PriceInInr = p.PriceInInr,
            OriginalPriceInInr = p.OriginalPriceInInr,
            DiscountPercentage = p.DiscountPercentage > 0 ? p.DiscountPercentage :
                (p.OriginalPriceInInr.HasValue && p.OriginalPriceInInr > p.PriceInInr
                    ? (int)Math.Round((1 - (p.PriceInInr / p.OriginalPriceInInr.Value)) * 100)
                    : 0),
            IsFree = p.IsFree,
            BadgeText = p.BadgeText,
            ThumbnailUrl = p.ThumbnailUrl,
            DemoVideoUrl = p.DemoVideoUrl,
            LivePreviewUrl = p.LivePreviewUrl,
            GithubUrl = p.GithubUrl,
            LicenseType = p.LicenseType ?? "Standard License",
            CustomLicenseDetails = p.CustomLicenseDetails,
            Technologies = p.Technologies,
            OverviewDescription = p.OverviewDescription,
            FeaturesList = p.FeaturesList,
            SystemRequirements = p.SystemRequirements,
            DeliverablesIncluded = p.DeliverablesIncluded,
            DifficultyLevel = p.DifficultyLevel,
            ZipFileUrl = (hasPurchased || isSeller) ? p.ZipFileUrl : null,
            DocumentationUrl = (hasPurchased || isSeller) ? p.DocumentationUrl : null,
            InstallationGuide = (hasPurchased || isSeller) ? p.InstallationGuide : null,
            DatabaseFileUrl = (hasPurchased || isSeller) ? p.DatabaseFileUrl : null,
            Screenshots = screenshots,
            Rating = p.Rating,
            PurchaseCount = p.PurchaseCount,
            ViewCount = p.ViewCount,
            Status = p.Status,
            AdminFeedback = p.AdminFeedback,
            IsPublished = p.IsPublished,
            IsFeatured = p.IsFeatured,
            HasPurchased = hasPurchased,
            IsSeller = isSeller,
            CreatedAt = p.CreatedAt,
            Resources = resources,
            Reviews = reviews,
            ReviewCount = reviews.Count
        };
    }

    private static string GenerateSlug(string title)
    {
        var slug = title.ToLower().Trim();
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"[^a-z0-9\s-]", "");
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"\s+", "-").Trim('-');
        return string.IsNullOrWhiteSpace(slug) ? "project-" + Guid.NewGuid().ToString("N")[..6] : slug;
    }

    #endregion
}
