using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using AutoJobAgent.Domain.Enums;

namespace AutoJobAgent.Domain.Entities;

public abstract class BaseEntity
{
    [Key]
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}

public class UserProfile : BaseEntity
{
    public required string UserId { get; set; }
    public required string FullName { get; set; }
    public required string Email { get; set; }
    public string? Phone { get; set; }
    public string? CurrentLocation { get; set; }
    public int TotalExperienceYears { get; set; }
    public int NoticePeriodDays { get; set; }
    public decimal ExpectedSalary { get; set; }
    public string? WorkAuthorization { get; set; }
    public string? ProfilePictureUrl { get; set; }
    public string? RefreshToken { get; set; }
    public DateTime? RefreshTokenExpiryTime { get; set; }

    public ICollection<Resume> Resumes { get; set; } = new List<Resume>();
    public ICollection<ProfessionalProfile> ProfessionalProfiles { get; set; } = new List<ProfessionalProfile>();
    public ICollection<UserSkill> UserSkills { get; set; } = new List<UserSkill>();
    public ICollection<UserLocation> UserLocations { get; set; } = new List<UserLocation>();
    public JobPreference? JobPreference { get; set; }
    public ICollection<Application> Applications { get; set; } = new List<Application>();
    public ICollection<Notification> Notifications { get; set; } = new List<Notification>();
    public ICollection<SearchRun> SearchRuns { get; set; } = new List<SearchRun>();
}

public class Resume : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public required string OriginalFileName { get; set; }
    public required string StoredFileName { get; set; }
    public required string ContentType { get; set; }
    public long FileSize { get; set; }
    public int CurrentVersionNumber { get; set; } = 1;
    public bool IsActive { get; set; } = true;
    public string? RawText { get; set; }

    public ICollection<ResumeVersion> Versions { get; set; } = new List<ResumeVersion>();
    public ICollection<ResumeSkill> ResumeSkills { get; set; } = new List<ResumeSkill>();
    public ICollection<ResumeExperience> ResumeExperiences { get; set; } = new List<ResumeExperience>();
    public ICollection<ResumeEducation> ResumeEducations { get; set; } = new List<ResumeEducation>();
    public ICollection<ResumeCertification> ResumeCertifications { get; set; } = new List<ResumeCertification>();
    public ICollection<ResumeProject> ResumeProjects { get; set; } = new List<ResumeProject>();
}

public class ResumeVersion : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public int VersionNumber { get; set; }
    public required string FilePath { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public string? ParsedDataJson { get; set; }
}

public class ResumeSkill : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public required string SkillName { get; set; }
    public string? Category { get; set; }
    public int YearsOfExperience { get; set; }
}

public class ResumeExperience : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public required string Company { get; set; }
    public required string JobTitle { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public bool IsCurrent { get; set; }
    public string? Description { get; set; }
}

public class ResumeEducation : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public required string Institution { get; set; }
    public required string Degree { get; set; }
    public string? FieldOfStudy { get; set; }
    public int? GraduationYear { get; set; }
}

public class ResumeCertification : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public required string Name { get; set; }
    public string? Issuer { get; set; }
    public DateTime? DateObtained { get; set; }
}

public class ResumeProject : BaseEntity
{
    public Guid ResumeId { get; set; }
    public Resume Resume { get; set; } = null!;

    public required string Title { get; set; }
    public string? Description { get; set; }
    public string? Technologies { get; set; }
}

public class ProfessionalProfile : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public SocialPlatform Platform { get; set; }
    public required string ProfileUrl { get; set; }
}

public class Skill : BaseEntity
{
    public required string Name { get; set; }
    public ICollection<UserSkill> UserSkills { get; set; } = new List<UserSkill>();
    public ICollection<JobSkill> JobSkills { get; set; } = new List<JobSkill>();
}

public class UserSkill : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public Guid SkillId { get; set; }
    public Skill Skill { get; set; } = null!;

    public SkillRequirementType RequirementType { get; set; } = SkillRequirementType.Required;
}

public class Location : BaseEntity
{
    public required string City { get; set; }
    public required string State { get; set; }
    public string Country { get; set; } = "India";

    public ICollection<UserLocation> UserLocations { get; set; } = new List<UserLocation>();
}

public class UserLocation : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public Guid LocationId { get; set; }
    public Location Location { get; set; } = null!;

    public int PriorityOrder { get; set; } = 1;
}

public class JobPreference : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public int MinimumExperience { get; set; }
    public int MaximumExperience { get; set; } = 15;
    public JobType PreferredJobTypes { get; set; } = JobType.FullTime;
    public WorkMode PreferredWorkModes { get; set; } = WorkMode.Remote;
    public double MinimumMatchScorePercent { get; set; } = 70.0;
}

public class JobSource : BaseEntity
{
    public required string Name { get; set; }
    public required string BaseUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public required string ConnectorTypeName { get; set; }
    public string AuthType { get; set; } = "Public"; // "Public", "ApiKey", "OAuth2", "PartnerRequired"
    public string? ApiKey { get; set; }
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string LastSyncStatus { get; set; } = "Idle"; // "Success", "Failed", "Idle"
    public string? LastSyncError { get; set; }
    public int TotalJobsDiscovered { get; set; }
    public DateTime? LastSuccessfulSync { get; set; }
    public DateTime? NextSyncTime { get; set; }

    public ICollection<Job> Jobs { get; set; } = new List<Job>();
}

public class Company : BaseEntity
{
    public required string Name { get; set; }
    public string? Domain { get; set; }
    public string? Industry { get; set; }

    public ICollection<Job> Jobs { get; set; } = new List<Job>();
    public ICollection<CompanyCareerPage> CareerPages { get; set; } = new List<CompanyCareerPage>();
}

public class CompanyCareerPage : BaseEntity
{
    public Guid CompanyId { get; set; }
    public Company Company { get; set; } = null!;

    public required string CareerPageUrl { get; set; }
    public string? SelectorConfigJson { get; set; }
}

public class Job : BaseEntity
{
    public required string ExternalJobId { get; set; }
    public Guid SourceId { get; set; }
    public JobSource Source { get; set; } = null!;

    public Guid CompanyId { get; set; }
    public Company Company { get; set; } = null!;

    public required string JobTitle { get; set; }
    public required string Description { get; set; }
    public required string Location { get; set; }
    public WorkMode WorkMode { get; set; } = WorkMode.Hybrid;
    public JobType JobType { get; set; } = JobType.FullTime;
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public int? MinimumExperience { get; set; }
    public int? MaximumExperience { get; set; }
    public DateTime PostedDate { get; set; } = DateTime.UtcNow;
    public required string JobUrl { get; set; }
    public string? ApplicationUrl { get; set; }
    public string? RequiredSkillsText { get; set; }
    public string? PreferredSkillsText { get; set; }
    public bool IsVerified { get; set; } = true;
    public DateTime? LastVerifiedAt { get; set; } = DateTime.UtcNow;
    public JobListingStatus Status { get; set; } = JobListingStatus.Active;
    public string? StatusReason { get; set; }

    public ICollection<JobSkill> JobSkills { get; set; } = new List<JobSkill>();
    public ICollection<Application> Applications { get; set; } = new List<Application>();
}

public class JobSkill : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public Guid SkillId { get; set; }
    public Skill Skill { get; set; } = null!;

    public SkillRequirementType RequirementType { get; set; } = SkillRequirementType.Required;
}

public class SearchRun : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public DateTime StartTime { get; set; } = DateTime.UtcNow;
    public DateTime? EndTime { get; set; }
    public SearchRunStatus Status { get; set; } = SearchRunStatus.Queued;
    public int SourcesSearched { get; set; }
    public int JobsDiscovered { get; set; }
    public int JobsFiltered { get; set; }
    public int JobsMatched { get; set; }
    public string? ErrorSummary { get; set; }

    public ICollection<SearchResult> SearchResults { get; set; } = new List<SearchResult>();
}

public class SearchResult : BaseEntity
{
    public Guid SearchRunId { get; set; }
    public SearchRun SearchRun { get; set; } = null!;

    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public double MatchScorePercent { get; set; }
    public bool IsMatched { get; set; }
}

public class Application : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public string? JobTitle { get; set; }
    public string? CompanyName { get; set; }
    public string? CompanyLogo { get; set; }
    public string? JobUrl { get; set; }
    public string? SourcePlatform { get; set; }
    public string? Location { get; set; }

    public ApplicationStatus Status { get; set; } = ApplicationStatus.Pending;
    public SubmissionMode PreferredSubmissionMode { get; set; } = SubmissionMode.Assisted;
    public double MatchScorePercent { get; set; }

    public DateTime? AppliedAt { get; set; }
    public string? ApplicationMethod { get; set; } = "Automatic Engine";

    public Guid? ResumeId { get; set; }
    public string? ResumeName { get; set; }
    public Guid? CoverLetterId { get; set; }
    public string? CoverLetterName { get; set; }

    public ConfirmationEmailStatus ConfirmationEmailStatus { get; set; } = ConfirmationEmailStatus.Pending;
    public Guid? ConfirmationEmailId { get; set; }
    public DateTime? ConfirmationReceivedAt { get; set; }

    public string? SubmissionEvidence { get; set; }
    public string? ApplicationReferenceNumber { get; set; }
    public string? FailureReason { get; set; }
    public string? FailedStep { get; set; }
    public string? Notes { get; set; }

    public ICollection<ApplicationSubmittedField> SubmittedFields { get; set; } = new List<ApplicationSubmittedField>();
    public ICollection<ApplicationEmailConfirmation> EmailConfirmations { get; set; } = new List<ApplicationEmailConfirmation>();
    public ICollection<ApplicationAnswer> Answers { get; set; } = new List<ApplicationAnswer>();
    public ICollection<ApplicationEvent> History { get; set; } = new List<ApplicationEvent>();
}

public class ApplicationSubmittedField : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Application Application { get; set; } = null!;

    public required string FieldName { get; set; }
    public required string FieldValue { get; set; }
    public string Category { get; set; } = "General";
    public bool IsCustomQuestion { get; set; } = false;
}

public class ApplicationEmailConfirmation : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Application Application { get; set; } = null!;

    public required string FromEmail { get; set; }
    public required string Subject { get; set; }
    public DateTime ReceivedAt { get; set; } = DateTime.UtcNow;
    public string? MessageId { get; set; }
    public string? BodySnippet { get; set; }
    public bool IsMatched { get; set; } = true;
}

public class ApplicationAnswer : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Application Application { get; set; } = null!;

    public required string Question { get; set; }
    public required string Answer { get; set; }
    public required string AnswerSource { get; set; }
    public bool IsAIGenerated { get; set; }
    public bool IsUserApproved { get; set; }
}

public class ApplicationEvent : BaseEntity
{
    public Guid ApplicationId { get; set; }
    public Application Application { get; set; } = null!;

    public ApplicationStatus StatusFrom { get; set; }
    public ApplicationStatus StatusTo { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? EventType { get; set; }
    public string? EventNotes { get; set; }
}

public class Notification : BaseEntity
{
    public Guid UserProfileId { get; set; }
    public UserProfile UserProfile { get; set; } = null!;

    public required string Title { get; set; }
    public required string Message { get; set; }
    public NotificationType Type { get; set; }
    public bool IsRead { get; set; } = false;
}

public class DailyReport : BaseEntity
{
    public DateTime ReportDate { get; set; }
    public int DiscoveredCount { get; set; }
    public int MatchedCount { get; set; }
    public int SubmittedCount { get; set; }
    public int PendingCount { get; set; }
    public int ActionRequiredCount { get; set; }
    public int FailedCount { get; set; }
    public int InterviewCount { get; set; }
    public int RejectionCount { get; set; }
    public int OfferCount { get; set; }
    public required string BreakdownBySourceJson { get; set; }
    public required string BreakdownByLocationJson { get; set; }
}

public class SystemLog : BaseEntity
{
    public required string Action { get; set; }
    public required string Level { get; set; }
    public required string Message { get; set; }
    public string? Exception { get; set; }
}
