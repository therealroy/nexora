namespace AutoJobAgent.Application.DTOs.Dashboard;

public class DashboardSummaryResponse
{
    public int TOTAL_JOBS_FOUND { get; set; }
    public int TOTAL_MATCHED_JOBS { get; set; }
    public int TOTAL_APPLICATIONS { get; set; }
    public int TOTAL_SUBMITTED { get; set; }
    public int TOTAL_PENDING { get; set; }
    public int TOTAL_REJECTED { get; set; }
    public int TOTAL_INTERVIEWS { get; set; }
    public int TOTAL_OFFERS { get; set; }
    public int TOTAL_ACTION_REQUIRED { get; set; }
}

public class ApplicationSourceResponse
{
    public string SOURCE_NAME { get; set; } = string.Empty;
    public int APPLICATION_COUNT { get; set; }
}

public class ApplicationLocationResponse
{
    public string LOCATION_NAME { get; set; } = string.Empty;
    public int APPLICATION_COUNT { get; set; }
}

public class DashboardResponse
{
    public DashboardSummaryResponse? Summary { get; set; }
    public List<ApplicationSourceResponse> Sources { get; set; } = new();
    public List<ApplicationLocationResponse> Locations { get; set; } = new();
}

public class DailyReportResponse
{
    public Guid REPORT_ID { get; set; }
    public DateTime REPORT_DATE { get; set; }
    public int DISCOVERED_COUNT { get; set; }
    public int MATCHED_COUNT { get; set; }
    public int SUBMITTED_COUNT { get; set; }
    public int PENDING_COUNT { get; set; }
    public int ACTION_REQUIRED_COUNT { get; set; }
    public int FAILED_COUNT { get; set; }
    public int INTERVIEW_COUNT { get; set; }
    public int REJECTION_COUNT { get; set; }
    public int OFFER_COUNT { get; set; }
    public double AVERAGE_MATCH_SCORE { get; set; }
    public string? BREAKDOWN_BY_SOURCE_JSON { get; set; }
    public string? BREAKDOWN_BY_LOCATION_JSON { get; set; }
}
