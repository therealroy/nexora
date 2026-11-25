using AutoJobAgent.Application.DTOs.Admin;

namespace AutoJobAgent.Application.Interfaces;

public interface IAdminApiService
{
    Task<AdminDashboardResponse?> GetAdminDashboardAsync();

    Task<List<AdminUserResponse>> GetUsersAsync(AdminUserSearchRequest request);
    Task<AdminUserDetailResponse?> GetUserByIdAsync(string userId);
    Task<bool> UpdateUserStatusAsync(string userId, bool isActive);
    Task<bool> DeleteUserAsync(string userId);

    Task<List<AdminJobResponse>> GetJobsAsync(AdminJobSearchRequest request);
    Task<AdminJobDetailResponse?> GetJobByIdAsync(Guid jobId);
    Task<AdminJobDetailResponse> CreateJobAsync(CreateJobRequest request);
    Task<bool> UpdateJobStatusAsync(Guid jobId, bool isActive);
    Task<bool> UpdateJobAsync(Guid jobId, UpdateJobRequest request);
    Task<bool> DeleteJobAsync(Guid jobId);

    Task<List<AdminApplicationResponse>> GetApplicationsAsync(AdminApplicationSearchRequest request);

    Task<List<AdminJobSourceResponse>> GetJobSourcesAsync();
    Task<AdminJobSourceResponse> CreateJobSourceAsync(CreateJobSourceRequest request);
    Task<bool> DeleteJobSourceAsync(Guid sourceId);
    Task<bool> UpdateJobSourceStatusAsync(Guid sourceId, bool isActive);
    Task<List<AdminJobSourceLogResponse>> GetJobSourceLogsAsync(int page, int pageSize);

    Task<List<AdminReportResponse>> GetApplicationReportAsync(AdminReportRequest request);
    Task<List<AdminReportGroupItem>> GetApplicationReportBySourceAsync(AdminReportRequest request);
    Task<List<AdminReportGroupItem>> GetApplicationReportByLocationAsync(AdminReportRequest request);
    Task<List<AdminReportGroupItem>> GetApplicationReportByStatusAsync(AdminReportRequest request);

    Task<List<AdminActivityLogResponse>> GetActivityLogsAsync(string? userId, int page, int pageSize);
    Task<bool> InsertAuditLogAsync(string adminId, string action, string entityType, string? entityId, string? description, string? ipAddress);

    Task<List<AdminSystemSettingDto>> GetSettingsAsync();
    Task<bool> UpdateSettingAsync(string key, string value);
    Task<bool> ClearSystemDataAsync();
}
