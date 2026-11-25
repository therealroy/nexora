using AutoJobAgent.Application.DTOs.Application;
using AutoJobAgent.Application.DTOs.Auth;
using AutoJobAgent.Application.DTOs.Dashboard;
using AutoJobAgent.Application.DTOs.Job;
using AutoJobAgent.Application.DTOs.Profile;
using AutoJobAgent.Application.DTOs.Resume;

namespace AutoJobAgent.Application.Interfaces;

public interface IApiService
{
    // Auth
    Task<LoginResponse?> LoginAsync(LoginRequest request);
    Task<RegisterResponse?> RegisterAsync(RegisterRequest request);

    // Profile
    Task<UserProfileResponse?> GetUserProfileAsync(string userId);
    Task<UserProfileResponse?> UpdateUserProfileAsync(string userId, UpdateUserProfileRequest request);

    // Resume
    Task<ResumeResponse?> UploadResumeAsync(string userId, string fileName, string storedFileName, string contentType, long fileSize, string? rawText);
    Task<ResumeResponse?> GetActiveUserResumeAsync(string userId);
    Task<ResumeResponse?> UpdateActiveResumeTextAsync(string userId, string rawText);

    // Jobs & AI Matching
    Task<List<JobResponse>> SearchJobsAsync(JobSearchRequest request, string userId);
    Task<JobResponse?> GetJobByIdAsync(string userId, string jobId);
    Task<List<JobSourceResponse>> GetJobSourcesAsync();
    Task<JobStatisticsDto> GetJobStatisticsAsync(string userId);
    Task<AutomationTelemetryStatusDto> SyncAllConnectorsAsync(string userId);
    Task<JobMatchResponse?> CalculateJobMatchAsync(string userId, string jobId);
    Task<List<PlatformIntegrationDto>> GetPlatformIntegrationsAsync();
    Task<PlatformIntegrationDto?> UpdatePlatformIntegrationAsync(UpdatePlatformIntegrationRequest request);

    // Applications
    Task<int> CheckAlreadyAppliedAsync(string userId, string jobId);
    Task<ApplicationResponse?> CreateApplicationAsync(string userId, CreateApplicationRequest request);
    Task<List<ApplicationResponse>> GetApplicationsAsync(string userId, int? status = null, string? source = null, string? location = null, string? company = null, double? minMatchScore = null, int page = 1, int pageSize = 20);
    Task<ApplicationResponse?> GetApplicationByIdAsync(string userId, string applicationId);
    Task<ApplicationResponse?> UpdateApplicationStatusAsync(string userId, UpdateApplicationStatusRequest request);
    Task<ApplicationResponse?> AddApplicationNoteAsync(string userId, AddApplicationNoteRequest request);
    Task<List<ApplicationHistoryResponse>> GetApplicationHistoryAsync(string userId, string applicationId);
    Task<List<ApplicationAnswerResponse>> GetApplicationAnswersAsync(string userId, string applicationId);

    // Applications Telemetry & Submitted Data
    Task<List<ApplicationSubmittedFieldDto>> GetApplicationSubmittedFieldsAsync(string userId, string applicationId);
    Task<ApplicationEmailConfirmationDto?> GetApplicationEmailConfirmationAsync(string userId, string applicationId);

    // Dashboard Statistics & Automation Engine Telemetry
    Task<DashboardResponse?> GetDashboardAsync(string userId);
    Task<DashboardStatisticsResponse> GetDashboardStatisticsAsync(string userId);
    Task<List<ApplicationSourceResponse>> GetApplicationSourcesAsync(string userId);
    Task<List<ApplicationLocationResponse>> GetTargetLocationsAsync(string userId);
    Task<AutomationTelemetryStatusDto> GetAutomationTelemetryStatusAsync(string userId);
    Task<AutomationTelemetryStatusDto> RunAutomationEngineCycleAsync(string userId);

    Task<DailyReportResponse?> GetDailyReportAsync(DateTime date);
    Task<DailyReportResponse?> GetReportByIdAsync(Guid reportId);
    Task<List<DailyReportResponse>> GetDailyReportHistoryAsync();
    Task<List<NotificationResponse>> GetNotificationsAsync(string userId);
    Task<bool> MarkNotificationAsReadAsync(string userId, string? notificationId = null);
    Task<bool> ClearSystemDataAsync();
}
