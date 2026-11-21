namespace AutoJobAgent.Application.DTOs.Admin;

// Auth DTOs
public class AdminLoginRequest
{
    public required string EMAIL { get; set; }
    public required string PASSWORD { get; set; }
}

public class AdminChangePasswordRequest
{
    public string? Email { get; set; }
    public required string CurrentPassword { get; set; }
    public required string NewPassword { get; set; }
    public required string ConfirmPassword { get; set; }
}

public class AdminForgotPasswordRequest
{
    public required string Email { get; set; }
}

public class AdminResetPasswordRequest
{
    public required string Email { get; set; }
    public required string Token { get; set; }
    public required string NewPassword { get; set; }
    public required string ConfirmPassword { get; set; }
}

public class AdminLoginResponse
{
    public required string TOKEN { get; set; }
    public required string ADMIN_ID { get; set; }
    public required string EMAIL { get; set; }
    public string ROLE { get; set; } = "Admin";
    public DateTime EXPIRES_AT { get; set; }
}

// Dashboard DTOs
public class AdminDashboardResponse
{
    public int TOTAL_USERS { get; set; }
    public int ACTIVE_USERS { get; set; }
    public int INACTIVE_USERS { get; set; }
    public int TOTAL_JOBS { get; set; }
    public int ACTIVE_JOBS { get; set; }
    public int EXPIRED_JOBS { get; set; }
    public int TOTAL_APPLICATIONS { get; set; }
    public int SUBMITTED_APPLICATIONS { get; set; }
    public int PENDING_APPLICATIONS { get; set; }
    public int REJECTED_APPLICATIONS { get; set; }
    public int INTERVIEW_APPLICATIONS { get; set; }
    public int OFFER_APPLICATIONS { get; set; }
    public int TOTAL_JOB_SOURCES { get; set; }
    public int APPLICATIONS_TODAY { get; set; }
    public int APPLICATIONS_THIS_WEEK { get; set; }
    public int APPLICATIONS_THIS_MONTH { get; set; }
    public int JOB_SEARCHES_TODAY { get; set; }
    public int JOB_SEARCHES_THIS_WEEK { get; set; }
}

// User DTOs
public class AdminUserSearchRequest
{
    public string? SEARCH { get; set; }
    public string? STATUS { get; set; }
    public int PAGE { get; set; } = 1;
    public int PAGE_SIZE { get; set; } = 20;
}

public class AdminUserResponse
{
    public required string USER_ID { get; set; }
    public required string EMAIL { get; set; }
    public string? FULL_NAME { get; set; }
    public string? PHONE { get; set; }
    public string? LOCATION { get; set; }
    public int EXPERIENCE_YEARS { get; set; }
    public string STATUS { get; set; } = "Active";
    public DateTime CREATED_AT { get; set; }
    public int TOTAL_APPLICATIONS { get; set; }
}

public class AdminUserDetailResponse
{
    public required string USER_ID { get; set; }
    public required string EMAIL { get; set; }
    public string? FULL_NAME { get; set; }
    public string? PHONE { get; set; }
    public string? LOCATION { get; set; }
    public int EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
    public string STATUS { get; set; } = "Active";
    public DateTime CREATED_AT { get; set; }
    public string? ACTIVE_RESUME_NAME { get; set; }
    public long? RESUME_FILE_SIZE { get; set; }
    public DateTime? RESUME_UPLOADED_AT { get; set; }
}

public class UpdateUserStatusRequest
{
    public bool IS_ACTIVE { get; set; }
}

// Job DTOs
public class AdminJobSearchRequest
{
    public string? SEARCH { get; set; }
    public string? SOURCE { get; set; }
    public string? LOCATION { get; set; }
    public string? STATUS { get; set; }
    public int PAGE { get; set; } = 1;
    public int PAGE_SIZE { get; set; } = 20;
}

public class AdminJobResponse
{
    public Guid JOB_ID { get; set; }
    public string? EXTERNAL_JOB_ID { get; set; }
    public required string JOB_TITLE { get; set; }
    public required string COMPANY_NAME { get; set; }
    public string? COMPANY_DOMAIN { get; set; }
    public string? COMPANY_LOGO { get; set; }
    public required string LOCATION { get; set; }
    public required string SOURCE_NAME { get; set; }
    public int JOB_TYPE { get; set; }
    public int WORK_MODE { get; set; }
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? MIN_EXPERIENCE { get; set; }
    public int? MAX_EXPERIENCE { get; set; }
    public string? JOB_URL { get; set; }
    public string? APPLICATION_URL { get; set; }
    public string? REQUIRED_SKILLS { get; set; }
    public string? DESCRIPTION { get; set; }
    public DateTime POSTED_DATE { get; set; }
    public string STATUS { get; set; } = "Active";
    public int APPLICATION_COUNT { get; set; }
}

public class AdminJobDetailResponse
{
    public Guid JOB_ID { get; set; }
    public string? EXTERNAL_JOB_ID { get; set; }
    public required string JOB_TITLE { get; set; }
    public string? DESCRIPTION { get; set; }
    public required string COMPANY_NAME { get; set; }
    public string? COMPANY_DOMAIN { get; set; }
    public string? COMPANY_LOGO { get; set; }
    public required string LOCATION { get; set; }
    public required string SOURCE_NAME { get; set; }
    public int JOB_TYPE { get; set; }
    public int WORK_MODE { get; set; }
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? MIN_EXPERIENCE { get; set; }
    public int? MAX_EXPERIENCE { get; set; }
    public DateTime POSTED_DATE { get; set; }
    public string? JOB_URL { get; set; }
    public string? APPLICATION_URL { get; set; }
    public string? REQUIRED_SKILLS { get; set; }
    public string STATUS { get; set; } = "Active";
    public int APPLICATION_COUNT { get; set; }
}

public class CreateJobRequest
{
    public string JOB_TITLE { get; set; } = string.Empty;
    public string COMPANY_NAME { get; set; } = string.Empty;
    public string? COMPANY_DOMAIN { get; set; }
    public string? COMPANY_LOGO { get; set; }
    public string LOCATION { get; set; } = "Remote";
    public string? DESCRIPTION { get; set; }
    public int WORK_MODE { get; set; } = 1; // 0=OnSite, 1=Hybrid, 2=Remote
    public int JOB_TYPE { get; set; } = 0; // 0=FullTime
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? MIN_EXPERIENCE { get; set; }
    public int? MAX_EXPERIENCE { get; set; }
    public string JOB_URL { get; set; } = string.Empty;
    public string? APPLICATION_URL { get; set; }
    public string? REQUIRED_SKILLS { get; set; }
    public string? SOURCE_NAME { get; set; }
    public bool IS_ACTIVE { get; set; } = true;
}

public class UpdateJobRequest
{
    public string? JOB_TITLE { get; set; }
    public string? COMPANY_NAME { get; set; }
    public string? COMPANY_DOMAIN { get; set; }
    public string? COMPANY_LOGO { get; set; }
    public string? LOCATION { get; set; }
    public string? DESCRIPTION { get; set; }
    public int? WORK_MODE { get; set; }
    public int? JOB_TYPE { get; set; }
    public decimal? SALARY_MIN { get; set; }
    public decimal? SALARY_MAX { get; set; }
    public int? MIN_EXPERIENCE { get; set; }
    public int? MAX_EXPERIENCE { get; set; }
    public string? JOB_URL { get; set; }
    public string? APPLICATION_URL { get; set; }
    public string? REQUIRED_SKILLS { get; set; }
    public bool? IS_ACTIVE { get; set; }
}

public class UpdateJobStatusRequest
{
    public bool IS_ACTIVE { get; set; }
}

// Application Monitoring DTOs
public class AdminApplicationSearchRequest
{
    public string? SEARCH { get; set; }
    public string? USER_ID { get; set; }
    public Guid? JOB_ID { get; set; }
    public string? COMPANY_NAME { get; set; }
    public int? STATUS { get; set; }
    public string? SOURCE { get; set; }
    public DateTime? FROM_DATE { get; set; }
    public DateTime? TO_DATE { get; set; }
    public string? LOCATION { get; set; }
    public int PAGE { get; set; } = 1;
    public int PAGE_SIZE { get; set; } = 20;
}

public class AdminApplicationResponse
{
    public Guid APPLICATION_ID { get; set; }
    public required string USER_ID { get; set; }
    public required string USER_NAME { get; set; }
    public required string USER_EMAIL { get; set; }
    public Guid JOB_ID { get; set; }
    public required string JOB_TITLE { get; set; }
    public required string COMPANY_NAME { get; set; }
    public required string LOCATION { get; set; }
    public required string SOURCE { get; set; }
    public int STATUS { get; set; }
    public double MATCH_SCORE { get; set; }
    public DateTime APPLIED_DATE { get; set; }
    public DateTime LAST_UPDATED { get; set; }
}

// Job Source DTOs
public class AdminJobSourceResponse
{
    public Guid SOURCE_ID { get; set; }
    public required string NAME { get; set; }
    public required string BASE_URL { get; set; }
    public bool IS_ACTIVE { get; set; }
    public required string CONNECTOR_TYPE_NAME { get; set; }
    public int TOTAL_JOBS_DISCOVERED { get; set; }
    public int NEW_JOBS_TODAY { get; set; }
    public DateTime? LAST_RUN_TIME { get; set; }
    public string CONNECTION_STATUS { get; set; } = "Connected"; // "Connected", "Awaiting Credentials", "API Error", "Disabled"
    public string AUTH_STATUS { get; set; } = "Public Open API"; // "Public Open API", "Partner Key Required", "Configured"
    public string LAST_SYNC_STATUS { get; set; } = "Success";
    public string? LAST_SYNC_ERROR { get; set; }
    public string API_RESPONSE_STATUS { get; set; } = "200 OK";
    public DateTime? NEXT_SYNC_TIME { get; set; }
    public bool HAS_CREDENTIALS { get; set; }
    public string? CLIENT_ID { get; set; }
}

public class CreateJobSourceRequest
{
    public required string Name { get; set; }
    public required string BaseUrl { get; set; }
    public string? ConnectorTypeName { get; set; }
    public string? AuthType { get; set; }
    public string? ApiKey { get; set; }
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public bool IsActive { get; set; } = true;
}

public class ConfigureJobSourceCredentialsRequest
{
    public string? ApiKey { get; set; }
    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string? AuthType { get; set; }
}

public class TestJobSourceResponse
{
    public Guid SourceId { get; set; }
    public string SourceName { get; set; } = string.Empty;
    public bool IsSuccess { get; set; }
    public int StatusCode { get; set; }
    public string StatusText { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public int SampleJobsFound { get; set; }
    public double ResponseTimeMs { get; set; }
    public string ConnectionState { get; set; } = "Connected";
}

public class AdminJobSourceJobsResponse
{
    public Guid SourceId { get; set; }
    public string SourceName { get; set; } = string.Empty;
    public int TotalJobs { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public List<AdminJobResponse> Jobs { get; set; } = new();
}

public class SyncJobSourceResponse
{
    public Guid SourceId { get; set; }
    public string SourceName { get; set; } = string.Empty;
    public int JobsFetched { get; set; }
    public int JobsSaved { get; set; }
    public string Message { get; set; } = string.Empty;
}

public class UpdateJobSourceStatusRequest
{
    public bool IS_ACTIVE { get; set; }
}

public class AdminJobSourceLogResponse
{
    public Guid LOG_ID { get; set; }
    public required string SOURCE { get; set; }
    public DateTime LAST_RUN { get; set; }
    public int TOTAL_JOBS_FETCHED { get; set; }
    public int NEW_JOBS { get; set; }
    public int DUPLICATE_JOBS { get; set; }
    public int FAILED_JOBS { get; set; }
    public required string STATUS { get; set; }
    public string? ERROR_MESSAGE { get; set; }
}

// Report DTOs
public class AdminReportRequest
{
    public DateTime? FROM_DATE { get; set; }
    public DateTime? TO_DATE { get; set; }
    public string? SOURCE { get; set; }
    public string? LOCATION { get; set; }
    public int? STATUS { get; set; }
}

public class AdminReportResponse
{
    public DateTime REPORT_DATE { get; set; }
    public int TOTAL_APPLICATIONS { get; set; }
    public int SUBMITTED_COUNT { get; set; }
    public int REJECTED_COUNT { get; set; }
    public int INTERVIEW_COUNT { get; set; }
    public int OFFER_COUNT { get; set; }
}

public class AdminReportGroupItem
{
    public required string GROUP_NAME { get; set; }
    public int TOTAL_COUNT { get; set; }
}

// Activity & Audit Log DTOs
public class AdminActivityLogResponse
{
    public Guid LOG_ID { get; set; }
    public string? USER_ID { get; set; }
    public required string ACTION { get; set; }
    public string? DESCRIPTION { get; set; }
    public string? IP_ADDRESS { get; set; }
    public DateTime CREATED_DATE { get; set; }
}

public class AdminAuditLogResponse
{
    public Guid AUDIT_ID { get; set; }
    public required string ADMIN_ID { get; set; }
    public required string ACTION { get; set; }
    public required string ENTITY_TYPE { get; set; }
    public string? ENTITY_ID { get; set; }
    public string? DESCRIPTION { get; set; }
    public string? IP_ADDRESS { get; set; }
    public DateTime CREATED_DATE { get; set; }
}

// Settings DTOs
public class AdminSystemSettingDto
{
    public required string SETTING_KEY { get; set; }
    public required string SETTING_VALUE { get; set; }
    public string? DESCRIPTION { get; set; }
    public DateTime UPDATED_AT { get; set; }
}

public class UpdateAdminSettingsRequest
{
    public required string SETTING_KEY { get; set; }
    public required string SETTING_VALUE { get; set; }
}
