using System.Reflection;
using System.Text;
using AutoJobAgent.API.Middleware;
using AutoJobAgent.Application.DTOs.Email;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Application.Validators;
using AutoJobAgent.Domain.Interfaces;
using AutoJobAgent.Infrastructure.AI;
using AutoJobAgent.Infrastructure.BackgroundJobs;
using AutoJobAgent.Infrastructure.Identity;
using AutoJobAgent.Infrastructure.JobSources;
using AutoJobAgent.Infrastructure.Persistence;
using AutoJobAgent.Infrastructure.Persistence.Repositories;
using AutoJobAgent.Infrastructure.Services;
using AutoJobAgent.Infrastructure.Storage;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// 1. Serilog Setup
Log.Logger = new LoggerConfiguration()
    .ReadFrom.Configuration(builder.Configuration)
    .Enrich.FromLogContext()
    .CreateLogger();

builder.Host.UseSerilog();

// 2. Database Context (SQL Server with SQLite fallback toggle)
bool useSqlite = builder.Configuration.GetValue<bool>("UseSqlite", false);
builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    if (useSqlite)
    {
        var sqliteConn = builder.Configuration.GetConnectionString("SqliteConnection") ?? "Data Source=AutoJobAgent.db";
        options.UseSqlite(sqliteConn);
    }
    else
    {
        var sqlConn = builder.Configuration.GetConnectionString("DefaultConnection");
        options.UseSqlServer(sqlConn);
    }

    options.ConfigureWarnings(warnings =>
        warnings.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
});

// 3. Identity Setup
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireLowercase = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequiredLength = 6;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// 4. JWT Authentication Setup
var jwtSettings = builder.Configuration.GetSection("Jwt");
var secretKey = jwtSettings["Secret"] ?? "SuperSecretKeyForJobAgentApplicationSystem2026!#$AutoJobAgentLTS";
var key = Encoding.UTF8.GetBytes(secretKey);

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(key),
        ValidateIssuer = true,
        ValidIssuer = jwtSettings["Issuer"] ?? "AutoJobAgentAPI",
        ValidateAudience = true,
        ValidAudience = jwtSettings["Audience"] ?? "AutoJobAgentClient",
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromMinutes(5)
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();
            if (!string.IsNullOrEmpty(authHeader) && authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
            {
                var tokenStr = authHeader.Substring("Bearer ".Length).Trim();
                if (!tokenStr.Contains(".") || tokenStr == "undefined" || tokenStr == "null")
                {
                    // Ignore malformed tokens so Microsoft JwtBearerHandler will not throw SecurityTokenMalformedException
                    context.Token = null;
                    return Task.CompletedTask;
                }
            }
            if (string.IsNullOrEmpty(authHeader))
            {
                var queryToken = context.Request.Query["access_token"].FirstOrDefault();
                if (!string.IsNullOrEmpty(queryToken) && queryToken.Contains("."))
                {
                    context.Token = queryToken;
                }
            }
            return Task.CompletedTask;
        },
        OnAuthenticationFailed = context =>
        {
            Serilog.Log.Warning(context.Exception, "JWT Authentication warning on {Path}", context.Request.Path);
            return Task.CompletedTask;
        },
        OnChallenge = async context =>
        {
            context.HandleResponse();
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            context.Response.ContentType = "application/json";
            var responsePayload = AutoJobAgent.Application.Common.ApiResponse<object>.FailureResponse(
                "Unauthorized request. Access token is missing or invalid.",
                errors: new List<string> { "Unauthorized request." },
                statusCode: 401
            );
            await context.Response.WriteAsync(System.Text.Json.JsonSerializer.Serialize(responsePayload));
        },
        OnForbidden = async context =>
        {
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            context.Response.ContentType = "application/json";
            var responsePayload = AutoJobAgent.Application.Common.ApiResponse<object>.FailureResponse(
                "You do not have permission to access this resource.",
                errors: new List<string> { "Forbidden access." },
                statusCode: 403
            );
            await context.Response.WriteAsync(System.Text.Json.JsonSerializer.Serialize(responsePayload));
        }
    };
});

// 5. Dependency Injection Registration
builder.Services.AddHttpClient();
builder.Services.AddScoped(typeof(IRepository<>), typeof(Repository<>));
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IApiService, ApiService>();
builder.Services.AddScoped<IAdminApiService, AdminApiService>();
builder.Services.AddScoped<IJobApiSyncService, JobApiSyncService>();

// Email Settings & Gmail SMTP Service
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection(EmailSettings.SectionName));
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IApplicationEmailConfirmationService, EmailConfirmationService>();

builder.Services.AddScoped<IFileStorageService, LocalFileStorageService>();
builder.Services.AddScoped<IDuplicateDetectionService, DuplicateDetectionService>();
builder.Services.AddScoped<IJobMatchingService, AIJobMatchingService>();
builder.Services.AddScoped<AutoJobAgent.Infrastructure.AI.AIResumeParserService>();
builder.Services.AddScoped<IJobPreparationService, JobPreparationService>();
builder.Services.AddScoped<ISeoService, SeoService>();
builder.Services.AddScoped<IProjectMarketplaceService, ProjectMarketplaceService>();
builder.Services.AddScoped<IInterviewExperienceService, InterviewExperienceService>();
builder.Services.AddScoped<ISupportTicketService, SupportTicketService>();
builder.Services.AddScoped<IBrandingService, BrandingService>();
builder.Services.AddScoped<IAiToolService, AiToolService>();
builder.Services.AddScoped<IEarningService, EarningService>();
builder.Services.AddScoped<ISalaryService, SalaryService>();
builder.Services.AddScoped<ICoverLetterService, CoverLetterService>();
builder.Services.AddScoped<ICareerRoadmapService, CareerRoadmapService>();

// Register Modular Job Source Connectors across all active platforms
builder.Services.AddScoped<IJobSourceConnector, IndeedConnector>();
builder.Services.AddScoped<IJobSourceConnector, LinkedInConnector>();
builder.Services.AddScoped<IJobSourceConnector, NaukriConnector>();
builder.Services.AddScoped<IJobSourceConnector, WorkIndiaConnector>();
builder.Services.AddScoped<IJobSourceConnector, SupersetConnector>();
builder.Services.AddScoped<IJobSourceConnector, CompanyCareerConnector>();
builder.Services.AddScoped<IJobSourceConnector, StartupCareerConnector>();
builder.Services.AddScoped<IJobSourceConnector, ApnaConnector>();
builder.Services.AddScoped<IJobSourceConnector, LiveJobApiConnector>();
builder.Services.AddScoped<IJobSourceConnector, IndiaJobConnector>();

// Register Background Hosted Services
builder.Services.AddHostedService<JobDiscoveryBackgroundService>();
builder.Services.AddHostedService<DailyReportBackgroundService>();

// Register FluentValidation
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<RegisterRequestValidator>();

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = null;
    });
builder.Services.AddEndpointsApiExplorer();

// 6. Swagger / OpenAPI Configuration
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "AI-Powered Job Search & Application Management API",
        Version = "v1",
        Description = "Clean Architecture RESTful Web API for AI Job Search, Resume Parsing, Job Matching, and Application Management.",
        Contact = new OpenApiContact
        {
            Name = "NEXORA AI Engineering Team",
            Email = "support@nexora-ai.internal"
        }
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Example: 'Bearer {token}'",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "https://nexora.winpritam.dev", "http://localhost:5173", "http://localhost:3000" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("NexoraCorsPolicy", p => p
        .WithOrigins(allowedOrigins)
        .AllowAnyMethod()
        .AllowAnyHeader()
        .AllowCredentials());
});

var app = builder.Build();

// 7. Auto Database Migration / Initialization & Admin Seeding
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    db.Database.EnsureCreated();

    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
    var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

    if (!roleManager.RoleExistsAsync("Admin").GetAwaiter().GetResult())
    {
        roleManager.CreateAsync(new IdentityRole("Admin")).GetAwaiter().GetResult();
    }
    if (!roleManager.RoleExistsAsync("User").GetAwaiter().GetResult())
    {
        roleManager.CreateAsync(new IdentityRole("User")).GetAwaiter().GetResult();
    }

    var adminEmail = "admin@example.com";
    var adminUser = userManager.FindByEmailAsync(adminEmail).GetAwaiter().GetResult();
    if (adminUser == null)
    {
        adminUser = new ApplicationUser
        {
            UserName = adminEmail,
            Email = adminEmail,
            EmailConfirmed = true
        };
        var createRes = userManager.CreateAsync(adminUser, "Admin@123456").GetAwaiter().GetResult();
        if (createRes.Succeeded)
        {
            userManager.AddToRoleAsync(adminUser, "Admin").GetAwaiter().GetResult();
        }
    }

    // Purge legacy demo candidate users and phantom accounts from database
    try
    {
        var demoEmails = new[]
        {
            "candidate@example.com",
            "sneha.nair@example.com",
            "ananya.d@example.com",
            "vikram.patel@example.com",
            "rahul.verma@example.com",
            "priya.sharma@example.com"
        };

        var demoProfiles = db.UserProfiles
            .Where(p => (p.Email.ToLower().EndsWith("@example.com") && p.Email.ToLower() != "admin@example.com")
                     || p.Email.ToLower().EndsWith("@autojobagent.local")
                     || p.UserId.StartsWith("cand_priya")
                     || p.UserId.StartsWith("cand_rahul")
                     || p.UserId.StartsWith("cand_ananya")
                     || p.UserId.StartsWith("cand_vikram")
                     || p.UserId.StartsWith("cand_sneha"))
            .ToList();

        if (demoProfiles.Any())
        {
            var profileIds = demoProfiles.Select(dp => dp.Id).ToList();
            var orphanApps = db.Applications.Where(a => profileIds.Contains(a.UserProfileId)).ToList();
            if (orphanApps.Any()) db.Applications.RemoveRange(orphanApps);

            var orphanResumes = db.Resumes.Where(r => profileIds.Contains(r.UserProfileId)).ToList();
            if (orphanResumes.Any()) db.Resumes.RemoveRange(orphanResumes);

            db.UserProfiles.RemoveRange(demoProfiles);
            db.SaveChanges();
            Serilog.Log.Information("Cleaned up {Count} legacy demo candidate user profiles from database.", demoProfiles.Count);
        }

        foreach (var email in demoEmails)
        {
            var demoAppUser = userManager.FindByEmailAsync(email).GetAwaiter().GetResult();
            if (demoAppUser != null && email != "admin@example.com")
            {
                userManager.DeleteAsync(demoAppUser).GetAwaiter().GetResult();
            }
        }
    }
    catch (Exception purgeEx)
    {
        Serilog.Log.Warning(purgeEx, "Failed to purge legacy demo user profiles on startup: {Message}", purgeEx.Message);
    }

    // Bootstrap Job Preparation Hub tables for SQLite
    try
    {
        db.Database.ExecuteSqlRaw(@"
            CREATE TABLE IF NOT EXISTS JobPreparationPackages (
                Id TEXT PRIMARY KEY,
                Title TEXT NOT NULL,
                RoleCategory TEXT NOT NULL,
                TargetJobId TEXT NULL,
                PriceInInr NUMERIC NOT NULL,
                OriginalPriceInInr NUMERIC NULL,
                SummaryDescription TEXT NOT NULL,
                SyllabusRoadmap TEXT NULL,
                IsActive INTEGER NOT NULL,
                IsDraft INTEGER NOT NULL,
                LifetimeAccess INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE TABLE IF NOT EXISTS PreparationVideos (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Description TEXT NULL,
                VideoUrl TEXT NOT NULL,
                Category TEXT NOT NULL,
                DurationMinutes INTEGER NOT NULL,
                SortOrder INTEGER NOT NULL,
                IsPreviewAllowed INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationNotes (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Topic TEXT NOT NULL,
                WrittenContent TEXT NULL,
                PdfFileUrl TEXT NULL,
                AllowDownload INTEGER NOT NULL,
                SortOrder INTEGER NOT NULL,
                IsPreviewAllowed INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationQuestions (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                QuestionText TEXT NOT NULL,
                AnswerExplanation TEXT NOT NULL,
                Category TEXT NOT NULL,
                DifficultyLevel TEXT NOT NULL,
                SortOrder INTEGER NOT NULL,
                IsPreviewAllowed INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationTopics (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Description TEXT NOT NULL,
                KeyTakeaways TEXT NULL,
                SortOrder INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationResources (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                Title TEXT NOT NULL,
                Url TEXT NOT NULL,
                ResourceType TEXT NOT NULL,
                Description TEXT NULL,
                SortOrder INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationAssignments (
                Id TEXT PRIMARY KEY,
                PackageId TEXT NOT NULL,
                Title TEXT NOT NULL,
                ProblemStatement TEXT NOT NULL,
                StarterCodeOrHints TEXT NULL,
                EstimatedHours INTEGER NOT NULL,
                SortOrder INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationPurchases (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                PackageId TEXT NOT NULL,
                JobId TEXT NULL,
                AmountPaid NUMERIC NOT NULL,
                Currency TEXT NOT NULL,
                PaymentGateway TEXT NOT NULL,
                PaymentOrderId TEXT NOT NULL,
                PaymentTransactionId TEXT NOT NULL,
                PaymentStatus TEXT NOT NULL,
                PurchasedAt TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE TABLE IF NOT EXISTS PreparationAccessGrants (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                PackageId TEXT NOT NULL,
                JobId TEXT NULL,
                PurchaseId TEXT NOT NULL,
                GrantedAt TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (PackageId) REFERENCES JobPreparationPackages (Id) ON DELETE CASCADE
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_PreparationAccessGrants_UserId_PackageId ON PreparationAccessGrants (UserId, PackageId);
            CREATE INDEX IF NOT EXISTS IX_PreparationPurchases_PaymentOrderId ON PreparationPurchases (PaymentOrderId);

            -- Project Marketplace Tables
            CREATE TABLE IF NOT EXISTS ProjectCategories (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Slug TEXT NOT NULL,
                Description TEXT NULL,
                IconName TEXT NOT NULL,
                DisplayOrder INTEGER NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_ProjectCategories_Slug ON ProjectCategories (Slug);

            CREATE TABLE IF NOT EXISTS ProjectProducts (
                Id TEXT PRIMARY KEY,
                Title TEXT NOT NULL,
                Subtitle TEXT NOT NULL,
                Slug TEXT NOT NULL,
                CategoryId TEXT NOT NULL,
                PriceInInr NUMERIC NOT NULL,
                OriginalPriceInInr NUMERIC NULL,
                IsFree INTEGER NOT NULL,
                BadgeText TEXT NOT NULL,
                ThumbnailUrl TEXT NOT NULL,
                DemoVideoUrl TEXT NOT NULL,
                Technologies TEXT NOT NULL,
                OverviewDescription TEXT NOT NULL,
                FeaturesList TEXT NOT NULL,
                SystemRequirements TEXT NOT NULL,
                DeliverablesIncluded TEXT NOT NULL,
                DifficultyLevel TEXT NOT NULL,
                Rating REAL NOT NULL,
                PurchaseCount INTEGER NOT NULL,
                IsPublished INTEGER NOT NULL,
                IsFeatured INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (CategoryId) REFERENCES ProjectCategories (Id) ON DELETE CASCADE
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_ProjectProducts_Slug ON ProjectProducts (Slug);
            CREATE INDEX IF NOT EXISTS IX_ProjectProducts_CategoryId ON ProjectProducts (CategoryId);

            CREATE TABLE IF NOT EXISTS ProjectResources (
                Id TEXT PRIMARY KEY,
                ProjectId TEXT NOT NULL,
                ResourceName TEXT NOT NULL,
                ResourceType TEXT NOT NULL,
                FileUrl TEXT NOT NULL,
                FileSize TEXT NOT NULL,
                IsPreviewAllowed INTEGER NOT NULL,
                SortOrder INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (ProjectId) REFERENCES ProjectProducts (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_ProjectResources_ProjectId ON ProjectResources (ProjectId);

            CREATE TABLE IF NOT EXISTS ProjectPurchases (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                ProjectId TEXT NOT NULL,
                AmountPaid NUMERIC NOT NULL,
                Currency TEXT NOT NULL,
                PaymentGateway TEXT NOT NULL,
                PaymentOrderId TEXT NOT NULL,
                PaymentTransactionId TEXT NOT NULL,
                PaymentStatus TEXT NOT NULL,
                PurchasedAt TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (ProjectId) REFERENCES ProjectProducts (Id) ON DELETE CASCADE
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_ProjectPurchases_PaymentOrderId ON ProjectPurchases (PaymentOrderId);

            CREATE TABLE IF NOT EXISTS ProjectAccessGrants (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                ProjectId TEXT NOT NULL,
                PurchaseId TEXT NULL,
                GrantedAt TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (ProjectId) REFERENCES ProjectProducts (Id) ON DELETE CASCADE
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_ProjectAccessGrants_UserId_ProjectId ON ProjectAccessGrants (UserId, ProjectId);

            -- Project Reviews
            CREATE TABLE IF NOT EXISTS ProjectReviews (
                Id TEXT PRIMARY KEY,
                ProjectId TEXT NOT NULL,
                UserId TEXT NOT NULL,
                BuyerName TEXT NOT NULL,
                Rating INTEGER NOT NULL,
                ReviewText TEXT NOT NULL,
                IsApproved INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (ProjectId) REFERENCES ProjectProducts (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_ProjectReviews_ProjectId ON ProjectReviews (ProjectId);

            -- Seller Wallets
            CREATE TABLE IF NOT EXISTS SellerWallets (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                Balance NUMERIC NOT NULL,
                TotalEarned NUMERIC NOT NULL,
                PendingPayout NUMERIC NOT NULL,
                Currency TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_SellerWallets_UserId ON SellerWallets (UserId);

            -- Seller Earnings
            CREATE TABLE IF NOT EXISTS SellerEarnings (
                Id TEXT PRIMARY KEY,
                SellerId TEXT NOT NULL,
                ProjectId TEXT NOT NULL,
                ProjectTitle TEXT NOT NULL,
                PurchaseId TEXT NOT NULL,
                OrderAmount NUMERIC NOT NULL,
                CommissionPercent NUMERIC NOT NULL,
                PlatformFee NUMERIC NOT NULL,
                SellerAmount NUMERIC NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_SellerEarnings_SellerId ON SellerEarnings (SellerId);

            -- Seller Payouts
            CREATE TABLE IF NOT EXISTS SellerPayouts (
                Id TEXT PRIMARY KEY,
                SellerId TEXT NOT NULL,
                SellerName TEXT NOT NULL,
                Amount NUMERIC NOT NULL,
                PayoutMethod TEXT NOT NULL,
                AccountDetails TEXT NOT NULL,
                Status TEXT NOT NULL,
                AdminNotes TEXT NULL,
                TransactionReference TEXT NULL,
                RequestedAt TEXT NOT NULL,
                ProcessedAt TEXT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_SellerPayouts_SellerId ON SellerPayouts (SellerId);

            -- Marketplace Settings
            CREATE TABLE IF NOT EXISTS MarketplaceSettings (
                Id TEXT PRIMARY KEY,
                CommissionPercentage NUMERIC NOT NULL,
                MinProjectPrice NUMERIC NOT NULL,
                MaxProjectPrice NUMERIC NOT NULL,
                AutoApproveProjects INTEGER NOT NULL,
                AdminAlertEmail TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );

            -- Interview Experiences Tables
            CREATE TABLE IF NOT EXISTS InterviewCompanies (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Slug TEXT NOT NULL,
                LogoUrl TEXT NOT NULL,
                Industry TEXT NOT NULL,
                Website TEXT NOT NULL,
                Description TEXT NULL,
                ExperienceCount INTEGER NOT NULL DEFAULT 0,
                QuestionCount INTEGER NOT NULL DEFAULT 0,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_InterviewCompanies_Slug ON InterviewCompanies (Slug);

            CREATE TABLE IF NOT EXISTS InterviewExperiences (
                Id TEXT PRIMARY KEY,
                Title TEXT NOT NULL,
                CompanyId TEXT NOT NULL,
                RoleTitle TEXT NOT NULL,
                Location TEXT NOT NULL,
                ExperienceLevel TEXT NOT NULL,
                DifficultyLevel TEXT NOT NULL,
                Verdict TEXT NOT NULL,
                OfferedCompensation TEXT NOT NULL,
                InterviewDate TEXT NOT NULL,
                Overview TEXT NOT NULL,
                CandidateTips TEXT NOT NULL,
                KeyTakeaways TEXT NOT NULL,
                IsPremium INTEGER NOT NULL,
                PriceInInr NUMERIC NOT NULL,
                PreviewSnippet TEXT NOT NULL,
                SubmittedByUserId TEXT NULL,
                CandidateDisplayName TEXT NULL,
                ModerationStatus TEXT NOT NULL,
                IsPublished INTEGER NOT NULL,
                IsFeatured INTEGER NOT NULL,
                ViewCount INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (CompanyId) REFERENCES InterviewCompanies (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_InterviewExperiences_CompanyId ON InterviewExperiences (CompanyId);
            CREATE INDEX IF NOT EXISTS IX_InterviewExperiences_ModerationStatus ON InterviewExperiences (ModerationStatus);

            CREATE TABLE IF NOT EXISTS InterviewRounds (
                Id TEXT PRIMARY KEY,
                ExperienceId TEXT NOT NULL,
                RoundNumber INTEGER NOT NULL,
                RoundName TEXT NOT NULL,
                RoundType TEXT NOT NULL,
                DurationMinutes TEXT NOT NULL,
                Difficulty TEXT NOT NULL,
                Description TEXT NOT NULL,
                QuestionsAsked TEXT NOT NULL,
                SolutionsOrTips TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (ExperienceId) REFERENCES InterviewExperiences (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_InterviewRounds_ExperienceId ON InterviewRounds (ExperienceId);

            CREATE TABLE IF NOT EXISTS InterviewQuestionSets (
                Id TEXT PRIMARY KEY,
                Title TEXT NOT NULL,
                Subtitle TEXT NOT NULL,
                CompanyId TEXT NULL,
                TargetRole TEXT NOT NULL,
                Category TEXT NOT NULL,
                Difficulty TEXT NOT NULL,
                TotalQuestions INTEGER NOT NULL,
                IsPremium INTEGER NOT NULL,
                PriceInInr NUMERIC NOT NULL,
                IsPublished INTEGER NOT NULL,
                IsFeatured INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (CompanyId) REFERENCES InterviewCompanies (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_InterviewQuestionSets_CompanyId ON InterviewQuestionSets (CompanyId);

            CREATE TABLE IF NOT EXISTS InterviewQuestionItems (
                Id TEXT PRIMARY KEY,
                QuestionSetId TEXT NOT NULL,
                QuestionNumber INTEGER NOT NULL,
                QuestionText TEXT NOT NULL,
                QuestionType TEXT NOT NULL,
                OptionsJson TEXT NULL,
                CorrectOption TEXT NULL,
                AnswerAndExplanation TEXT NOT NULL,
                CodeSnippet TEXT NULL,
                InterviewerTips TEXT NULL,
                Difficulty TEXT NOT NULL,
                IsPreviewAllowed INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (QuestionSetId) REFERENCES InterviewQuestionSets (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_InterviewQuestionItems_QuestionSetId ON InterviewQuestionItems (QuestionSetId);

            CREATE TABLE IF NOT EXISTS InterviewPurchases (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                ExperienceId TEXT NULL,
                QuestionSetId TEXT NULL,
                AmountPaid NUMERIC NOT NULL,
                Currency TEXT NOT NULL,
                PaymentGateway TEXT NOT NULL,
                PaymentOrderId TEXT NOT NULL,
                PaymentTransactionId TEXT NOT NULL,
                PaymentStatus TEXT NOT NULL,
                PurchasedAt TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_InterviewPurchases_PaymentOrderId ON InterviewPurchases (PaymentOrderId);

            CREATE TABLE IF NOT EXISTS InterviewAccessGrants (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                ExperienceId TEXT NULL,
                QuestionSetId TEXT NULL,
                PurchaseId TEXT NULL,
                GrantedAt TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_InterviewAccessGrants_UserId ON InterviewAccessGrants (UserId);

            -- Support & Helpdesk Tickets Tables
            CREATE TABLE IF NOT EXISTS SupportCategories (
                Id TEXT PRIMARY KEY,
                Name TEXT NOT NULL,
                Slug TEXT NOT NULL,
                Description TEXT NULL,
                IconName TEXT NOT NULL,
                DisplayOrder INTEGER NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_SupportCategories_Slug ON SupportCategories (Slug);

            CREATE TABLE IF NOT EXISTS SupportTickets (
                Id TEXT PRIMARY KEY,
                TicketId TEXT NOT NULL,
                UserId TEXT NOT NULL,
                UserEmail TEXT NOT NULL,
                UserName TEXT NOT NULL,
                Subject TEXT NOT NULL,
                CategoryId TEXT NULL,
                CategoryName TEXT NOT NULL,
                Priority TEXT NOT NULL,
                Status TEXT NOT NULL,
                AssignedToUserId TEXT NULL,
                AssignedToName TEXT NULL,
                LastRepliedAt TEXT NOT NULL,
                LastRepliedByRole TEXT NOT NULL,
                UnreadForUser INTEGER NOT NULL,
                UnreadForAdmin INTEGER NOT NULL,
                ResolvedAt TEXT NULL,
                ClosedAt TEXT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (CategoryId) REFERENCES SupportCategories (Id) ON DELETE SET NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_SupportTickets_TicketId ON SupportTickets (TicketId);
            CREATE INDEX IF NOT EXISTS IX_SupportTickets_UserId ON SupportTickets (UserId);
            CREATE INDEX IF NOT EXISTS IX_SupportTickets_Status ON SupportTickets (Status);
            CREATE INDEX IF NOT EXISTS IX_SupportTickets_Priority ON SupportTickets (Priority);

            CREATE TABLE IF NOT EXISTS SupportMessages (
                Id TEXT PRIMARY KEY,
                TicketId TEXT NOT NULL,
                SenderId TEXT NOT NULL,
                SenderName TEXT NOT NULL,
                SenderEmail TEXT NOT NULL,
                SenderRole TEXT NOT NULL,
                Message TEXT NOT NULL,
                AttachmentsJson TEXT NULL,
                IsRead INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (TicketId) REFERENCES SupportTickets (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_SupportMessages_TicketId ON SupportMessages (TicketId);

            CREATE TABLE IF NOT EXISTS SupportInternalNotes (
                Id TEXT PRIMARY KEY,
                TicketId TEXT NOT NULL,
                StaffUserId TEXT NOT NULL,
                StaffName TEXT NOT NULL,
                NoteText TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (TicketId) REFERENCES SupportTickets (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_SupportInternalNotes_TicketId ON SupportInternalNotes (TicketId);

            CREATE TABLE IF NOT EXISTS SupportSettings (
                Id TEXT PRIMARY KEY,
                Key TEXT NOT NULL,
                Value TEXT NOT NULL,
                Description TEXT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_SupportSettings_Key ON SupportSettings (Key);

            -- Salary Intelligence & AI Negotiation Tables
            CREATE TABLE IF NOT EXISTS SalaryBenchmarks (
                Id TEXT PRIMARY KEY,
                RoleTitle TEXT NOT NULL,
                ExperienceRange TEXT NOT NULL,
                MinExperienceYears INTEGER NOT NULL,
                MaxExperienceYears INTEGER NOT NULL,
                Location TEXT NOT NULL,
                Industry TEXT NOT NULL,
                TechSkills TEXT NULL,
                MinSalaryInInr NUMERIC NOT NULL,
                MedianSalaryInInr NUMERIC NOT NULL,
                AverageSalaryInInr NUMERIC NOT NULL,
                MaxSalaryInInr NUMERIC NOT NULL,
                Currency TEXT NOT NULL,
                SampleSize INTEGER NOT NULL,
                DataSource TEXT NOT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_SalaryBenchmarks_Role_Loc ON SalaryBenchmarks (RoleTitle, Location);

            CREATE TABLE IF NOT EXISTS CompanySalaryRecords (
                Id TEXT PRIMARY KEY,
                CompanyName TEXT NOT NULL,
                CompanyTier TEXT NULL,
                RoleTitle TEXT NOT NULL,
                ExperienceRange TEXT NOT NULL,
                MinExperienceYears INTEGER NOT NULL,
                MaxExperienceYears INTEGER NOT NULL,
                MinSalaryInInr NUMERIC NOT NULL,
                AverageSalaryInInr NUMERIC NOT NULL,
                MaxSalaryInInr NUMERIC NOT NULL,
                Location TEXT NOT NULL,
                SampleSize INTEGER NOT NULL,
                DataSource TEXT NOT NULL,
                IsVerified INTEGER NOT NULL,
                Currency TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_CompanySalaryRecords_Company_Role ON CompanySalaryRecords (CompanyName, RoleTitle);

            CREATE TABLE IF NOT EXISTS UserSalaryProfiles (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                CurrentRole TEXT NULL,
                TargetRole TEXT NULL,
                TotalExperienceYears NUMERIC NOT NULL,
                CurrentCtcInInr NUMERIC NULL,
                CurrentInHandInInr NUMERIC NULL,
                ExpectedCtcInInr NUMERIC NULL,
                PreferredLocation TEXT NULL,
                TechnicalSkills TEXT NULL,
                Industry TEXT NULL,
                EmploymentType TEXT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE UNIQUE INDEX IF NOT EXISTS IX_UserSalaryProfiles_UserId ON UserSalaryProfiles (UserId);

            CREATE TABLE IF NOT EXISTS SalaryNegotiationSessions (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                CompanyName TEXT NOT NULL,
                JobRole TEXT NOT NULL,
                OfferedCtcInInr NUMERIC NOT NULL,
                CurrentCtcInInr NUMERIC NULL,
                ExpectedCtcInInr NUMERIC NOT NULL,
                ExperienceYears NUMERIC NOT NULL,
                KeySkills TEXT NULL,
                CompetingOffers TEXT NULL,
                RecommendedCounterOfferInInr NUMERIC NOT NULL,
                NegotiationRangeMinInInr NUMERIC NOT NULL,
                NegotiationRangeMaxInInr NUMERIC NOT NULL,
                SuggestedHikePercentage NUMERIC NOT NULL,
                StrategyNotes TEXT NULL,
                ObjectionRebuttalsJson TEXT NULL,
                GeneratedMessagesJson TEXT NULL,
                SelectedTone TEXT NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_SalaryNegotiationSessions_UserId ON SalaryNegotiationSessions (UserId);

            -- AI Cover Letters & Application Documents
            CREATE TABLE IF NOT EXISTS CoverLetters (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                Title TEXT NOT NULL,
                DocumentType TEXT NOT NULL,
                GenerationMethod TEXT NOT NULL,
                JobId TEXT NULL,
                JobTitle TEXT NOT NULL,
                CompanyName TEXT NOT NULL,
                HiringManagerName TEXT NULL,
                CompanyWebsite TEXT NULL,
                JobLocation TEXT NULL,
                JobDescriptionSnippet TEXT NULL,
                Content TEXT NOT NULL,
                SubjectLine TEXT NULL,
                WritingTone TEXT NOT NULL,
                DocumentLength TEXT NOT NULL,
                ExperienceLevel TEXT NOT NULL,
                SelectedTemplate TEXT NOT NULL,
                FocusArea TEXT NOT NULL,
                MatchingSkillsJson TEXT NULL,
                MissingSkillsJson TEXT NULL,
                IsSaved INTEGER NOT NULL,
                DownloadsCount INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_CoverLetters_UserId_DocType ON CoverLetters (UserId, DocumentType);
            CREATE INDEX IF NOT EXISTS IX_CoverLetters_CreatedAt ON CoverLetters (CreatedAt);

            -- AI Career Roadmaps & Phases
            CREATE TABLE IF NOT EXISTS CareerRoadmaps (
                Id TEXT PRIMARY KEY,
                UserId TEXT NOT NULL,
                Title TEXT NOT NULL,
                CurrentRole TEXT NOT NULL,
                TargetRole TEXT NOT NULL,
                CareerStatus TEXT NOT NULL,
                ExperienceYears INTEGER NOT NULL,
                EducationLevel TEXT NULL,
                PreferredIndustry TEXT NULL,
                CurrentSalaryInr REAL NULL,
                ExpectedSalaryInr REAL NULL,
                DailyHoursAvailable INTEGER NOT NULL,
                TotalDurationMonths INTEGER NOT NULL,
                OverallProgressPercent INTEGER NOT NULL,
                JobReadinessScore INTEGER NOT NULL,
                CurrentPhaseNumber INTEGER NOT NULL,
                CurrentSkillsJson TEXT NULL,
                MissingSkillsJson TEXT NULL,
                RequiredTechStackJson TEXT NULL,
                RecommendedCertificationsJson TEXT NULL,
                RecommendedCoursesJson TEXT NULL,
                RecommendedProjectsJson TEXT NULL,
                InterviewTopicsJson TEXT NULL,
                JobStrategy TEXT NULL,
                NextPriorityAction TEXT NULL,
                IsActive INTEGER NOT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL
            );
            CREATE INDEX IF NOT EXISTS IX_CareerRoadmaps_UserId ON CareerRoadmaps (UserId);
            CREATE INDEX IF NOT EXISTS IX_CareerRoadmaps_UserId_IsActive ON CareerRoadmaps (UserId, IsActive);
            CREATE INDEX IF NOT EXISTS IX_CareerRoadmaps_CreatedAt ON CareerRoadmaps (CreatedAt);

            CREATE TABLE IF NOT EXISTS CareerRoadmapPhases (
                Id TEXT PRIMARY KEY,
                RoadmapId TEXT NOT NULL,
                PhaseNumber INTEGER NOT NULL,
                Title TEXT NOT NULL,
                Duration TEXT NOT NULL,
                Description TEXT NULL,
                MilestoneGoal TEXT NULL,
                IsCompleted INTEGER NOT NULL,
                ProgressPercent INTEGER NOT NULL,
                TasksJson TEXT NULL,
                ProjectsJson TEXT NULL,
                TopicsJson TEXT NULL,
                CreatedAt TEXT NOT NULL,
                UpdatedAt TEXT NULL,
                FOREIGN KEY (RoadmapId) REFERENCES CareerRoadmaps (Id) ON DELETE CASCADE
            );
            CREATE INDEX IF NOT EXISTS IX_CareerRoadmapPhases_RoadmapId ON CareerRoadmapPhases (RoadmapId);
        ");

        // Safe, idempotent column additions for existing tables without throwing duplicate column errors
        EnsureTableColumns(db, "ProjectProducts", new (string, string)[]
        {
            ("ShortDescription", "TEXT DEFAULT ''"),
            ("SellerId", "TEXT NULL"),
            ("SellerName", "TEXT DEFAULT 'NEXORA Team'"),
            ("SellerEmail", "TEXT NULL"),
            ("DiscountPercentage", "INTEGER DEFAULT 0"),
            ("LivePreviewUrl", "TEXT NULL"),
            ("GithubUrl", "TEXT NULL"),
            ("LicenseType", "TEXT DEFAULT 'Standard License'"),
            ("CustomLicenseDetails", "TEXT NULL"),
            ("ZipFileUrl", "TEXT NULL"),
            ("DocumentationUrl", "TEXT NULL"),
            ("InstallationGuide", "TEXT NULL"),
            ("DatabaseFileUrl", "TEXT NULL"),
            ("ScreenshotsJson", "TEXT NULL"),
            ("ViewCount", "INTEGER DEFAULT 0"),
            ("Status", "TEXT DEFAULT 'Published'"),
            ("AdminFeedback", "TEXT NULL")
        });

        EnsureTableColumns(db, "JobSources", new (string, string)[]
        {
            ("AuthType", "TEXT DEFAULT 'Public'"),
            ("ApiKey", "TEXT NULL"),
            ("ClientId", "TEXT NULL"),
            ("ClientSecret", "TEXT NULL"),
            ("LastSyncStatus", "TEXT DEFAULT 'Idle'"),
            ("LastSyncError", "TEXT NULL"),
            ("TotalJobsDiscovered", "INTEGER DEFAULT 0"),
            ("LastSuccessfulSync", "TEXT NULL"),
            ("NextSyncTime", "TEXT NULL")
        });

        EnsureTableColumns(db, "Jobs", new (string, string)[]
        {
            ("Status", "INTEGER DEFAULT 1"),
            ("StatusReason", "TEXT NULL")
        });

        try
        {
            db.Database.ExecuteSqlRaw(@"
                DELETE FROM Jobs 
                WHERE JobUrl LIKE '%/job-listings-%' 
                   OR JobUrl LIKE '%viewjob?jk=%' 
                   OR (JobUrl LIKE '%linkedin.com/jobs/view/%' AND JobUrl NOT LIKE '%lever%' AND JobUrl NOT LIKE '%greenhouse%');
            ");
        }
        catch { }

        var prepService = scope.ServiceProvider.GetRequiredService<IJobPreparationService>();
        prepService.SeedDefaultPreparationPackagesAsync().GetAwaiter().GetResult();

        MarketplaceAndInterviewSeeder.SeedAsync(db).GetAwaiter().GetResult();
        SalaryDataSeeder.SeedSalaryDataAsync(db, app.Logger).GetAwaiter().GetResult();
        AutoJobAgent.Infrastructure.Persistence.JobDataSeeder.SeedJobsAsync(db, app.Logger).GetAwaiter().GetResult();
    }
    catch (Exception ex)
    {
        Serilog.Log.Warning(ex, "Job Preparation tables bootstrap or seed warning: {Message}", ex.Message);
    }
}

// 8. Middleware Pipeline
var uploadsDir = Path.Combine(app.Environment.ContentRootPath, "wwwroot", "uploads", "branding");
if (!Directory.Exists(uploadsDir)) Directory.CreateDirectory(uploadsDir);

app.UseMiddleware<GlobalExceptionHandlerMiddleware>();
app.UseSerilogRequestLogging();

app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/swagger/v1/swagger.json", "AutoJobAgent API v1");
    c.RoutePrefix = string.Empty; // Serves Swagger UI at root (http://localhost:5225/)
});

app.UseStaticFiles();
app.UseCors("NexoraCorsPolicy");
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/swagger", () => Results.Redirect("/"));
app.MapControllers();

app.Run();

public partial class Program
{
    private static void EnsureTableColumns(ApplicationDbContext db, string tableName, IEnumerable<(string ColumnName, string Definition)> columns)
    {
        try
        {
            var conn = db.Database.GetDbConnection();
            bool wasOpen = conn.State == System.Data.ConnectionState.Open;
            if (!wasOpen) conn.Open();

            bool isSqlite = db.Database.IsSqlite();

            if (isSqlite)
            {
                using var checkCmd = conn.CreateCommand();
                checkCmd.CommandText = $"SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='{tableName}';";
                var tableCount = Convert.ToInt32(checkCmd.ExecuteScalar());
                if (tableCount == 0)
                {
                    if (!wasOpen) conn.Close();
                    return;
                }
            }
            else
            {
                using var checkCmd = conn.CreateCommand();
                checkCmd.CommandText = $"SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = '{tableName}';";
                var tableCount = Convert.ToInt32(checkCmd.ExecuteScalar());
                if (tableCount == 0)
                {
                    if (!wasOpen) conn.Close();
                    return;
                }
            }

            var existingColumns = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (isSqlite)
            {
                using var cmd = conn.CreateCommand();
                cmd.CommandText = $"PRAGMA table_info('{tableName}');";
                using var reader = cmd.ExecuteReader();
                while (reader.Read())
                {
                    existingColumns.Add(reader.GetString(1));
                }
            }
            else
            {
                using var cmd = conn.CreateCommand();
                cmd.CommandText = $"SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '{tableName}';";
                using var reader = cmd.ExecuteReader();
                while (reader.Read())
                {
                    existingColumns.Add(reader.GetString(0));
                }
            }

            if (!wasOpen) conn.Close();

            foreach (var (columnName, definition) in columns)
            {
                if (!existingColumns.Contains(columnName))
                {
                    string alterSql = isSqlite
                        ? $"ALTER TABLE [{tableName}] ADD COLUMN [{columnName}] {definition}"
                        : $"ALTER TABLE [{tableName}] ADD [{columnName}] {definition}";
                    db.Database.ExecuteSqlRaw(alterSql);
                    Serilog.Log.Information("Migrated schema: Added column {ColumnName} to {TableName}.", columnName, tableName);
                    existingColumns.Add(columnName);
                }
            }
        }
        catch (Exception ex)
        {
            Serilog.Log.Warning(ex, "Schema migration check warning for table {TableName}: {Message}", tableName, ex.Message);
        }
    }
}
