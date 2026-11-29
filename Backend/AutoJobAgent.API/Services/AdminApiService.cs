using System.Data;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Dapper;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class AdminApiService : IAdminApiService
{
    private readonly string? _connectionString;
    private readonly bool _useSqlite;
    private readonly Persistence.ApplicationDbContext _dbContext;

    public AdminApiService(IConfiguration configuration, Persistence.ApplicationDbContext dbContext)
    {
        _connectionString = configuration.GetConnectionString("SQLconstring_1") 
            ?? configuration.GetConnectionString("DefaultConnection");
        _useSqlite = configuration.GetValue<bool>("UseSqlite", true);
        _dbContext = dbContext;
    }

    private SqlConnection GetConnection() => new SqlConnection(_connectionString);

    public async Task<AdminDashboardResponse?> GetAdminDashboardAsync()
    {
        try
        {
            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    using var multi = await conn.QueryMultipleAsync("PROC_ADMIN_GET_DASHBOARD", commandType: CommandType.StoredProcedure);

                    var userCounts = await multi.ReadFirstOrDefaultAsync<dynamic>();
                    var jobCounts = await multi.ReadFirstOrDefaultAsync<dynamic>();
                    var appCounts = await multi.ReadFirstOrDefaultAsync<dynamic>();
                    var sourceCounts = await multi.ReadFirstOrDefaultAsync<dynamic>();
                    var periodCounts = await multi.ReadFirstOrDefaultAsync<dynamic>();

                    var dashboard = new AdminDashboardResponse();

                    if (userCounts != null)
                    {
                        dashboard.TOTAL_USERS = (int)(userCounts.TOTAL_USERS ?? 0);
                        dashboard.ACTIVE_USERS = (int)(userCounts.ACTIVE_USERS ?? 0);
                        dashboard.INACTIVE_USERS = (int)(userCounts.INACTIVE_USERS ?? 0);
                    }

                    if (jobCounts != null)
                    {
                        dashboard.TOTAL_JOBS = (int)(jobCounts.TOTAL_JOBS ?? 0);
                        dashboard.ACTIVE_JOBS = (int)(jobCounts.ACTIVE_JOBS ?? 0);
                        dashboard.EXPIRED_JOBS = (int)(jobCounts.EXPIRED_JOBS ?? 0);
                    }

                    if (appCounts != null)
                    {
                        dashboard.TOTAL_APPLICATIONS = (int)(appCounts.TOTAL_APPLICATIONS ?? 0);
                        dashboard.SUBMITTED_APPLICATIONS = (int)(appCounts.SUBMITTED_APPLICATIONS ?? 0);
                        dashboard.PENDING_APPLICATIONS = (int)(appCounts.PENDING_APPLICATIONS ?? 0);
                        dashboard.REJECTED_APPLICATIONS = (int)(appCounts.REJECTED_APPLICATIONS ?? 0);
                        dashboard.INTERVIEW_APPLICATIONS = (int)(appCounts.INTERVIEW_APPLICATIONS ?? 0);
                        dashboard.OFFER_APPLICATIONS = (int)(appCounts.OFFER_APPLICATIONS ?? 0);
                    }

                    if (sourceCounts != null)
                    {
                        dashboard.TOTAL_JOB_SOURCES = (int)(sourceCounts.TOTAL_JOB_SOURCES ?? 0);
                    }

                    if (periodCounts != null)
                    {
                        dashboard.APPLICATIONS_TODAY = (int)(periodCounts.APPLICATIONS_TODAY ?? 0);
                        dashboard.APPLICATIONS_THIS_WEEK = (int)(periodCounts.APPLICATIONS_THIS_WEEK ?? 0);
                        dashboard.APPLICATIONS_THIS_MONTH = (int)(periodCounts.APPLICATIONS_THIS_MONTH ?? 0);
                        dashboard.JOB_SEARCHES_TODAY = (int)(periodCounts.JOB_SEARCHES_TODAY ?? 0);
                        dashboard.JOB_SEARCHES_THIS_WEEK = (int)(periodCounts.JOB_SEARCHES_THIS_WEEK ?? 0);
                    }

                    return dashboard;
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_GET_DASHBOARD failed, falling back to EF Core");
                }
            }

            var totalUsers = await _dbContext.UserProfiles.CountAsync();
            var totalJobs = await _dbContext.Jobs.CountAsync();
            var activeJobs = await _dbContext.Jobs.CountAsync(j => j.Status == Domain.Enums.JobListingStatus.Active);
            var expiredJobs = await _dbContext.Jobs.CountAsync(j => j.Status == Domain.Enums.JobListingStatus.Expired);
            var totalApps = await _dbContext.Applications.CountAsync();
            var submittedApps = await _dbContext.Applications.CountAsync(a => a.Status == Domain.Enums.ApplicationStatus.Submitted);
            var totalSources = await _dbContext.JobSources.CountAsync();

            return new AdminDashboardResponse
            {
                TOTAL_USERS = totalUsers,
                ACTIVE_USERS = totalUsers,
                TOTAL_JOBS = totalJobs,
                ACTIVE_JOBS = activeJobs > 0 ? activeJobs : totalJobs,
                EXPIRED_JOBS = expiredJobs,
                TOTAL_APPLICATIONS = totalApps,
                SUBMITTED_APPLICATIONS = submittedApps,
                TOTAL_JOB_SOURCES = totalSources
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetAdminDashboardAsync");
            return new AdminDashboardResponse();
        }
    }

    public async Task<List<AdminUserResponse>> GetUsersAsync(AdminUserSearchRequest request)
    {
        try
        {
            var demoEmails = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "admin@example.com",
                "candidate@example.com",
                "sneha.nair@example.com",
                "ananya.d@example.com",
                "vikram.patel@example.com",
                "rahul.verma@example.com",
                "priya.sharma@example.com"
            };

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@SEARCH", request.SEARCH);
                    p.Add("@STATUS", request.STATUS);
                    p.Add("@PAGE", request.PAGE);
                    p.Add("@PAGE_SIZE", request.PAGE_SIZE);

                    var res = await conn.QueryAsync<AdminUserResponse>("PROC_ADMIN_FETCH_USERS", p, commandType: CommandType.StoredProcedure);
                    if (res != null && res.Any())
                    {
                        var filtered = res
                            .Where(u => !string.IsNullOrEmpty(u.EMAIL)
                                     && !u.EMAIL.EndsWith("@autojobagent.local", StringComparison.OrdinalIgnoreCase)
                                     && !u.EMAIL.EndsWith("@example.com", StringComparison.OrdinalIgnoreCase))
                            .ToList();
                        return filtered;
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_FETCH_USERS failed, falling back to EF Core");
                }
            }

            var profilesQuery = _dbContext.UserProfiles
                .Where(u => !u.Email.ToLower().EndsWith("@autojobagent.local")
                         && !u.Email.ToLower().EndsWith("@example.com")
                         && !u.UserId.StartsWith("cand_"))
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.SEARCH))
            {
                var s = request.SEARCH.ToLower();
                profilesQuery = profilesQuery.Where(u => u.Email.ToLower().Contains(s) || u.FullName.ToLower().Contains(s));
            }

            var profiles = await profilesQuery
                .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
                .ToListAsync();

            var list = new List<AdminUserResponse>();

            foreach (var p in profiles)
            {
                var appCount = await _dbContext.Applications.CountAsync(a => a.UserProfileId == p.Id);
                var user = await _dbContext.Users.FirstOrDefaultAsync(u => u.Id == p.UserId || u.Email == p.Email);
                var isInactive = user != null && user.LockoutEnabled && user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTimeOffset.UtcNow;
                var effectivePhone = !string.IsNullOrWhiteSpace(p.Phone) ? p.Phone : user?.PhoneNumber;
                var effectiveLocation = !string.IsNullOrWhiteSpace(p.CurrentLocation) ? p.CurrentLocation : "Not Specified";
                var effectiveName = !string.IsNullOrWhiteSpace(p.FullName)
                    ? p.FullName
                    : (!string.IsNullOrWhiteSpace(user?.UserName) && !user.UserName.Contains("@") ? user.UserName : p.Email.Split('@')[0]);

                list.Add(new AdminUserResponse
                {
                    USER_ID = p.UserId,
                    EMAIL = p.Email,
                    FULL_NAME = effectiveName,
                    PHONE = !string.IsNullOrWhiteSpace(effectivePhone) ? effectivePhone : "Not Specified",
                    LOCATION = effectiveLocation,
                    EXPERIENCE_YEARS = p.TotalExperienceYears,
                    TOTAL_APPLICATIONS = appCount,
                    STATUS = isInactive ? "Inactive" : "Active",
                    CREATED_AT = p.CreatedAt
                });
            }

            return list;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetUsersAsync");
            return new List<AdminUserResponse>();
        }
    }

    public async Task<AdminUserDetailResponse?> GetUserByIdAsync(string userId)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@USER_ID", userId);

            return await conn.QueryFirstOrDefaultAsync<AdminUserDetailResponse>("PROC_ADMIN_FETCH_USER_BY_ID", p, commandType: CommandType.StoredProcedure);
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetUserByIdAsync for UserID: {UserId}", userId);
            throw;
        }
    }

    public async Task<bool> UpdateUserStatusAsync(string userId, bool isActive)
    {
        try
        {
            var user = await _dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId || u.Email == userId);
            if (user != null)
            {
                if (isActive)
                {
                    user.LockoutEnabled = false;
                    user.LockoutEnd = null;
                }
                else
                {
                    user.LockoutEnabled = true;
                    user.LockoutEnd = DateTimeOffset.UtcNow.AddYears(100);
                }
                await _dbContext.SaveChangesAsync();
            }

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@USER_ID", user != null ? user.Id : userId);
                    p.Add("@IS_ACTIVE", isActive);

                    await conn.ExecuteAsync("PROC_ADMIN_UPDATE_USER_STATUS", p, commandType: CommandType.StoredProcedure);
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "SQL Server PROC_ADMIN_UPDATE_USER_STATUS fallback note: {Msg}", ex.Message);
                }
            }
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in UpdateUserStatusAsync for UserID: {UserId}", userId);
            throw;
        }
    }

    public async Task<bool> DeleteUserAsync(string userId)
    {
        try
        {
            var user = await _dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId || u.Email == userId);
            var effectiveId = user?.Id ?? userId;

            var profile = await _dbContext.UserProfiles.FirstOrDefaultAsync(up => up.UserId == effectiveId || up.Email == userId);
            if (profile != null)
            {
                var apps = await _dbContext.Applications.Where(a => a.UserProfileId == profile.Id).ToListAsync();
                if (apps.Any()) _dbContext.Applications.RemoveRange(apps);

                var runs = await _dbContext.SearchRuns.Where(sr => sr.UserProfileId == profile.Id).ToListAsync();
                if (runs.Any()) _dbContext.SearchRuns.RemoveRange(runs);

                var resumes = await _dbContext.Resumes.Where(r => r.UserProfileId == profile.Id).ToListAsync();
                if (resumes.Any()) _dbContext.Resumes.RemoveRange(resumes);

                var notifications = await _dbContext.Notifications.Where(n => n.UserProfileId == profile.Id).ToListAsync();
                if (notifications.Any()) _dbContext.Notifications.RemoveRange(notifications);

                _dbContext.UserProfiles.Remove(profile);
            }

            if (user != null)
            {
                _dbContext.Users.Remove(user);
            }

            await _dbContext.SaveChangesAsync();

            if (!string.IsNullOrEmpty(_connectionString))
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@USER_ID", effectiveId);

                    await conn.ExecuteAsync("PROC_ADMIN_DELETE_USER", p, commandType: CommandType.StoredProcedure);
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "SQL Server PROC_ADMIN_DELETE_USER fallback note: {Msg}", ex.Message);
                }
            }
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in DeleteUserAsync for UserID: {UserId}", userId);
            throw;
        }
    }

    public async Task<List<AdminJobResponse>> GetJobsAsync(AdminJobSearchRequest request)
    {
        try
        {
            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@SEARCH", request.SEARCH);
                    p.Add("@SOURCE", request.SOURCE);
                    p.Add("@LOCATION", request.LOCATION);
                    p.Add("@STATUS", request.STATUS);
                    p.Add("@PAGE", request.PAGE);
                    p.Add("@PAGE_SIZE", request.PAGE_SIZE);

                    var res = await conn.QueryAsync<AdminJobResponse>("PROC_ADMIN_FETCH_JOBS", p, commandType: CommandType.StoredProcedure);
                    if (res != null && res.Any()) return res.ToList();
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_FETCH_JOBS failed, falling back to EF Core");
                }
            }

            // EF Core SQLite Fallback
            var query = _dbContext.Jobs
                .Include(j => j.Company)
                .Include(j => j.Source)
                .Include(j => j.Applications)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(request.SEARCH))
            {
                var s = request.SEARCH.Trim().ToLower();
                query = query.Where(j => j.JobTitle.ToLower().Contains(s) 
                    || (j.Company != null && j.Company.Name.ToLower().Contains(s))
                    || j.Location.ToLower().Contains(s));
            }

            if (!string.IsNullOrWhiteSpace(request.SOURCE))
            {
                var src = request.SOURCE.Trim().ToLower();
                query = query.Where(j => j.Source != null && j.Source.Name.ToLower().Contains(src));
            }

            if (!string.IsNullOrWhiteSpace(request.LOCATION))
            {
                var loc = request.LOCATION.Trim().ToLower();
                query = query.Where(j => j.Location.ToLower().Contains(loc));
            }

            var jobs = await query
                .OrderByDescending(j => j.PostedDate)
                .Take(request.PAGE_SIZE > 0 ? request.PAGE_SIZE : 100)
                .ToListAsync();

            return jobs.Select(j => {
                string? logo = null;
                if (!string.IsNullOrEmpty(j.Company?.Domain))
                {
                    logo = j.Company.Domain.StartsWith("http") 
                        ? j.Company.Domain 
                        : $"https://logo.clearbit.com/{j.Company.Domain}";
                }
                return new AdminJobResponse
                {
                    JOB_ID = j.Id,
                    EXTERNAL_JOB_ID = j.ExternalJobId,
                    JOB_TITLE = j.JobTitle,
                    COMPANY_NAME = j.Company?.Name ?? "Tech Company",
                    COMPANY_DOMAIN = j.Company?.Domain,
                    COMPANY_LOGO = logo,
                    LOCATION = j.Location,
                    SOURCE_NAME = j.Source?.Name ?? "Platform",
                    JOB_TYPE = (int)j.JobType,
                    WORK_MODE = (int)j.WorkMode,
                    SALARY_MIN = j.SalaryMin,
                    SALARY_MAX = j.SalaryMax,
                    MIN_EXPERIENCE = j.MinimumExperience,
                    MAX_EXPERIENCE = j.MaximumExperience,
                    JOB_URL = j.JobUrl,
                    APPLICATION_URL = j.ApplicationUrl,
                    REQUIRED_SKILLS = j.RequiredSkillsText,
                    DESCRIPTION = j.Description,
                    POSTED_DATE = j.PostedDate,
                    STATUS = j.IsVerified ? "Active" : "Expired",
                    APPLICATION_COUNT = j.Applications?.Count ?? 0
                };
            }).ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetJobsAsync");
            return new List<AdminJobResponse>();
        }
    }

    public async Task<AdminJobDetailResponse?> GetJobByIdAsync(Guid jobId)
    {
        try
        {
            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@JOB_ID", jobId);

                    var res = await conn.QueryFirstOrDefaultAsync<AdminJobDetailResponse>("PROC_ADMIN_FETCH_JOB_BY_ID", p, commandType: CommandType.StoredProcedure);
                    if (res != null) return res;
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_FETCH_JOB_BY_ID failed, falling back to EF Core");
                }
            }

            var j = await _dbContext.Jobs
                .Include(j => j.Company)
                .Include(j => j.Source)
                .Include(j => j.Applications)
                .FirstOrDefaultAsync(j => j.Id == jobId);

            if (j == null) return null;

            string? logo = null;
            if (!string.IsNullOrEmpty(j.Company?.Domain))
            {
                logo = j.Company.Domain.StartsWith("http") 
                    ? j.Company.Domain 
                    : $"https://logo.clearbit.com/{j.Company.Domain}";
            }

            return new AdminJobDetailResponse
            {
                JOB_ID = j.Id,
                EXTERNAL_JOB_ID = j.ExternalJobId,
                JOB_TITLE = j.JobTitle,
                DESCRIPTION = j.Description,
                COMPANY_NAME = j.Company?.Name ?? "Tech Company",
                COMPANY_DOMAIN = j.Company?.Domain,
                COMPANY_LOGO = logo,
                LOCATION = j.Location,
                SOURCE_NAME = j.Source?.Name ?? "Platform",
                JOB_TYPE = (int)j.JobType,
                WORK_MODE = (int)j.WorkMode,
                SALARY_MIN = j.SalaryMin,
                SALARY_MAX = j.SalaryMax,
                MIN_EXPERIENCE = j.MinimumExperience,
                MAX_EXPERIENCE = j.MaximumExperience,
                POSTED_DATE = j.PostedDate,
                JOB_URL = j.JobUrl,
                APPLICATION_URL = j.ApplicationUrl,
                REQUIRED_SKILLS = j.RequiredSkillsText,
                STATUS = j.IsVerified ? "Active" : "Expired",
                APPLICATION_COUNT = j.Applications?.Count ?? 0
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetJobByIdAsync for JobID: {JobId}", jobId);
            return null;
        }
    }

    public async Task<bool> UpdateJobStatusAsync(Guid jobId, bool isActive)
    {
        try
        {
            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@JOB_ID", jobId);
                    p.Add("@POSTED_DATE", isActive ? DateTime.UtcNow : DateTime.UtcNow.AddDays(-60));

                    await conn.ExecuteAsync("PROC_ADMIN_UPDATE_JOB_STATUS", p, commandType: CommandType.StoredProcedure);
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_UPDATE_JOB_STATUS failed, falling back to EF Core");
                }
            }

            var job = await _dbContext.Jobs.FirstOrDefaultAsync(j => j.Id == jobId);
            if (job == null) return false;

            job.IsVerified = isActive;
            job.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync();
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in UpdateJobStatusAsync for JobID: {JobId}", jobId);
            return false;
        }
    }

    public async Task<bool> UpdateJobAsync(Guid jobId, UpdateJobRequest request)
    {
        try
        {
            var job = await _dbContext.Jobs
                .Include(j => j.Company)
                .FirstOrDefaultAsync(j => j.Id == jobId);

            if (job == null) return false;

            if (!string.IsNullOrWhiteSpace(request.JOB_TITLE))
                job.JobTitle = request.JOB_TITLE.Trim();

            if (!string.IsNullOrWhiteSpace(request.LOCATION))
                job.Location = request.LOCATION.Trim();

            if (request.DESCRIPTION != null)
                job.Description = request.DESCRIPTION;

            if (request.WORK_MODE.HasValue)
                job.WorkMode = (Domain.Enums.WorkMode)request.WORK_MODE.Value;

            if (request.JOB_TYPE.HasValue)
                job.JobType = (Domain.Enums.JobType)request.JOB_TYPE.Value;

            if (request.SALARY_MIN.HasValue)
                job.SalaryMin = request.SALARY_MIN.Value;

            if (request.SALARY_MAX.HasValue)
                job.SalaryMax = request.SALARY_MAX.Value;

            if (request.MIN_EXPERIENCE.HasValue)
                job.MinimumExperience = request.MIN_EXPERIENCE.Value;

            if (request.MAX_EXPERIENCE.HasValue)
                job.MaximumExperience = request.MAX_EXPERIENCE.Value;

            if (request.JOB_URL != null)
                job.JobUrl = request.JOB_URL.Trim();

            if (request.APPLICATION_URL != null)
                job.ApplicationUrl = request.APPLICATION_URL.Trim();

            if (request.REQUIRED_SKILLS != null)
                job.RequiredSkillsText = request.REQUIRED_SKILLS;

            if (request.IS_ACTIVE.HasValue)
                job.IsVerified = request.IS_ACTIVE.Value;

            // Company & Logo updates
            if (job.Company != null)
            {
                if (!string.IsNullOrWhiteSpace(request.COMPANY_NAME))
                    job.Company.Name = request.COMPANY_NAME.Trim();

                if (!string.IsNullOrWhiteSpace(request.COMPANY_LOGO))
                    job.Company.Domain = request.COMPANY_LOGO.Trim();
                else if (request.COMPANY_DOMAIN != null)
                    job.Company.Domain = request.COMPANY_DOMAIN.Trim();

                job.Company.UpdatedAt = DateTime.UtcNow;
            }
            else if (!string.IsNullOrWhiteSpace(request.COMPANY_NAME))
            {
                var newCompany = new Domain.Entities.Company
                {
                    Id = Guid.NewGuid(),
                    Name = request.COMPANY_NAME.Trim(),
                    Domain = request.COMPANY_LOGO?.Trim() ?? request.COMPANY_DOMAIN?.Trim(),
                    CreatedAt = DateTime.UtcNow
                };
                _dbContext.Companies.Add(newCompany);
                job.CompanyId = newCompany.Id;
                job.Company = newCompany;
            }

            job.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync();
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in UpdateJobAsync for JobID: {JobId}", jobId);
            return false;
        }
    }

    public async Task<AdminJobDetailResponse> CreateJobAsync(CreateJobRequest request)
    {
        try
        {
            var companyName = string.IsNullOrWhiteSpace(request.COMPANY_NAME) ? "Direct Employer" : request.COMPANY_NAME.Trim();
            var company = await _dbContext.Companies.FirstOrDefaultAsync(c => c.Name.ToLower() == companyName.ToLower());
            if (company == null)
            {
                company = new Domain.Entities.Company
                {
                    Id = Guid.NewGuid(),
                    Name = companyName,
                    Domain = !string.IsNullOrWhiteSpace(request.COMPANY_LOGO) ? request.COMPANY_LOGO.Trim() : request.COMPANY_DOMAIN?.Trim(),
                    Industry = "Technology & Software",
                    CreatedAt = DateTime.UtcNow
                };
                _dbContext.Companies.Add(company);
                await _dbContext.SaveChangesAsync();
            }

            // Find or default to Company Career Pages or first active source
            var sourceName = string.IsNullOrWhiteSpace(request.SOURCE_NAME) ? "Company Career Pages" : request.SOURCE_NAME.Trim();
            var source = await _dbContext.JobSources.FirstOrDefaultAsync(s => s.Name.ToLower() == sourceName.ToLower())
                ?? await _dbContext.JobSources.FirstOrDefaultAsync(s => s.Name.Contains("Company Career"))
                ?? await _dbContext.JobSources.FirstOrDefaultAsync();

            var sourceId = source?.Id ?? Guid.Parse("55555555-5555-5555-5555-555555555555");

            var canonicalUrl = request.JOB_URL?.Trim() ?? string.Empty;
            var appUrl = !string.IsNullOrWhiteSpace(request.APPLICATION_URL) ? request.APPLICATION_URL.Trim() : canonicalUrl;

            var newJob = new Domain.Entities.Job
            {
                Id = Guid.NewGuid(),
                ExternalJobId = "manual-" + Guid.NewGuid().ToString("N")[..8],
                SourceId = sourceId,
                CompanyId = company.Id,
                Company = company,
                JobTitle = request.JOB_TITLE.Trim(),
                Description = request.DESCRIPTION?.Trim() ?? $"Official opening for {request.JOB_TITLE} at {companyName}. Apply directly through the enterprise career gateway.",
                Location = string.IsNullOrWhiteSpace(request.LOCATION) ? "Remote" : request.LOCATION.Trim(),
                WorkMode = (Domain.Enums.WorkMode)request.WORK_MODE,
                JobType = (Domain.Enums.JobType)request.JOB_TYPE,
                SalaryMin = request.SALARY_MIN,
                SalaryMax = request.SALARY_MAX,
                MinimumExperience = request.MIN_EXPERIENCE ?? 0,
                MaximumExperience = request.MAX_EXPERIENCE ?? 5,
                JobUrl = canonicalUrl,
                ApplicationUrl = appUrl,
                RequiredSkillsText = request.REQUIRED_SKILLS?.Trim(),
                PreferredSkillsText = "Direct Employer Career Gateway",
                IsVerified = request.IS_ACTIVE,
                Status = request.IS_ACTIVE ? Domain.Enums.JobListingStatus.Active : Domain.Enums.JobListingStatus.Expired,
                PostedDate = DateTime.UtcNow,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow,
                LastVerifiedAt = DateTime.UtcNow
            };

            _dbContext.Jobs.Add(newJob);
            if (source != null)
            {
                source.TotalJobsDiscovered += 1;
                source.UpdatedAt = DateTime.UtcNow;
            }
            await _dbContext.SaveChangesAsync();

            return new AdminJobDetailResponse
            {
                JOB_ID = newJob.Id,
                EXTERNAL_JOB_ID = newJob.ExternalJobId,
                JOB_TITLE = newJob.JobTitle,
                COMPANY_NAME = company.Name,
                COMPANY_DOMAIN = company.Domain,
                LOCATION = newJob.Location,
                SOURCE_NAME = source?.Name ?? "Company Career Pages",
                JOB_TYPE = (int)newJob.JobType,
                WORK_MODE = (int)newJob.WorkMode,
                SALARY_MIN = newJob.SalaryMin,
                SALARY_MAX = newJob.SalaryMax,
                MIN_EXPERIENCE = newJob.MinimumExperience,
                MAX_EXPERIENCE = newJob.MaximumExperience,
                JOB_URL = newJob.JobUrl,
                APPLICATION_URL = newJob.ApplicationUrl,
                DESCRIPTION = newJob.Description,
                REQUIRED_SKILLS = newJob.RequiredSkillsText,
                POSTED_DATE = newJob.PostedDate,
                STATUS = newJob.Status.ToString()
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error creating manual job");
            throw;
        }
    }

    public async Task<bool> DeleteJobAsync(Guid jobId)
    {
        try
        {
            var job = await _dbContext.Jobs.FirstOrDefaultAsync(j => j.Id == jobId);
            if (job == null) return false;

            _dbContext.Jobs.Remove(job);
            await _dbContext.SaveChangesAsync();
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in DeleteJobAsync for JobID: {JobId}", jobId);
            return false;
        }
    }

    public async Task<List<AdminApplicationResponse>> GetApplicationsAsync(AdminApplicationSearchRequest request)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@SEARCH", request.SEARCH);
            p.Add("@USER_ID", request.USER_ID);
            p.Add("@JOB_ID", request.JOB_ID);
            p.Add("@COMPANY_NAME", request.COMPANY_NAME);
            p.Add("@STATUS", request.STATUS);
            p.Add("@SOURCE", request.SOURCE);
            p.Add("@FROM_DATE", request.FROM_DATE);
            p.Add("@TO_DATE", request.TO_DATE);
            p.Add("@LOCATION", request.LOCATION);
            p.Add("@PAGE", request.PAGE);
            p.Add("@PAGE_SIZE", request.PAGE_SIZE);

            var res = await conn.QueryAsync<AdminApplicationResponse>("PROC_ADMIN_FETCH_APPLICATIONS", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetApplicationsAsync");
            throw;
        }
    }

    public async Task<List<AdminJobSourceResponse>> GetJobSourcesAsync()
    {
        try
        {
            var efSources = await _dbContext.JobSources.ToListAsync();
            var jobCountsBySource = await _dbContext.Jobs
                .GroupBy(j => j.SourceId)
                .Select(g => new { SourceId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.SourceId, x => x.Count);

            var yesterday = DateTime.UtcNow.Date.AddDays(-1);
            var newJobsBySource = await _dbContext.Jobs
                .Where(j => j.PostedDate >= yesterday)
                .GroupBy(j => j.SourceId)
                .Select(g => new { SourceId = g.Key, Count = g.Count() })
                .ToDictionaryAsync(x => x.SourceId, x => x.Count);

            var result = new List<AdminJobSourceResponse>();

            foreach (var s in efSources)
            {
                jobCountsBySource.TryGetValue(s.Id, out var count);
                newJobsBySource.TryGetValue(s.Id, out var newToday);

                bool isPartner = s.Name.Contains("Indeed", StringComparison.OrdinalIgnoreCase) ||
                                 s.Name.Contains("LinkedIn", StringComparison.OrdinalIgnoreCase) ||
                                 s.Name.Contains("Naukri", StringComparison.OrdinalIgnoreCase) ||
                                 s.Name.Contains("Apna", StringComparison.OrdinalIgnoreCase) ||
                                 s.Name.Contains("WorkIndia", StringComparison.OrdinalIgnoreCase) ||
                                 s.Name.Contains("Superset", StringComparison.OrdinalIgnoreCase);

                bool hasCreds = !string.IsNullOrWhiteSpace(s.ApiKey) || !string.IsNullOrWhiteSpace(s.ClientId);

                string connStatus;
                string authStatus;
                string apiRespStatus;

                if (!s.IsActive)
                {
                    connStatus = "Disabled";
                    authStatus = isPartner ? "Partner Key Required" : "Public API";
                    apiRespStatus = "Paused";
                }
                else if (isPartner && !hasCreds)
                {
                    connStatus = "Awaiting Credentials";
                    authStatus = "Partner Key Required";
                    apiRespStatus = "401 Required";
                }
                else if (s.LastSyncStatus == "Failed")
                {
                    connStatus = "API Error";
                    authStatus = isPartner ? (hasCreds ? "Configured" : "Partner Key Required") : "Public Open API";
                    apiRespStatus = s.LastSyncError?.Contains("HTTP") == true ? s.LastSyncError : "500 Error";
                }
                else
                {
                    connStatus = "Connected";
                    authStatus = isPartner ? "Configured (Partner API)" : "Public Open API";
                    apiRespStatus = "200 OK";
                }

                result.Add(new AdminJobSourceResponse
                {
                    SOURCE_ID = s.Id,
                    NAME = s.Name,
                    BASE_URL = s.BaseUrl,
                    IS_ACTIVE = s.IsActive,
                    CONNECTOR_TYPE_NAME = s.ConnectorTypeName,
                    TOTAL_JOBS_DISCOVERED = count,
                    NEW_JOBS_TODAY = newToday,
                    LAST_RUN_TIME = s.LastSuccessfulSync ?? s.UpdatedAt ?? s.CreatedAt,
                    CONNECTION_STATUS = connStatus,
                    AUTH_STATUS = authStatus,
                    LAST_SYNC_STATUS = s.LastSyncStatus ?? "Idle",
                    LAST_SYNC_ERROR = s.LastSyncError,
                    API_RESPONSE_STATUS = apiRespStatus,
                    NEXT_SYNC_TIME = s.NextSyncTime ?? DateTime.UtcNow.AddHours(6),
                    HAS_CREDENTIALS = hasCreds,
                    CLIENT_ID = s.ClientId
                });
            }

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var sqlSources = await conn.QueryAsync<AdminJobSourceResponse>("PROC_ADMIN_FETCH_JOB_SOURCES", commandType: CommandType.StoredProcedure);
                    foreach (var sq in sqlSources)
                    {
                        var existing = result.FirstOrDefault(r => r.SOURCE_ID == sq.SOURCE_ID || r.NAME.Equals(sq.NAME, StringComparison.OrdinalIgnoreCase));
                        if (existing == null)
                        {
                            result.Add(sq);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Dapper PROC_ADMIN_FETCH_JOB_SOURCES fallback note: {Msg}", ex.Message);
                }
            }

            return result.OrderBy(r => r.NAME).ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetJobSourcesAsync");
            throw;
        }
    }

    public async Task<AdminJobSourceResponse> CreateJobSourceAsync(CreateJobSourceRequest request)
    {
        try
        {
            var connectorType = !string.IsNullOrWhiteSpace(request.ConnectorTypeName)
                ? request.ConnectorTypeName.Trim()
                : "GenericRestApi";

            var source = new Domain.Entities.JobSource
            {
                Id = Guid.NewGuid(),
                Name = request.Name.Trim(),
                BaseUrl = request.BaseUrl.Trim(),
                ConnectorTypeName = connectorType,
                AuthType = request.AuthType ?? "Public",
                ApiKey = request.ApiKey,
                ClientId = request.ClientId,
                ClientSecret = request.ClientSecret,
                IsActive = request.IsActive,
                LastSyncStatus = "Idle",
                CreatedAt = DateTime.UtcNow
            };

            _dbContext.JobSources.Add(source);
            await _dbContext.SaveChangesAsync();

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    await conn.ExecuteAsync(@"
                        IF NOT EXISTS (SELECT 1 FROM JobSources WHERE Id = @Id)
                        BEGIN
                            INSERT INTO JobSources (Id, Name, BaseUrl, IsActive, ConnectorTypeName, CreatedAt)
                            VALUES (@Id, @Name, @BaseUrl, @IsActive, @ConnectorTypeName, @CreatedAt)
                        END", source);
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Failed to mirror JobSource to SQL Server: {Msg}", ex.Message);
                }
            }

            return new AdminJobSourceResponse
            {
                SOURCE_ID = source.Id,
                NAME = source.Name,
                BASE_URL = source.BaseUrl,
                IS_ACTIVE = source.IsActive,
                CONNECTOR_TYPE_NAME = source.ConnectorTypeName,
                TOTAL_JOBS_DISCOVERED = 0,
                CONNECTION_STATUS = "Connected",
                AUTH_STATUS = string.IsNullOrWhiteSpace(request.ApiKey) ? "Public Open API" : "Configured",
                LAST_RUN_TIME = source.CreatedAt
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error creating job source: {Name}", request.Name);
            throw;
        }
    }

    public async Task<bool> DeleteJobSourceAsync(Guid sourceId)
    {
        try
        {
            var source = await _dbContext.JobSources.FirstOrDefaultAsync(s => s.Id == sourceId);
            if (source != null)
            {
                var jobs = await _dbContext.Jobs.Where(j => j.SourceId == sourceId).ToListAsync();
                if (jobs.Any())
                {
                    _dbContext.Jobs.RemoveRange(jobs);
                }
                _dbContext.JobSources.Remove(source);
                await _dbContext.SaveChangesAsync();
            }

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    await conn.ExecuteAsync("DELETE FROM Jobs WHERE SourceId = @SourceId; DELETE FROM JobSources WHERE Id = @SourceId", new { SourceId = sourceId });
                }
                catch { }
            }

            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error deleting job source {Id}", sourceId);
            throw;
        }
    }

    public async Task<bool> UpdateJobSourceStatusAsync(Guid sourceId, bool isActive)
    {
        try
        {
            var source = await _dbContext.JobSources.FirstOrDefaultAsync(s => s.Id == sourceId);
            if (source != null)
            {
                source.IsActive = isActive;
                source.UpdatedAt = DateTime.UtcNow;
                await _dbContext.SaveChangesAsync();
            }

            if (!string.IsNullOrEmpty(_connectionString) && !_useSqlite)
            {
                try
                {
                    await using var conn = GetConnection();
                    var p = new DynamicParameters();
                    p.Add("@SOURCE_ID", sourceId);
                    p.Add("@IS_ACTIVE", isActive);

                    await conn.ExecuteAsync("PROC_ADMIN_UPDATE_JOB_SOURCE_STATUS", p, commandType: CommandType.StoredProcedure);
                }
                catch { }
            }
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in UpdateJobSourceStatusAsync for SourceID: {SourceId}", sourceId);
            throw;
        }
    }

    public async Task<List<AdminJobSourceLogResponse>> GetJobSourceLogsAsync(int page, int pageSize)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@PAGE", page);
            p.Add("@PAGE_SIZE", pageSize);

            var res = await conn.QueryAsync<AdminJobSourceLogResponse>("PROC_ADMIN_FETCH_JOB_SOURCE_LOGS", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetJobSourceLogsAsync");
            throw;
        }
    }

    public async Task<List<AdminReportResponse>> GetApplicationReportAsync(AdminReportRequest request)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@FROM_DATE", request.FROM_DATE);
            p.Add("@TO_DATE", request.TO_DATE);

            var res = await conn.QueryAsync<AdminReportResponse>("PROC_ADMIN_APPLICATION_REPORT", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetApplicationReportAsync");
            throw;
        }
    }

    public async Task<List<AdminReportGroupItem>> GetApplicationReportBySourceAsync(AdminReportRequest request)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@FROM_DATE", request.FROM_DATE);
            p.Add("@TO_DATE", request.TO_DATE);

            var res = await conn.QueryAsync<AdminReportGroupItem>("PROC_ADMIN_APPLICATION_REPORT_BY_SOURCE", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetApplicationReportBySourceAsync");
            throw;
        }
    }

    public async Task<List<AdminReportGroupItem>> GetApplicationReportByLocationAsync(AdminReportRequest request)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@FROM_DATE", request.FROM_DATE);
            p.Add("@TO_DATE", request.TO_DATE);

            var res = await conn.QueryAsync<AdminReportGroupItem>("PROC_ADMIN_APPLICATION_REPORT_BY_LOCATION", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetApplicationReportByLocationAsync");
            throw;
        }
    }

    public async Task<List<AdminReportGroupItem>> GetApplicationReportByStatusAsync(AdminReportRequest request)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@FROM_DATE", request.FROM_DATE);
            p.Add("@TO_DATE", request.TO_DATE);

            var res = await conn.QueryAsync<AdminReportGroupItem>("PROC_ADMIN_APPLICATION_REPORT_BY_STATUS", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetApplicationReportByStatusAsync");
            throw;
        }
    }

    public async Task<List<AdminActivityLogResponse>> GetActivityLogsAsync(string? userId, int page, int pageSize)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@USER_ID", userId);
            p.Add("@PAGE", page);
            p.Add("@PAGE_SIZE", pageSize);

            var res = await conn.QueryAsync<AdminActivityLogResponse>("PROC_ADMIN_FETCH_ACTIVITY_LOGS", p, commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetActivityLogsAsync");
            throw;
        }
    }

    public async Task<bool> InsertAuditLogAsync(string adminId, string action, string entityType, string? entityId, string? description, string? ipAddress)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@ADMIN_ID", adminId);
            p.Add("@ACTION", action);
            p.Add("@ENTITY_TYPE", entityType);
            p.Add("@ENTITY_ID", entityId);
            p.Add("@DESCRIPTION", description);
            p.Add("@IP_ADDRESS", ipAddress);

            await conn.ExecuteAsync("PROC_ADMIN_INSERT_AUDIT_LOG", p, commandType: CommandType.StoredProcedure);
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in InsertAuditLogAsync for AdminID: {AdminId}", adminId);
            return false;
        }
    }

    public async Task<List<AdminSystemSettingDto>> GetSettingsAsync()
    {
        try
        {
            await using var conn = GetConnection();
            var res = await conn.QueryAsync<AdminSystemSettingDto>("PROC_ADMIN_GET_SETTINGS", commandType: CommandType.StoredProcedure);
            return res.ToList();
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in GetSettingsAsync");
            throw;
        }
    }

    public async Task<bool> UpdateSettingAsync(string key, string value)
    {
        try
        {
            await using var conn = GetConnection();
            var p = new DynamicParameters();
            p.Add("@SETTING_KEY", key);
            p.Add("@SETTING_VALUE", value);

            await conn.ExecuteAsync("PROC_ADMIN_UPDATE_SETTINGS", p, commandType: CommandType.StoredProcedure);
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in UpdateSettingAsync for SettingKey: {Key}", key);
            throw;
        }
    }

    public async Task<bool> ClearSystemDataAsync()
    {
        try
        {
            await using var conn = GetConnection();
            await conn.ExecuteAsync("PROC_SYSTEM_CLEAR_DATA", commandType: CommandType.StoredProcedure);
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error in Admin ClearSystemDataAsync");
            return false;
        }
    }
}
