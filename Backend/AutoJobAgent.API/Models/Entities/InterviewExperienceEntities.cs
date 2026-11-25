using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace AutoJobAgent.Domain.Entities;

public class InterviewCompany : BaseEntity
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Slug { get; set; } = string.Empty;

    [MaxLength(500)]
    public string LogoUrl { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Industry { get; set; } = "Technology";

    [MaxLength(150)]
    public string Website { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int ExperienceCount { get; set; } = 0;
    public int QuestionCount { get; set; } = 0;
    public bool IsActive { get; set; } = true;

    public ICollection<InterviewExperience> Experiences { get; set; } = new List<InterviewExperience>();
    public ICollection<InterviewQuestionSet> QuestionSets { get; set; } = new List<InterviewQuestionSet>();
}

public class InterviewExperience : BaseEntity
{
    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    public Guid CompanyId { get; set; }
    public InterviewCompany? Company { get; set; }

    [Required]
    [MaxLength(150)]
    public string RoleTitle { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Location { get; set; } = "Bangalore, India";

    [MaxLength(50)]
    public string ExperienceLevel { get; set; } = "Fresher (0-1 yrs)"; // "Fresher (0-1 yrs)", "1-3 yrs", "3-5 yrs", "5+ yrs"

    [MaxLength(50)]
    public string DifficultyLevel { get; set; } = "Medium"; // "Easy", "Medium", "Hard"

    [MaxLength(50)]
    public string Verdict { get; set; } = "Offered"; // "Offered", "Accepted", "Rejected", "Pending"

    [MaxLength(100)]
    public string OfferedCompensation { get; set; } = "₹18 LPA";

    public DateTime InterviewDate { get; set; } = DateTime.UtcNow;

    public string Overview { get; set; } = string.Empty;
    public string CandidateTips { get; set; } = string.Empty;
    public string KeyTakeaways { get; set; } = string.Empty;

    // Pricing & Access
    public bool IsPremium { get; set; } = false;
    
    [Column(TypeName = "decimal(18,2)")]
    public decimal PriceInInr { get; set; } = 49.00m;

    [MaxLength(500)]
    public string PreviewSnippet { get; set; } = string.Empty;

    // Submission & moderation
    public string? SubmittedByUserId { get; set; }
    public string? CandidateDisplayName { get; set; } = "Verified Software Engineer";
    
    [MaxLength(50)]
    public string ModerationStatus { get; set; } = "Approved"; // "Pending", "Approved", "Rejected"
    
    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;
    public int ViewCount { get; set; } = 0;

    public ICollection<InterviewRound> Rounds { get; set; } = new List<InterviewRound>();
    public ICollection<InterviewPurchase> Purchases { get; set; } = new List<InterviewPurchase>();
    public ICollection<InterviewAccess> AccessGrants { get; set; } = new List<InterviewAccess>();
}

public class InterviewRound : BaseEntity
{
    public Guid ExperienceId { get; set; }
    public InterviewExperience Experience { get; set; } = null!;

    public int RoundNumber { get; set; } = 1;

    [Required]
    [MaxLength(150)]
    public string RoundName { get; set; } = "Round 1: Online Coding & Aptitude Assessment";

    [MaxLength(50)]
    public string RoundType { get; set; } = "Coding"; // "OA", "Technical", "System Design", "HR / Behavioral", "Managerial"

    [MaxLength(50)]
    public string DurationMinutes { get; set; } = "60 mins";

    [MaxLength(50)]
    public string Difficulty { get; set; } = "Medium";

    public string Description { get; set; } = string.Empty;
    public string QuestionsAsked { get; set; } = string.Empty; // newline or markdown list
    public string SolutionsOrTips { get; set; } = string.Empty;
}

public class InterviewQuestionSet : BaseEntity
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(250)]
    public string Subtitle { get; set; } = string.Empty;

    public Guid? CompanyId { get; set; }
    public InterviewCompany? Company { get; set; }

    [MaxLength(100)]
    public string TargetRole { get; set; } = "Software Engineer / SDE-1";

    [MaxLength(50)]
    public string Category { get; set; } = "Technical"; // "Technical", "HR", "Aptitude", "Coding", "System Design"

    [MaxLength(50)]
    public string Difficulty { get; set; } = "Intermediate"; // "Beginner", "Intermediate", "Advanced"

    public int TotalQuestions { get; set; } = 25;
    
    public bool IsPremium { get; set; } = false;

    [Column(TypeName = "decimal(18,2)")]
    public decimal PriceInInr { get; set; } = 79.00m;

    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;

    public ICollection<InterviewQuestionItem> Questions { get; set; } = new List<InterviewQuestionItem>();
    public ICollection<InterviewPurchase> Purchases { get; set; } = new List<InterviewPurchase>();
    public ICollection<InterviewAccess> AccessGrants { get; set; } = new List<InterviewAccess>();
}

public class InterviewQuestionItem : BaseEntity
{
    public Guid QuestionSetId { get; set; }
    public InterviewQuestionSet QuestionSet { get; set; } = null!;

    public int QuestionNumber { get; set; } = 1;

    [Required]
    public string QuestionText { get; set; } = string.Empty;

    [MaxLength(50)]
    public string QuestionType { get; set; } = "Descriptive"; // "Descriptive", "Coding", "MCQ"

    // For MCQs
    public string? OptionsJson { get; set; } // ["Option A", "Option B", "Option C", "Option D"]
    public string? CorrectOption { get; set; }

    public string AnswerAndExplanation { get; set; } = string.Empty;
    public string? CodeSnippet { get; set; }
    public string? InterviewerTips { get; set; }

    [MaxLength(50)]
    public string Difficulty { get; set; } = "Medium";

    public bool IsPreviewAllowed { get; set; } = true;
}

public class InterviewPurchase : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    // Can be purchase of an Experience or a QuestionSet
    public Guid? ExperienceId { get; set; }
    public InterviewExperience? Experience { get; set; }

    public Guid? QuestionSetId { get; set; }
    public InterviewQuestionSet? QuestionSet { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal AmountPaid { get; set; }

    [MaxLength(10)]
    public string Currency { get; set; } = "INR";

    [MaxLength(50)]
    public string PaymentGateway { get; set; } = "Cashfree";

    [MaxLength(100)]
    public string PaymentOrderId { get; set; } = string.Empty;

    [MaxLength(100)]
    public string PaymentTransactionId { get; set; } = string.Empty;

    [MaxLength(50)]
    public string PaymentStatus { get; set; } = "SUCCESS";

    public DateTime PurchasedAt { get; set; } = DateTime.UtcNow;
}

public class InterviewAccess : BaseEntity
{
    [Required]
    public string UserId { get; set; } = string.Empty;

    public Guid? ExperienceId { get; set; }
    public InterviewExperience? Experience { get; set; }

    public Guid? QuestionSetId { get; set; }
    public InterviewQuestionSet? QuestionSet { get; set; }

    public Guid? PurchaseId { get; set; }
    public DateTime GrantedAt { get; set; } = DateTime.UtcNow;
    public bool IsActive { get; set; } = true;
}

