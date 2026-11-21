namespace AutoJobAgent.Application.DTOs.CareerRoadmap;

public class CareerAssessmentRequest
{
    public string CurrentRole { get; set; } = string.Empty;
    public string TargetRole { get; set; } = string.Empty;
    public string CareerStatus { get; set; } = "Experienced"; // Student, Fresher, Experienced, CareerTransition
    public int ExperienceYears { get; set; } = 2;
    public string EducationLevel { get; set; } = "Bachelor's Degree";
    public string PreferredIndustry { get; set; } = "Technology & SaaS";
    public List<string> CurrentSkills { get; set; } = new();
    public decimal? CurrentSalaryInr { get; set; }
    public decimal? ExpectedSalaryInr { get; set; }
    public int DailyHoursAvailable { get; set; } = 2;
}

public class CareerRoadmapTaskItemDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Text { get; set; } = string.Empty;
    public bool IsCompleted { get; set; } = false;
    public string? Category { get; set; } // Technical, Project, Reading, Interview
}

public class CareerRoadmapPhaseDto
{
    public Guid Id { get; set; }
    public int PhaseNumber { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Duration { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string MilestoneGoal { get; set; } = string.Empty;
    public bool IsCompleted { get; set; }
    public int ProgressPercent { get; set; }
    public List<CareerRoadmapTaskItemDto> Tasks { get; set; } = new();
    public List<string> Projects { get; set; } = new();
    public List<string> Topics { get; set; } = new();
}

public class CareerRoadmapCertificationDto
{
    public string Name { get; set; } = string.Empty;
    public string Provider { get; set; } = string.Empty;
    public string Level { get; set; } = "Intermediate"; // Foundational, Intermediate, Advanced
    public string Url { get; set; } = string.Empty;
}

public class CareerRoadmapCourseDto
{
    public string Title { get; set; } = string.Empty;
    public string Platform { get; set; } = string.Empty;
    public string FocusArea { get; set; } = string.Empty;
    public string EstimatedHours { get; set; } = "20 hrs";
}

public class CareerRoadmapProjectDto
{
    public string Title { get; set; } = string.Empty;
    public string Difficulty { get; set; } = "Intermediate"; // Beginner, Intermediate, Advanced
    public string Description { get; set; } = string.Empty;
    public List<string> TechStack { get; set; } = new();
    public string KeyDeliverable { get; set; } = string.Empty;
}

public class CareerRoadmapDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string CurrentRole { get; set; } = string.Empty;
    public string TargetRole { get; set; } = string.Empty;
    public string CareerStatus { get; set; } = string.Empty;
    public int ExperienceYears { get; set; }
    public string EducationLevel { get; set; } = string.Empty;
    public string PreferredIndustry { get; set; } = string.Empty;
    public decimal? CurrentSalaryInr { get; set; }
    public decimal? ExpectedSalaryInr { get; set; }
    public int DailyHoursAvailable { get; set; }
    public int TotalDurationMonths { get; set; }
    public int OverallProgressPercent { get; set; }
    public int JobReadinessScore { get; set; }
    public int CurrentPhaseNumber { get; set; }
    public List<string> CurrentSkills { get; set; } = new();
    public List<string> MissingSkills { get; set; } = new();
    public List<string> RequiredTechStack { get; set; } = new();
    public List<CareerRoadmapCertificationDto> RecommendedCertifications { get; set; } = new();
    public List<CareerRoadmapCourseDto> RecommendedCourses { get; set; } = new();
    public List<CareerRoadmapProjectDto> RecommendedProjects { get; set; } = new();
    public List<string> InterviewTopics { get; set; } = new();
    public string? JobStrategy { get; set; }
    public string? NextPriorityAction { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public List<CareerRoadmapPhaseDto> Phases { get; set; } = new();
    public List<RoadmapJobRecommendationDto> RecommendedJobs { get; set; } = new();
}

public class RoadmapJobRecommendationDto
{
    public Guid Id { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public string CompanyName { get; set; } = string.Empty;
    public string? Location { get; set; }
    public int MatchScorePercent { get; set; }
    public List<string> MatchingSkills { get; set; } = new();
    public List<string> MissingSkills { get; set; } = new();
    public string? SalaryRange { get; set; }
}

public class ToggleRoadmapTaskRequest
{
    public string TaskId { get; set; } = string.Empty;
    public bool IsCompleted { get; set; }
}

public class CareerRoadmapSummaryDto
{
    public bool HasActiveRoadmap { get; set; }
    public CareerRoadmapDto? ActiveRoadmap { get; set; }
    public int TotalRoadmapsCreated { get; set; }
    public int OverallCompletionPercent { get; set; }
    public int JobReadinessScore { get; set; }
    public int SkillsAcquiredCount { get; set; }
    public int SkillsRemainingCount { get; set; }
    public int ProjectsCompletedCount { get; set; }
    public string NextRecommendedTask { get; set; } = string.Empty;
}

