using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace AutoJobAgent.Infrastructure.Persistence;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
    {
    }

    public DbSet<UserProfile> UserProfiles => Set<UserProfile>();
    public DbSet<Resume> Resumes => Set<Resume>();
    public DbSet<ResumeVersion> ResumeVersions => Set<ResumeVersion>();
    public DbSet<ResumeSkill> ResumeSkills => Set<ResumeSkill>();
    public DbSet<ResumeExperience> ResumeExperiences => Set<ResumeExperience>();
    public DbSet<ResumeEducation> ResumeEducations => Set<ResumeEducation>();
    public DbSet<ResumeCertification> ResumeCertifications => Set<ResumeCertification>();
    public DbSet<ResumeProject> ResumeProjects => Set<ResumeProject>();
    public DbSet<ProfessionalProfile> ProfessionalProfiles => Set<ProfessionalProfile>();
    public DbSet<Skill> Skills => Set<Skill>();
    public DbSet<UserSkill> UserSkills => Set<UserSkill>();
    public DbSet<Location> Locations => Set<Location>();
    public DbSet<UserLocation> UserLocations => Set<UserLocation>();
    public DbSet<JobPreference> JobPreferences => Set<JobPreference>();
    public DbSet<JobSource> JobSources => Set<JobSource>();
    public DbSet<Company> Companies => Set<Company>();
    public DbSet<CompanyCareerPage> CompanyCareerPages => Set<CompanyCareerPage>();
    public DbSet<Job> Jobs => Set<Job>();
    public DbSet<JobSkill> JobSkills => Set<JobSkill>();
    public DbSet<SearchRun> SearchRuns => Set<SearchRun>();
    public DbSet<SearchResult> SearchResults => Set<SearchResult>();
    public DbSet<Domain.Entities.Application> Applications => Set<Domain.Entities.Application>();
    public DbSet<ApplicationSubmittedField> ApplicationSubmittedFields => Set<ApplicationSubmittedField>();
    public DbSet<ApplicationEmailConfirmation> ApplicationEmailConfirmations => Set<ApplicationEmailConfirmation>();
    public DbSet<ApplicationAnswer> ApplicationAnswers => Set<ApplicationAnswer>();
    public DbSet<ApplicationEvent> ApplicationEvents => Set<ApplicationEvent>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<DailyReport> DailyReports => Set<DailyReport>();
    public DbSet<SystemLog> SystemLogs => Set<SystemLog>();

    // Job Preparation Hub & Purchases
    public DbSet<JobPreparationPackage> JobPreparationPackages => Set<JobPreparationPackage>();
    public DbSet<PreparationVideo> PreparationVideos => Set<PreparationVideo>();
    public DbSet<PreparationNote> PreparationNotes => Set<PreparationNote>();
    public DbSet<PreparationQuestion> PreparationQuestions => Set<PreparationQuestion>();
    public DbSet<PreparationTopic> PreparationTopics => Set<PreparationTopic>();
    public DbSet<PreparationResource> PreparationResources => Set<PreparationResource>();
    public DbSet<PreparationAssignment> PreparationAssignments => Set<PreparationAssignment>();
    public DbSet<PreparationPurchase> PreparationPurchases => Set<PreparationPurchase>();
    public DbSet<PreparationAccess> PreparationAccessGrants => Set<PreparationAccess>();

    // Projects & Products Marketplace
    public DbSet<ProjectCategory> ProjectCategories => Set<ProjectCategory>();
    public DbSet<ProjectProduct> ProjectProducts => Set<ProjectProduct>();
    public DbSet<ProjectResource> ProjectResources => Set<ProjectResource>();
    public DbSet<ProjectPurchase> ProjectPurchases => Set<ProjectPurchase>();
    public DbSet<ProjectAccess> ProjectAccessGrants => Set<ProjectAccess>();
    public DbSet<ProjectReview> ProjectReviews => Set<ProjectReview>();
    public DbSet<SellerWallet> SellerWallets => Set<SellerWallet>();
    public DbSet<SellerEarning> SellerEarnings => Set<SellerEarning>();
    public DbSet<SellerPayout> SellerPayouts => Set<SellerPayout>();
    public DbSet<MarketplaceSetting> MarketplaceSettings => Set<MarketplaceSetting>();

    // Interview Experiences & Questions
    public DbSet<InterviewCompany> InterviewCompanies => Set<InterviewCompany>();
    public DbSet<InterviewExperience> InterviewExperiences => Set<InterviewExperience>();
    public DbSet<InterviewRound> InterviewRounds => Set<InterviewRound>();
    public DbSet<InterviewQuestionSet> InterviewQuestionSets => Set<InterviewQuestionSet>();
    public DbSet<InterviewQuestionItem> InterviewQuestionItems => Set<InterviewQuestionItem>();
    public DbSet<InterviewPurchase> InterviewPurchases => Set<InterviewPurchase>();
    public DbSet<InterviewAccess> InterviewAccessGrants => Set<InterviewAccess>();

    // Support & Helpdesk Tickets
    public DbSet<SupportCategory> SupportCategories => Set<SupportCategory>();
    public DbSet<SupportTicket> SupportTickets => Set<SupportTicket>();
    public DbSet<SupportMessage> SupportMessages => Set<SupportMessage>();
    public DbSet<SupportInternalNote> SupportInternalNotes => Set<SupportInternalNote>();
    public DbSet<SupportSetting> SupportSettings => Set<SupportSetting>();

    // Salary Intelligence & Negotiation
    public DbSet<SalaryBenchmark> SalaryBenchmarks => Set<SalaryBenchmark>();
    public DbSet<CompanySalaryRecord> CompanySalaryRecords => Set<CompanySalaryRecord>();
    public DbSet<UserSalaryProfile> UserSalaryProfiles => Set<UserSalaryProfile>();
    public DbSet<SalaryNegotiationSession> SalaryNegotiationSessions => Set<SalaryNegotiationSession>();

    // AI Cover Letters & Application Documents
    public DbSet<CoverLetterDocument> CoverLetters => Set<CoverLetterDocument>();

    // AI Career Roadmaps
    public DbSet<CareerRoadmap> CareerRoadmaps => Set<CareerRoadmap>();
    public DbSet<CareerRoadmapPhase> CareerRoadmapPhases => Set<CareerRoadmapPhase>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // UserProfile
        builder.Entity<UserProfile>(e =>
        {
            e.HasIndex(x => x.UserId).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.ExpectedSalary).HasPrecision(18, 2);
        });

        // Resume & child tables
        builder.Entity<Resume>(e =>
        {
            e.HasOne(x => x.UserProfile)
             .WithMany(u => u.Resumes)
             .HasForeignKey(x => x.UserProfileId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // Job Indexes & Relationships
        builder.Entity<Job>(e =>
        {
            e.HasIndex(x => new { x.ExternalJobId, x.SourceId }).IsUnique();
            e.HasIndex(x => x.JobTitle);
            e.HasIndex(x => x.Location);
            e.HasIndex(x => x.PostedDate);
            e.Property(x => x.SalaryMin).HasPrecision(18, 2);
            e.Property(x => x.SalaryMax).HasPrecision(18, 2);
        });

        // Application Unique constraint & Index
        builder.Entity<Domain.Entities.Application>(e =>
        {
            e.HasIndex(x => new { x.UserProfileId, x.JobId }).IsUnique();
            e.HasIndex(x => x.Status);
        });

        // DailyReport
        builder.Entity<DailyReport>(e =>
        {
            e.HasIndex(x => x.ReportDate).IsUnique();
        });

        // Job Preparation Package Configuration
        builder.Entity<JobPreparationPackage>(e =>
        {
            e.Property(x => x.PriceInInr).HasPrecision(18, 2);
            e.Property(x => x.OriginalPriceInInr).HasPrecision(18, 2);
            e.HasIndex(x => x.RoleCategory);
            e.HasIndex(x => x.TargetJobId);
        });

        // Preparation Purchase & Access
        builder.Entity<PreparationPurchase>(e =>
        {
            e.Property(x => x.AmountPaid).HasPrecision(18, 2);
            e.HasIndex(x => x.PaymentOrderId).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        builder.Entity<PreparationAccess>(e =>
        {
            e.HasIndex(x => new { x.UserId, x.PackageId }).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        // Project Marketplace Configuration
        builder.Entity<ProjectCategory>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.DisplayOrder);
        });

        builder.Entity<ProjectProduct>(e =>
        {
            e.Property(x => x.PriceInInr).HasPrecision(18, 2);
            e.Property(x => x.OriginalPriceInInr).HasPrecision(18, 2);
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.CategoryId);
            e.HasIndex(x => x.IsPublished);
            e.HasIndex(x => x.IsFeatured);
            e.HasIndex(x => x.SellerId);
            e.HasIndex(x => x.Status);
        });

        builder.Entity<ProjectPurchase>(e =>
        {
            e.Property(x => x.AmountPaid).HasPrecision(18, 2);
            e.HasIndex(x => x.PaymentOrderId).IsUnique();
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.ProjectId);
        });

        builder.Entity<ProjectAccess>(e =>
        {
            e.HasIndex(x => new { x.UserId, x.ProjectId }).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        builder.Entity<ProjectReview>(e =>
        {
            e.HasIndex(x => x.ProjectId);
            e.HasIndex(x => x.UserId);
        });

        builder.Entity<SellerWallet>(e =>
        {
            e.Property(x => x.Balance).HasPrecision(18, 2);
            e.Property(x => x.TotalEarned).HasPrecision(18, 2);
            e.Property(x => x.PendingPayout).HasPrecision(18, 2);
            e.HasIndex(x => x.UserId).IsUnique();
        });

        builder.Entity<SellerEarning>(e =>
        {
            e.Property(x => x.OrderAmount).HasPrecision(18, 2);
            e.Property(x => x.CommissionPercent).HasPrecision(5, 2);
            e.Property(x => x.PlatformFee).HasPrecision(18, 2);
            e.Property(x => x.SellerAmount).HasPrecision(18, 2);
            e.HasIndex(x => x.SellerId);
            e.HasIndex(x => x.ProjectId);
        });

        builder.Entity<SellerPayout>(e =>
        {
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.HasIndex(x => x.SellerId);
            e.HasIndex(x => x.Status);
        });

        builder.Entity<MarketplaceSetting>(e =>
        {
            e.Property(x => x.CommissionPercentage).HasPrecision(5, 2);
            e.Property(x => x.MinProjectPrice).HasPrecision(18, 2);
            e.Property(x => x.MaxProjectPrice).HasPrecision(18, 2);
        });

        // Interview Experiences Configuration
        builder.Entity<InterviewCompany>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.Name);
        });

        builder.Entity<InterviewExperience>(e =>
        {
            e.Property(x => x.PriceInInr).HasPrecision(18, 2);
            e.HasIndex(x => x.CompanyId);
            e.HasIndex(x => x.ModerationStatus);
            e.HasIndex(x => x.IsPublished);
        });

        builder.Entity<InterviewQuestionSet>(e =>
        {
            e.Property(x => x.PriceInInr).HasPrecision(18, 2);
            e.HasIndex(x => x.CompanyId);
            e.HasIndex(x => x.Category);
            e.HasIndex(x => x.IsPublished);
        });

        builder.Entity<InterviewPurchase>(e =>
        {
            e.Property(x => x.AmountPaid).HasPrecision(18, 2);
            e.HasIndex(x => x.PaymentOrderId).IsUnique();
            e.HasIndex(x => x.UserId);
        });

        builder.Entity<InterviewAccess>(e =>
        {
            e.HasIndex(x => x.UserId);
        });

        // Support & Helpdesk Configuration
        builder.Entity<SupportCategory>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.DisplayOrder);
        });

        builder.Entity<SupportTicket>(e =>
        {
            e.HasIndex(x => x.TicketId).IsUnique();
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.Status);
            e.HasIndex(x => x.Priority);
            e.HasIndex(x => x.CreatedAt);
        });

        builder.Entity<SupportMessage>(e =>
        {
            e.HasIndex(x => x.TicketId);
            e.HasIndex(x => x.CreatedAt);
        });

        builder.Entity<SupportInternalNote>(e =>
        {
            e.HasIndex(x => x.TicketId);
        });

        builder.Entity<SupportSetting>(e =>
        {
            e.HasIndex(x => x.Key).IsUnique();
        });

        // Salary Intelligence
        builder.Entity<SalaryBenchmark>(e =>
        {
            e.HasIndex(x => new { x.RoleTitle, x.Location });
            e.HasIndex(x => x.ExperienceRange);
        });

        builder.Entity<CompanySalaryRecord>(e =>
        {
            e.HasIndex(x => new { x.CompanyName, x.RoleTitle });
            e.HasIndex(x => x.Location);
        });

        builder.Entity<UserSalaryProfile>(e =>
        {
            e.HasIndex(x => x.UserId).IsUnique();
        });

        builder.Entity<SalaryNegotiationSession>(e =>
        {
            e.HasIndex(x => x.UserId);
        });

        builder.Entity<CoverLetterDocument>(e =>
        {
            e.HasIndex(x => new { x.UserId, x.DocumentType });
            e.HasIndex(x => x.CreatedAt);
        });

        builder.Entity<CareerRoadmap>(e =>
        {
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => new { x.UserId, x.IsActive });
            e.HasIndex(x => x.CreatedAt);
        });

        builder.Entity<CareerRoadmapPhase>(e =>
        {
            e.HasIndex(x => new { x.RoadmapId, x.PhaseNumber });
        });

        // Seed Default Job Sources
        var sourceIndeedId = Guid.Parse("11111111-1111-1111-1111-111111111111");
        var sourceNaukriId = Guid.Parse("22222222-2222-2222-2222-222222222222");
        var sourceWorkIndiaId = Guid.Parse("33333333-3333-3333-3333-333333333333");
        var sourceSupersetId = Guid.Parse("44444444-4444-4444-4444-444444444444");
        var sourceCompanyCareersId = Guid.Parse("55555555-5555-5555-5555-555555555555");
        var sourceStartupCareersId = Guid.Parse("66666666-6666-6666-6666-666666666666");
        var sourceApnaId = Guid.Parse("77777777-7777-7777-7777-777777777777");

        builder.Entity<JobSource>().HasData(
            new JobSource { Id = sourceIndeedId, Name = "Indeed", BaseUrl = "https://www.indeed.com", IsActive = true, ConnectorTypeName = "IndeedConnector" },
            new JobSource { Id = sourceNaukriId, Name = "Naukri", BaseUrl = "https://www.naukri.com", IsActive = true, ConnectorTypeName = "NaukriConnector" },
            new JobSource { Id = sourceWorkIndiaId, Name = "WorkIndia", BaseUrl = "https://www.workindia.in", IsActive = true, ConnectorTypeName = "WorkIndiaConnector" },
            new JobSource { Id = sourceSupersetId, Name = "Superset", BaseUrl = "https://join-superset.com", IsActive = true, ConnectorTypeName = "SupersetConnector" },
            new JobSource { Id = sourceCompanyCareersId, Name = "Company Career Pages", BaseUrl = "https://careers.company.com", IsActive = true, ConnectorTypeName = "CompanyCareerConnector" },
            new JobSource { Id = sourceStartupCareersId, Name = "Startup Career Pages", BaseUrl = "https://startups.career.com", IsActive = true, ConnectorTypeName = "StartupCareerConnector" },
            new JobSource { Id = sourceApnaId, Name = "Apna", BaseUrl = "https://apna.co", IsActive = true, ConnectorTypeName = "ApnaConnector" }
        );

        // Seed Default Locations
        builder.Entity<Location>().HasData(
            new Location { Id = Guid.Parse("a1111111-1111-1111-1111-111111111111"), City = "Kolkata", State = "West Bengal", Country = "India" },
            new Location { Id = Guid.Parse("a2222222-2222-2222-2222-222222222222"), City = "Bangalore", State = "Karnataka", Country = "India" },
            new Location { Id = Guid.Parse("a3333333-3333-3333-3333-333333333333"), City = "Chennai", State = "Tamil Nadu", Country = "India" },
            new Location { Id = Guid.Parse("a4444444-4444-4444-4444-444444444444"), City = "Bhubaneswar", State = "Odisha", Country = "India" },
            new Location { Id = Guid.Parse("a5555555-5555-5555-5555-555555555555"), City = "Remote", State = "Remote", Country = "India" }
        );
    }
}
