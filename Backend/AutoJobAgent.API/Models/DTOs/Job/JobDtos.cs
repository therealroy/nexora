namespace AutoJobAgent.Application.DTOs.Job;

public class JobSearchRequest
{
    public string? KEYWORDS { get; set; }
    public string? SEARCH { get; set; }
    public string? SOURCE { get; set; }
    public string? SKILLS { get; set; }
    public string? LOCATION { get; set; }
    public string? COMPANY { get; set; }
    public string? WORK_MODE { get; set; }
    public string? JOB_TYPE { get; set; }
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? EXPERIENCE_MIN { get; set; }
    public int? EXPERIENCE_MAX { get; set; }
    public string? DATE_POSTED { get; set; }
    public int? MIN_MATCH_SCORE { get; set; }
    public int PAGE { get; set; } = 1;
    public int PAGE_SIZE { get; set; } = 100;
}

public class JobResponse
{
    public Guid JOB_ID { get; set; }
    public string EXTERNAL_JOB_ID { get; set; } = string.Empty;
    public Guid SOURCE_ID { get; set; }
    public string SOURCE_NAME { get; set; } = string.Empty;
    public Guid COMPANY_ID { get; set; }
    public string COMPANY_NAME { get; set; } = string.Empty;
    public string? COMPANY_DOMAIN { get; set; }
    public string? COMPANY_LOGO { get; set; }
    public string JOB_TITLE { get; set; } = string.Empty;
    public string DESCRIPTION { get; set; } = string.Empty;
    public string LOCATION { get; set; } = string.Empty;
    public int WORK_MODE { get; set; } // 0: OnSite, 1: Hybrid, 2: Remote
    public int JOB_TYPE { get; set; } // 0: FullTime, 1: PartTime, 2: Contract, 3: Internship, 4: Freelance
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? EXPERIENCE_MIN { get; set; }
    public int? EXPERIENCE_MAX { get; set; }
    public DateTime POSTED_DATE { get; set; }
    public string JOB_URL { get; set; } = string.Empty;
    public string? APPLICATION_URL { get; set; }
    public string? APPLICATION_METHOD { get; set; } = "Quick Apply";
    public string? REQUIRED_SKILLS_TEXT { get; set; }
    public string? PREFERRED_SKILLS_TEXT { get; set; }
    public int? MATCH_SCORE_PERCENT { get; set; } = 85;
    public int? APPLICATION_STATUS { get; set; } = 0;
    public List<string> MATCHING_SKILLS { get; set; } = new();
    public List<string> MISSING_SKILLS { get; set; } = new();
}

public class JobSourceResponse
{
    public Guid SOURCE_ID { get; set; }
    public string NAME { get; set; } = string.Empty;
    public string BASE_URL { get; set; } = string.Empty;
    public bool IS_ACTIVE { get; set; }
    public string CONNECTOR_TYPE_NAME { get; set; } = string.Empty;
    public int JOB_COUNT { get; set; }
    public DateTime? LAST_SYNC_AT { get; set; }
}

public class JobStatisticsDto
{
    public int TOTAL_JOBS { get; set; }
    public int NEW_TODAY { get; set; }
    public int AI_MATCHED { get; set; }
    public Dictionary<string, int> SOURCE_COUNTS { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}

public class JobMatchResponse
{
    public Guid JOB_ID { get; set; }
    public double MATCH_SCORE { get; set; }
    public double SKILL_MATCH_PERCENTAGE { get; set; }
    public List<string> MATCHING_SKILLS { get; set; } = new();
    public List<string> MISSING_SKILLS { get; set; } = new();
    public bool IS_EXPERIENCE_COMPATIBLE { get; set; }
    public bool IS_LOCATION_COMPATIBLE { get; set; }
    public bool IS_WORK_MODE_COMPATIBLE { get; set; }
    public string EXPERIENCE_EXPLANATION { get; set; } = string.Empty;
    public string LOCATION_EXPLANATION { get; set; } = string.Empty;
    public string EXPLANATION { get; set; } = string.Empty;
}

public class PlatformIntegrationDto
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Logo { get; set; } = string.Empty;
    public string Status { get; set; } = "disconnected"; // connected, disconnected, pending_approval, configuring
    public string? StatusMessage { get; set; }
    public DateTime? LastSyncAt { get; set; }
    public bool OfficialApiSupported { get; set; } = true;
    public string OfficialApiName { get; set; } = string.Empty;
    public string? FeedUrl { get; set; }
    public string? ClientId { get; set; }
    public string? ClientSecretMasked { get; set; }
    public string Region { get; set; } = "India / Global";
    public bool RequiresPartnerApproval { get; set; } = true;
    public bool IsPartnerApproved { get; set; } = false;
    public string? ErrorNotice { get; set; }
    public int TotalJobsSynced { get; set; }
}

public class UpdatePlatformIntegrationRequest
{
    public string Slug { get; set; } = string.Empty;
    public string? Action { get; set; } // "connect", "disconnect", "sync", "configure", "request_approval"
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string? FeedUrl { get; set; }
    public string? Region { get; set; }
    public bool? RequestPartnerApproval { get; set; }
}
