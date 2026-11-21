namespace AutoJobAgent.Application.DTOs.Application;

public class CreateApplicationRequest
{
    public Guid JOB_ID { get; set; }
    public int SUBMISSION_MODE { get; set; } = 1;
    public string? NOTES { get; set; }
}

public class UpdateApplicationStatusRequest
{
    public Guid APPLICATION_ID { get; set; }
    public int STATUS { get; set; }
    public string? REMARKS { get; set; }
    public string? NOTES { get; set; }
}

public class AddApplicationNoteRequest
{
    public Guid APPLICATION_ID { get; set; }
    public required string NOTE { get; set; }
}

public class ApplicationResponse
{
    public Guid APPLICATION_ID { get; set; }
    public Guid JOB_ID { get; set; }
    public string EXTERNAL_JOB_ID { get; set; } = string.Empty;
    public string JOB_TITLE { get; set; } = string.Empty;
    public string LOCATION { get; set; } = string.Empty;
    public string SOURCE { get; set; } = string.Empty;
    public string SOURCE_NAME { get; set; } = string.Empty;
    public string COMPANY_NAME { get; set; } = string.Empty;
    public string? COMPANY_LOGO { get; set; }
    public string? JOB_URL { get; set; }
    public int STATUS { get; set; }
    public string STATUS_NAME { get; set; } = string.Empty;
    public int SUBMISSION_MODE { get; set; }
    public double MATCH_SCORE { get; set; }
    public DateTime APPLIED_DATE { get; set; }
    public DateTime? APPLIED_AT { get; set; }
    public string APPLICATION_METHOD { get; set; } = "Automatic Engine";
    public string? RESUME_NAME { get; set; }
    public string? COVER_LETTER_NAME { get; set; }
    public int CONFIRMATION_EMAIL_STATUS { get; set; } = 1;
    public string CONFIRMATION_EMAIL_STATUS_NAME { get; set; } = "Pending";
    public DateTime? CONFIRMATION_RECEIVED_AT { get; set; }
    public string? FAILURE_REASON { get; set; }
    public string? FAILED_STEP { get; set; }
    public string? NOTES { get; set; }
    public DateTime CREATED_AT { get; set; }
    public DateTime? UPDATED_AT { get; set; }
}

public class ApplicationSubmittedFieldDto
{
    public Guid FIELD_ID { get; set; }
    public Guid APPLICATION_ID { get; set; }
    public string FIELD_NAME { get; set; } = string.Empty;
    public string FIELD_VALUE { get; set; } = string.Empty;
    public string CATEGORY { get; set; } = "General";
    public bool IS_CUSTOM_QUESTION { get; set; }
}

public class ApplicationEmailConfirmationDto
{
    public Guid CONFIRMATION_ID { get; set; }
    public Guid APPLICATION_ID { get; set; }
    public string FROM_EMAIL { get; set; } = string.Empty;
    public string SUBJECT { get; set; } = string.Empty;
    public DateTime RECEIVED_AT { get; set; }
    public string? MESSAGE_ID { get; set; }
    public string? BODY_SNIPPET { get; set; }
    public bool IS_MATCHED { get; set; }
}

public class AutomationJobLogDto
{
    public string JOB_TITLE { get; set; } = string.Empty;
    public string COMPANY_NAME { get; set; } = string.Empty;
    public string STAGE { get; set; } = string.Empty;
    public double MATCH_SCORE { get; set; }
    public string STATUS_REASON { get; set; } = string.Empty;
    public DateTime TIMESTAMP { get; set; } = DateTime.UtcNow;
}

public class AutomationTelemetryStatusDto
{
    public bool IS_RUNNING { get; set; }
    public string STATUS { get; set; } = "Idle";
    public int JOBS_SCANNED { get; set; }
    public int JOBS_VERIFIED { get; set; }
    public int JOBS_MATCHED { get; set; }
    public int APPLICATIONS_STARTED { get; set; }
    public int APPLICATIONS_SUBMITTED { get; set; }
    public int ACTION_REQUIRED_COUNT { get; set; }
    public int FAILED_COUNT { get; set; }
    public string CURRENT_SOURCE { get; set; } = "Live Job Feed";
    public DateTime? LAST_RUN_TIME { get; set; }
    public List<AutomationJobLogDto> JOB_LOGS { get; set; } = new();
}

public class DashboardStatisticsResponse
{
    public int JOBS_DISCOVERED { get; set; }
    public int JOBS_MATCHED { get; set; }
    public int APPLICATIONS_STARTED { get; set; }
    public int APPLICATIONS_SUBMITTED { get; set; }
    public int CONFIRMED_COUNT { get; set; }
    public int ACTION_REQUIRED_COUNT { get; set; }
    public int FAILED_COUNT { get; set; }
    public int INTERVIEWS_COUNT { get; set; }
    public int OFFERS_COUNT { get; set; }
}

public class ApplicationHistoryResponse
{
    public Guid EVENT_ID { get; set; }
    public int STATUS_FROM { get; set; }
    public int STATUS_TO { get; set; }
    public DateTime TIMESTAMP { get; set; }
    public string? EVENT_TYPE { get; set; }
    public string? MESSAGE { get; set; }
}

public class ApplicationAnswerResponse
{
    public Guid ANSWER_ID { get; set; }
    public string QUESTION { get; set; } = string.Empty;
    public string ANSWER { get; set; } = string.Empty;
    public string ANSWER_SOURCE { get; set; } = string.Empty;
    public bool IS_AI_GENERATED { get; set; }
    public bool IS_USER_APPROVED { get; set; }
}

public class ApplicationStatusResponse
{
    public Guid APPLICATION_ID { get; set; }
    public int STATUS { get; set; }
    public string STATUS_NAME { get; set; } = string.Empty;
    public DateTime UPDATED_AT { get; set; }
}

public class NotificationResponse
{
    public Guid NOTIFICATION_ID { get; set; }
    public string TITLE { get; set; } = string.Empty;
    public string MESSAGE { get; set; } = string.Empty;
    public int TYPE { get; set; }
    public bool IS_READ { get; set; }
    public DateTime CREATED_AT { get; set; }
}
