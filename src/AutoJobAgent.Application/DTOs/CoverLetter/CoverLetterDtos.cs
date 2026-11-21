namespace AutoJobAgent.Application.DTOs.CoverLetter;

public class CoverLetterDashboardSummaryDto
{
    public int TotalGenerated { get; set; }
    public int TotalSaved { get; set; }
    public int TotalDownloaded { get; set; }
    public DateTime? LastGeneratedDate { get; set; }
    public List<CoverLetterDocumentDto> RecentDocuments { get; set; } = new();
}

public class CoverLetterDocumentDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string DocumentType { get; set; } = "CoverLetter";
    public string GenerationMethod { get; set; } = "JobDescription";
    public Guid? JobId { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string? HiringManagerName { get; set; }
    public string? CompanyWebsite { get; set; }
    public string? JobLocation { get; set; }
    public string Content { get; set; } = string.Empty;
    public string? SubjectLine { get; set; }
    public string WritingTone { get; set; } = "Confident";
    public string DocumentLength { get; set; } = "Standard";
    public string ExperienceLevel { get; set; } = "MidLevel";
    public string SelectedTemplate { get; set; } = "Modern";
    public string FocusArea { get; set; } = "WorkExperience";
    public List<string> MatchingSkills { get; set; } = new();
    public List<string> MissingSkills { get; set; } = new();
    public bool IsSaved { get; set; }
    public int DownloadsCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
}

public class GenerateCoverLetterRequest
{
    public string GenerationMethod { get; set; } = "JobDescription"; // "JobDescription", "JobListing", "Resume"
    public Guid? JobId { get; set; }
    public Guid? ResumeId { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string? JobDescription { get; set; }
    public string? HiringManagerName { get; set; }
    public string? CompanyWebsite { get; set; }
    public string? JobLocation { get; set; }
    public string WritingTone { get; set; } = "Confident"; // Professional, Confident, Formal, Friendly, Enthusiastic, Concise
    public string DocumentLength { get; set; } = "Standard"; // Short, Standard, Detailed
    public string ExperienceLevel { get; set; } = "MidLevel"; // Fresher, EntryLevel, MidLevel, SeniorLevel
    public string SelectedTemplate { get; set; } = "Modern"; // Modern, Professional, Minimal, Corporate
    public string FocusArea { get; set; } = "WorkExperience"; // TechnicalSkills, WorkExperience, Projects, Achievements, CareerTransition
}

public class AiTextEditRequest
{
    public string Content { get; set; } = string.Empty;
    public string? SelectedText { get; set; }
    public string ActionType { get; set; } = "ImproveGrammar"; // ImproveGrammar, MakeMoreProfessional, Shorten, Expand, ChangeTone, CustomPrompt
    public string? TargetTone { get; set; }
    public string? CustomInstruction { get; set; }
}

public class AiTextEditResult
{
    public string UpdatedContent { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
}

public class GenerateRecruiterMessageRequest
{
    public string? RecruiterName { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string JobTitle { get; set; } = string.Empty;
    public string MessagePurpose { get; set; } = "LinkedInConnection"; // LinkedInConnection, LinkedInJobApplication, RecruiterFollowUp, HrIntroduction, ReferralRequest, InterviewFollowUp, JobInquiry
    public string PreferredTone { get; set; } = "Confident"; // Professional, Confident, Polite, Assertive
    public string MessageLength { get; set; } = "Standard"; // Short, Standard
}

public class RecruiterMessageResultDto
{
    public string? SubjectLine { get; set; }
    public string MessageContent { get; set; } = string.Empty;
    public int CharacterCount { get; set; }
    public string Purpose { get; set; } = string.Empty;
    public string Tone { get; set; } = string.Empty;
}

public class GenerateApplicationEmailRequest
{
    public string? RecipientName { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string JobTitle { get; set; } = string.Empty;
    public string EmailType { get; set; } = "JobApplication"; // JobApplication, ResumeSubmission, InternshipApplication, ReferralApplication, RecruiterFollowUp, InterviewThankYou, PostInterviewFollowUp
    public string PreferredTone { get; set; } = "Professional"; // Professional, Confident, Formal, Friendly
    public bool IncludeAttachmentMention { get; set; } = true;
}

public class ApplicationEmailResultDto
{
    public string SubjectLine { get; set; } = string.Empty;
    public string EmailBody { get; set; } = string.Empty;
    public string EmailType { get; set; } = string.Empty;
    public string Tone { get; set; } = string.Empty;
}

public class JobListingOptionDto
{
    public Guid Id { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string? Location { get; set; }
    public string? DescriptionSnippet { get; set; }
}

public class ResumeOptionDto
{
    public Guid Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public int VersionNumber { get; set; }
    public DateTime UploadedAt { get; set; }
    public bool IsActive { get; set; }
}

