using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class CoverLetterDocument : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = "Cover Letter";

    [Required]
    [MaxLength(50)]
    public string DocumentType { get; set; } = "CoverLetter"; // "CoverLetter", "RecruiterMessage", "ApplicationEmail"

    [Required]
    [MaxLength(50)]
    public string GenerationMethod { get; set; } = "JobDescription"; // "JobDescription", "JobListing", "Resume"

    public Guid? JobId { get; set; }

    [Required]
    [MaxLength(150)]
    public string JobTitle { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string CompanyName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? HiringManagerName { get; set; }

    [MaxLength(200)]
    public string? CompanyWebsite { get; set; }

    [MaxLength(100)]
    public string? JobLocation { get; set; }

    public string? JobDescriptionSnippet { get; set; }

    [Required]
    public string Content { get; set; } = string.Empty;

    [MaxLength(250)]
    public string? SubjectLine { get; set; }

    [MaxLength(50)]
    public string WritingTone { get; set; } = "Confident"; // "Professional", "Confident", "Formal", "Friendly", "Enthusiastic", "Concise"

    [MaxLength(50)]
    public string DocumentLength { get; set; } = "Standard"; // "Short", "Standard", "Detailed"

    [MaxLength(50)]
    public string ExperienceLevel { get; set; } = "MidLevel"; // "Fresher", "EntryLevel", "MidLevel", "SeniorLevel"

    [MaxLength(50)]
    public string SelectedTemplate { get; set; } = "Modern"; // "Modern", "Professional", "Minimal", "Corporate"

    [MaxLength(50)]
    public string FocusArea { get; set; } = "WorkExperience"; // "TechnicalSkills", "WorkExperience", "Projects", "Achievements", "CareerTransition"

    public string? MatchingSkillsJson { get; set; }
    public string? MissingSkillsJson { get; set; }

    public bool IsSaved { get; set; } = true;
    public int DownloadsCount { get; set; } = 0;
}

