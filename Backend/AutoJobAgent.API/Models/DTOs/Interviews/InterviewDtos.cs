namespace AutoJobAgent.Application.DTOs.Interviews;

public class InterviewCompanyDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string LogoUrl { get; set; } = string.Empty;
    public string Industry { get; set; } = string.Empty;
    public string Website { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int ExperienceCount { get; set; }
    public int QuestionCount { get; set; }
}

public class InterviewRoundDto
{
    public Guid Id { get; set; }
    public int RoundNumber { get; set; }
    public string RoundName { get; set; } = string.Empty;
    public string RoundType { get; set; } = string.Empty;
    public string DurationMinutes { get; set; } = string.Empty;
    public string Difficulty { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string QuestionsAsked { get; set; } = string.Empty;
    public string SolutionsOrTips { get; set; } = string.Empty;
}

public class InterviewExperienceDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public Guid CompanyId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyLogoUrl { get; set; } = string.Empty;
    public string RoleTitle { get; set; } = string.Empty;
    public string Location { get; set; } = string.Empty;
    public string ExperienceLevel { get; set; } = string.Empty;
    public string DifficultyLevel { get; set; } = string.Empty;
    public string Verdict { get; set; } = string.Empty;
    public string OfferedCompensation { get; set; } = string.Empty;
    public DateTime InterviewDate { get; set; }
    public string Overview { get; set; } = string.Empty;
    public string CandidateTips { get; set; } = string.Empty;
    public string KeyTakeaways { get; set; } = string.Empty;
    public bool IsPremium { get; set; }
    public decimal PriceInInr { get; set; }
    public string PreviewSnippet { get; set; } = string.Empty;
    public string CandidateDisplayName { get; set; } = string.Empty;
    public string ModerationStatus { get; set; } = string.Empty;
    public bool IsPublished { get; set; }
    public bool IsFeatured { get; set; }
    public int ViewCount { get; set; }
    public bool HasAccess { get; set; }
    public List<InterviewRoundDto> Rounds { get; set; } = new();
}

public class InterviewQuestionItemDto
{
    public Guid Id { get; set; }
    public int QuestionNumber { get; set; }
    public string QuestionText { get; set; } = string.Empty;
    public string QuestionType { get; set; } = "Descriptive";
    public string? OptionsJson { get; set; }
    public string? CorrectOption { get; set; }
    public string AnswerAndExplanation { get; set; } = string.Empty;
    public string? CodeSnippet { get; set; }
    public string? InterviewerTips { get; set; }
    public string Difficulty { get; set; } = "Medium";
    public bool IsPreviewAllowed { get; set; }
}

public class InterviewQuestionSetDto
{
    public Guid Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public Guid? CompanyId { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string TargetRole { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Difficulty { get; set; } = string.Empty;
    public int TotalQuestions { get; set; }
    public bool IsPremium { get; set; }
    public decimal PriceInInr { get; set; }
    public bool IsPublished { get; set; }
    public bool IsFeatured { get; set; }
    public bool HasAccess { get; set; }
    public List<InterviewQuestionItemDto> Questions { get; set; } = new();
}

public class SubmitInterviewExperienceRequest
{
    public Guid CompanyId { get; set; }
    public string RoleTitle { get; set; } = string.Empty;
    public string Location { get; set; } = "Bangalore, India";
    public string ExperienceLevel { get; set; } = "Fresher (0-1 yrs)";
    public string DifficultyLevel { get; set; } = "Medium";
    public string Verdict { get; set; } = "Offered";
    public string OfferedCompensation { get; set; } = "₹12 LPA";
    public string Title { get; set; } = string.Empty;
    public string Overview { get; set; } = string.Empty;
    public string CandidateTips { get; set; } = string.Empty;
    public string KeyTakeaways { get; set; } = string.Empty;
    public string CandidateDisplayName { get; set; } = "Anonymous Candidate";
    public List<UpsertInterviewRoundRequest> Rounds { get; set; } = new();
}

public class UpsertInterviewRoundRequest
{
    public int RoundNumber { get; set; }
    public string RoundName { get; set; } = string.Empty;
    public string RoundType { get; set; } = "Technical";
    public string DurationMinutes { get; set; } = "45 mins";
    public string Difficulty { get; set; } = "Medium";
    public string Description { get; set; } = string.Empty;
    public string QuestionsAsked { get; set; } = string.Empty;
    public string SolutionsOrTips { get; set; } = string.Empty;
}

public class CreateInterviewOrderRequest
{
    public Guid? ExperienceId { get; set; }
    public Guid? QuestionSetId { get; set; }
}

public class VerifyInterviewPaymentRequest
{
    public Guid? ExperienceId { get; set; }
    public Guid? QuestionSetId { get; set; }
    public string OrderId { get; set; } = string.Empty;
}

public class InterviewPaymentOrderResult
{
    public bool Success { get; set; }
    public string Message { get; set; } = string.Empty;
    public string OrderId { get; set; } = string.Empty;
    public string PaymentSessionId { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public bool IsFreeAccessGranted { get; set; }
}

public class UpsertCompanyRequest
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string LogoUrl { get; set; } = string.Empty;
    public string Industry { get; set; } = "Technology";
    public string Website { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ModerationActionRequest
{
    public string Status { get; set; } = "Approved"; // "Approved", "Rejected"
}

public class UpsertQuestionSetRequest
{
    public string Title { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public Guid? CompanyId { get; set; }
    public string TargetRole { get; set; } = "Software Engineer";
    public string Category { get; set; } = "Technical";
    public string Difficulty { get; set; } = "Intermediate";
    public bool IsPremium { get; set; } = false;
    public decimal PriceInInr { get; set; } = 49.00m;
    public bool IsPublished { get; set; } = true;
    public bool IsFeatured { get; set; } = false;
    public List<UpsertQuestionItemRequest> Questions { get; set; } = new();
}

public class UpsertQuestionItemRequest
{
    public int QuestionNumber { get; set; }
    public string QuestionText { get; set; } = string.Empty;
    public string QuestionType { get; set; } = "Descriptive";
    public string? OptionsJson { get; set; }
    public string? CorrectOption { get; set; }
    public string AnswerAndExplanation { get; set; } = string.Empty;
    public string? CodeSnippet { get; set; }
    public string? InterviewerTips { get; set; }
    public string Difficulty { get; set; } = "Medium";
    public bool IsPreviewAllowed { get; set; } = true;
}

public class InterviewOrderAdminDto
{
    public Guid Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string ItemTitle { get; set; } = string.Empty;
    public string ItemType { get; set; } = "Experience"; // "Experience", "QuestionSet"
    public decimal AmountPaid { get; set; }
    public string Currency { get; set; } = "INR";
    public string PaymentOrderId { get; set; } = string.Empty;
    public string PaymentStatus { get; set; } = "SUCCESS";
    public DateTime PurchasedAt { get; set; }
}

