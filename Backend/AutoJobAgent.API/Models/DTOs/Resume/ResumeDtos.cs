using Microsoft.AspNetCore.Http;

namespace AutoJobAgent.Application.DTOs.Resume;

public class UploadResumeRequest
{
    public required IFormFile RESUME_FILE { get; set; }
}

public class ResumeResponse
{
    public Guid RESUME_ID { get; set; }
    public required string ORIGINAL_FILE_NAME { get; set; }
    public required string STORED_FILE_NAME { get; set; }
    public required string CONTENT_TYPE { get; set; }
    public long FILE_SIZE { get; set; }
    public int VERSION_NUMBER { get; set; }
    public bool IS_ACTIVE { get; set; }
    public DateTime UPLOADED_AT { get; set; }
    public string? RAW_TEXT { get; set; }
}

public class ParsedResumeData
{
    public string CANDIDATE_NAME { get; set; } = string.Empty;
    public string EMAIL { get; set; } = string.Empty;
    public string PHONE { get; set; } = string.Empty;
    public string CURRENT_LOCATION { get; set; } = string.Empty;
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; } = 30;
    public decimal EXPECTED_SALARY { get; set; }
    public string WORK_AUTHORIZATION { get; set; } = string.Empty;
    public List<ResumeSkillDto> SKILLS { get; set; } = new();
}

public class ResumeSkillDto
{
    public string SKILL_NAME { get; set; } = string.Empty;
}

public class UpdateResumeTextRequest
{
    public string RAW_TEXT { get; set; } = string.Empty;
}

public class AtsScoreRequest
{
    public string? RESUME_TEXT { get; set; }
}

public class AtsDimensionScore
{
    public int SCORE { get; set; }
    public string LABEL { get; set; } = string.Empty;
    public string STATUS { get; set; } = string.Empty;
    public string DESCRIPTION { get; set; } = string.Empty;
}

public class AtsScoreResponse
{
    public int OVERALL_SCORE { get; set; }
    public string RATING { get; set; } = string.Empty;
    public string SUMMARY { get; set; } = string.Empty;
    public AtsDimensionScore KEYWORDS_MATCH { get; set; } = new();
    public AtsDimensionScore FORMAT_STRUCTURE { get; set; } = new();
    public AtsDimensionScore IMPACT_METRICS { get; set; } = new();
    public AtsDimensionScore READABILITY { get; set; } = new();
    public List<string> DETECTED_KEYWORDS { get; set; } = new();
    public List<string> MISSING_RECOMMENDED_KEYWORDS { get; set; } = new();
    public List<string> STRENGTHS { get; set; } = new();
    public List<string> IMPROVEMENT_TIPS { get; set; } = new();
}

public class CreateResumeRequest
{
    public string FULL_NAME { get; set; } = string.Empty;
    public string PROFESSIONAL_TITLE { get; set; } = string.Empty;
    public string EMAIL { get; set; } = string.Empty;
    public string PHONE { get; set; } = string.Empty;
    public string LOCATION { get; set; } = string.Empty;
    public string? LINKEDIN_URL { get; set; }
    public string? GITHUB_URL { get; set; }
    public string? PORTFOLIO_URL { get; set; }
    public string SUMMARY { get; set; } = string.Empty;
    public List<ResumeExperienceItemDto> EXPERIENCES { get; set; } = new();
    public List<ResumeEducationItemDto> EDUCATION { get; set; } = new();
    public List<string> SKILLS { get; set; } = new();
    public List<string>? CERTIFICATIONS { get; set; }
    public string? TEMPLATE { get; set; } = "modern";
    public string? RAW_TEXT { get; set; }
}

public class ResumeExperienceItemDto
{
    public string COMPANY { get; set; } = string.Empty;
    public string ROLE { get; set; } = string.Empty;
    public string DURATION { get; set; } = string.Empty;
    public string LOCATION { get; set; } = string.Empty;
    public string DESCRIPTION { get; set; } = string.Empty;
}

public class ResumeEducationItemDto
{
    public string INSTITUTION { get; set; } = string.Empty;
    public string DEGREE { get; set; } = string.Empty;
    public string YEAR { get; set; } = string.Empty;
}
