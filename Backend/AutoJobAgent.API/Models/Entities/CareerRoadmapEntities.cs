using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class CareerRoadmap : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = "Personalized Career Roadmap";

    [Required]
    [MaxLength(150)]
    public string CurrentRole { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string TargetRole { get; set; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string CareerStatus { get; set; } = "Experienced"; // "Student", "Fresher", "Experienced", "CareerTransition"

    public int ExperienceYears { get; set; }

    [MaxLength(100)]
    public string EducationLevel { get; set; } = "Bachelor's Degree";

    [MaxLength(100)]
    public string PreferredIndustry { get; set; } = "Technology & SaaS";

    public decimal? CurrentSalaryInr { get; set; }
    public decimal? ExpectedSalaryInr { get; set; }

    public int DailyHoursAvailable { get; set; } = 2; // e.g. 1, 2, 3+
    public int TotalDurationMonths { get; set; } = 6;
    public int OverallProgressPercent { get; set; } = 0;
    public int JobReadinessScore { get; set; } = 35; // 0-100%
    public int CurrentPhaseNumber { get; set; } = 1;

    // Serialized JSON Fields
    public string CurrentSkillsJson { get; set; } = "[]";
    public string MissingSkillsJson { get; set; } = "[]";
    public string RequiredTechStackJson { get; set; } = "[]";
    public string RecommendedCertificationsJson { get; set; } = "[]";
    public string RecommendedCoursesJson { get; set; } = "[]";
    public string RecommendedProjectsJson { get; set; } = "[]";
    public string InterviewTopicsJson { get; set; } = "[]";

    public string? JobStrategy { get; set; }
    public string? NextPriorityAction { get; set; }

    public bool IsActive { get; set; } = true;

    public virtual ICollection<CareerRoadmapPhase> Phases { get; set; } = new List<CareerRoadmapPhase>();
}

public class CareerRoadmapPhase : BaseEntity
{
    public Guid RoadmapId { get; set; }

    [ForeignKey(nameof(RoadmapId))]
    public virtual CareerRoadmap? Roadmap { get; set; }

    public int PhaseNumber { get; set; }

    [Required]
    [MaxLength(150)]
    public string Title { get; set; } = string.Empty; // e.g. "Phase 1 – Foundations & Tooling"

    [Required]
    [MaxLength(50)]
    public string Duration { get; set; } = "Month 1"; // e.g. "Month 1", "Month 2–3"

    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [MaxLength(300)]
    public string MilestoneGoal { get; set; } = string.Empty;

    public bool IsCompleted { get; set; } = false;
    public int ProgressPercent { get; set; } = 0;

    // Serialized JSON for task checklists, mini-projects, topics
    public string TasksJson { get; set; } = "[]"; // List of RoadmapTaskItem (id, text, completed)
    public string ProjectsJson { get; set; } = "[]";
    public string TopicsJson { get; set; } = "[]";
}

