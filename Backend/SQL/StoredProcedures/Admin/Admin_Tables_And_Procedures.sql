-- ============================================================================
-- ADMIN PANEL SQL TABLES AND STORED PROCEDURES
-- Database: AutoJobAgentDb
-- Target: LAPTOP-9URI5TL0\SQLEXPRESS
-- ============================================================================

USE AutoJobAgentDb;
GO

-- 1. Create Admin Audit Logs table if not exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AdminAuditLogs')
BEGIN
    CREATE TABLE AdminAuditLogs (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        AdminId NVARCHAR(450) NOT NULL,
        Action NVARCHAR(100) NOT NULL,
        EntityType NVARCHAR(100) NOT NULL,
        EntityId NVARCHAR(100) NULL,
        Description NVARCHAR(MAX) NULL,
        IpAddress NVARCHAR(50) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

-- 2. Create Activity Logs table if not exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ActivityLogs')
BEGIN
    CREATE TABLE ActivityLogs (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        UserId NVARCHAR(450) NULL,
        Action NVARCHAR(100) NOT NULL,
        Description NVARCHAR(MAX) NULL,
        IpAddress NVARCHAR(50) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

-- 3. Create System Settings table if not exists
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SystemSettings')
BEGIN
    CREATE TABLE SystemSettings (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        SettingKey NVARCHAR(100) NOT NULL UNIQUE,
        SettingValue NVARCHAR(MAX) NOT NULL,
        Description NVARCHAR(500) NULL,
        UpdatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    INSERT INTO SystemSettings (SettingKey, SettingValue, Description)
    VALUES 
        ('MAX_RESUME_SIZE', '10485760', 'Maximum resume file size in bytes (10MB)'),
        ('ALLOWED_RESUME_TYPES', '.pdf,.docx,.doc', 'Comma-separated allowed resume file extensions'),
        ('DEFAULT_JOB_MATCH_SCORE', '70', 'Minimum job match percentage threshold'),
        ('APPLICATION_DAILY_LIMIT', '50', 'Maximum applications allowed per user per day'),
        ('JOB_SEARCH_INTERVAL', '3600', 'Background job search interval in seconds'),
        ('ENABLE_JOB_SEARCH', 'true', 'Global switch to enable/disable background job searching'),
        ('ENABLE_AUTO_APPLICATION', 'true', 'Global switch to enable/disable automated application submissions'),
        ('MAINTENANCE_MODE', 'false', 'Global system maintenance mode flag');
END
GO

-- ============================================================================
-- STORED PROCEDURES
-- ============================================================================

-- 1. PROC_ADMIN_GET_DASHBOARD
CREATE OR ALTER PROCEDURE PROC_ADMIN_GET_DASHBOARD
AS
BEGIN
    SET NOCOUNT ON;

    -- Set 1: User Counts
    SELECT 
        COUNT(*) AS TOTAL_USERS,
        SUM(CASE WHEN u.LockoutEnabled = 0 OR u.LockoutEnd IS NULL OR u.LockoutEnd <= GETUTCDATE() THEN 1 ELSE 0 END) AS ACTIVE_USERS,
        SUM(CASE WHEN u.LockoutEnabled = 1 AND u.LockoutEnd > GETUTCDATE() THEN 1 ELSE 0 END) AS INACTIVE_USERS
    FROM AspNetUsers u;

    -- Set 2: Job Counts
    SELECT 
        COUNT(*) AS TOTAL_JOBS,
        SUM(CASE WHEN PostedDate >= DATEADD(day, -30, GETUTCDATE()) THEN 1 ELSE 0 END) AS ACTIVE_JOBS,
        SUM(CASE WHEN PostedDate < DATEADD(day, -30, GETUTCDATE()) THEN 1 ELSE 0 END) AS EXPIRED_JOBS
    FROM Jobs;

    -- Set 3: Application Counts
    SELECT 
        COUNT(*) AS TOTAL_APPLICATIONS,
        SUM(CASE WHEN Status = 2 THEN 1 ELSE 0 END) AS SUBMITTED_APPLICATIONS, -- Submitted = 2
        SUM(CASE WHEN Status IN (0, 1) THEN 1 ELSE 0 END) AS PENDING_APPLICATIONS, -- Discovered/Matched
        SUM(CASE WHEN Status = 5 THEN 1 ELSE 0 END) AS REJECTED_APPLICATIONS, -- Rejected = 5
        SUM(CASE WHEN Status = 4 THEN 1 ELSE 0 END) AS INTERVIEW_APPLICATIONS, -- InterviewScheduled = 4
        SUM(CASE WHEN Status = 6 THEN 1 ELSE 0 END) AS OFFER_APPLICATIONS -- OfferReceived = 6
    FROM Applications;

    -- Set 4: Job Sources Count
    SELECT COUNT(*) AS TOTAL_JOB_SOURCES FROM JobSources;

    -- Set 5: Period Metrics (Today, Week, Month)
    SELECT 
        (SELECT COUNT(*) FROM Applications WHERE CreatedAt >= CAST(GETUTCDATE() AS DATE)) AS APPLICATIONS_TODAY,
        (SELECT COUNT(*) FROM Applications WHERE CreatedAt >= DATEADD(day, -7, GETUTCDATE())) AS APPLICATIONS_THIS_WEEK,
        (SELECT COUNT(*) FROM Applications WHERE CreatedAt >= DATEADD(month, -1, GETUTCDATE())) AS APPLICATIONS_THIS_MONTH,
        (SELECT COUNT(*) FROM SearchRuns WHERE StartTime >= CAST(GETUTCDATE() AS DATE)) AS JOB_SEARCHES_TODAY,
        (SELECT COUNT(*) FROM SearchRuns WHERE StartTime >= DATEADD(day, -7, GETUTCDATE())) AS JOB_SEARCHES_THIS_WEEK;
END;
GO

-- 2. PROC_ADMIN_FETCH_USERS
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_USERS
    @SEARCH NVARCHAR(100) = NULL,
    @STATUS NVARCHAR(20) = NULL, -- Active / Inactive
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        u.Id AS USER_ID,
        u.Email AS EMAIL,
        ISNULL(up.FullName, u.UserName) AS FULL_NAME,
        COALESCE(up.Phone, u.PhoneNumber, 'Not Specified') AS PHONE,
        ISNULL(up.CurrentLocation, 'Not Specified') AS LOCATION,
        ISNULL(up.TotalExperienceYears, 0) AS EXPERIENCE_YEARS,
        CASE WHEN u.LockoutEnabled = 1 AND u.LockoutEnd > GETUTCDATE() THEN 'Inactive' ELSE 'Active' END AS STATUS,
        COALESCE(up.CreatedAt, u.LockoutEnd, GETUTCDATE()) AS CREATED_AT,
        (SELECT COUNT(*) FROM Applications a WHERE a.UserProfileId = up.Id) AS TOTAL_APPLICATIONS
    FROM AspNetUsers u
    LEFT JOIN UserProfiles up ON u.Id = up.UserId OR u.Email = up.Email
    WHERE u.Email NOT IN ('admin@example.com', 'candidate@example.com', 'sneha.nair@example.com', 'ananya.d@example.com', 'vikram.patel@example.com', 'rahul.verma@example.com', 'priya.sharma@example.com')
      AND u.Email NOT LIKE '%@autojobagent.local'
      AND (@SEARCH IS NULL OR u.Email LIKE '%' + @SEARCH + '%' OR up.FullName LIKE '%' + @SEARCH + '%')
      AND (@STATUS IS NULL OR 
           (@STATUS = 'Active' AND (u.LockoutEnabled = 0 OR u.LockoutEnd IS NULL OR u.LockoutEnd <= GETUTCDATE())) OR
           (@STATUS = 'Inactive' AND u.LockoutEnabled = 1 AND u.LockoutEnd > GETUTCDATE()))
    ORDER BY COALESCE(up.UpdatedAt, up.CreatedAt, GETUTCDATE()) DESC
    OFFSET (@PAGE - 1) * @PAGE_SIZE ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- 3. PROC_ADMIN_FETCH_USER_BY_ID
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_USER_BY_ID
    @USER_ID NVARCHAR(450)
AS
BEGIN
    SET NOCOUNT ON;

    -- User profile details
    SELECT TOP 1
        u.Id AS USER_ID,
        u.Email AS EMAIL,
        ISNULL(up.FullName, u.UserName) AS FULL_NAME,
        u.PhoneNumber AS PHONE,
        up.CurrentLocation AS LOCATION,
        up.TotalExperienceYears AS EXPERIENCE_YEARS,
        up.NoticePeriodDays AS NOTICE_PERIOD_DAYS,
        up.ExpectedSalary AS EXPECTED_SALARY,
        up.WorkAuthorization AS WORK_AUTHORIZATION,
        CASE WHEN u.LockoutEnabled = 1 AND u.LockoutEnd > GETUTCDATE() THEN 'Inactive' ELSE 'Active' END AS STATUS,
        up.CreatedAt AS CREATED_AT,
        r.OriginalFileName AS ACTIVE_RESUME_NAME,
        r.FileSize AS RESUME_FILE_SIZE,
        r.CreatedAt AS RESUME_UPLOADED_AT
    FROM AspNetUsers u
    LEFT JOIN UserProfiles up ON u.Id = up.UserId
    LEFT JOIN Resumes r ON up.Id = r.UserProfileId AND r.IsActive = 1
    WHERE u.Id = @USER_ID;
END;
GO

-- 4. PROC_ADMIN_UPDATE_USER_STATUS
CREATE OR ALTER PROCEDURE PROC_ADMIN_UPDATE_USER_STATUS
    @USER_ID NVARCHAR(450),
    @IS_ACTIVE BIT
AS
BEGIN
    SET NOCOUNT ON;

    IF @IS_ACTIVE = 1
    BEGIN
        UPDATE AspNetUsers
        SET LockoutEnabled = 0, LockoutEnd = NULL
        WHERE Id = @USER_ID;
    END
    ELSE
    BEGIN
        UPDATE AspNetUsers
        SET LockoutEnabled = 1, LockoutEnd = DATEADD(year, 100, GETUTCDATE())
        WHERE Id = @USER_ID;
    END

    SELECT @USER_ID AS USER_ID, CASE WHEN @IS_ACTIVE = 1 THEN 'Active' ELSE 'Inactive' END AS STATUS;
END;
GO

-- 5. PROC_ADMIN_DELETE_USER
CREATE OR ALTER PROCEDURE PROC_ADMIN_DELETE_USER
    @USER_ID NVARCHAR(450)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ProfileId UNIQUEIDENTIFIER;
    SELECT @ProfileId = Id FROM UserProfiles WHERE UserId = @USER_ID;

    IF @ProfileId IS NOT NULL
    BEGIN
        DELETE FROM Applications WHERE UserProfileId = @ProfileId;
        DELETE FROM SearchRuns WHERE UserProfileId = @ProfileId;
        DELETE FROM Resumes WHERE UserProfileId = @ProfileId;
        DELETE FROM UserProfiles WHERE Id = @ProfileId;
    END

    DELETE FROM AspNetUserRoles WHERE UserId = @USER_ID;
    DELETE FROM AspNetUsers WHERE Id = @USER_ID;

    SELECT 1 AS SUCCESS;
END;
GO

-- 6. PROC_ADMIN_FETCH_JOBS
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_JOBS
    @SEARCH NVARCHAR(100) = NULL,
    @SOURCE NVARCHAR(50) = NULL,
    @LOCATION NVARCHAR(100) = NULL,
    @STATUS NVARCHAR(20) = NULL, -- Active / Expired
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        j.Id AS JOB_ID,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.JobTitle AS JOB_TITLE,
        c.Name AS COMPANY_NAME,
        j.Location AS LOCATION,
        js.Name AS SOURCE_NAME,
        j.JobType AS JOB_TYPE,
        j.WorkMode AS WORK_MODE,
        j.SalaryMin AS SALARY_MIN,
        j.SalaryMax AS SALARY_MAX,
        j.PostedDate AS POSTED_DATE,
        CASE WHEN j.PostedDate >= DATEADD(day, -30, GETUTCDATE()) THEN 'Active' ELSE 'Expired' END AS STATUS,
        (SELECT COUNT(*) FROM Applications a WHERE a.JobId = j.Id) AS APPLICATION_COUNT
    FROM Jobs j
    JOIN Companies c ON j.CompanyId = c.Id
    JOIN JobSources js ON j.SourceId = js.Id
    WHERE (@SEARCH IS NULL OR j.JobTitle LIKE '%' + @SEARCH + '%' OR c.Name LIKE '%' + @SEARCH + '%')
      AND (@SOURCE IS NULL OR js.Name = @SOURCE)
      AND (@LOCATION IS NULL OR j.Location LIKE '%' + @LOCATION + '%')
      AND (@STATUS IS NULL OR 
           (@STATUS = 'Active' AND j.PostedDate >= DATEADD(day, -30, GETUTCDATE())) OR
           (@STATUS = 'Expired' AND j.PostedDate < DATEADD(day, -30, GETUTCDATE())))
    ORDER BY j.PostedDate DESC
    OFFSET (@PAGE - 1) * @PAGE_SIZE ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- 7. PROC_ADMIN_FETCH_JOB_BY_ID
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_JOB_BY_ID
    @JOB_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        j.Id AS JOB_ID,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.JobTitle AS JOB_TITLE,
        j.Description AS DESCRIPTION,
        c.Name AS COMPANY_NAME,
        c.Domain AS COMPANY_DOMAIN,
        j.Location AS LOCATION,
        js.Name AS SOURCE_NAME,
        j.JobType AS JOB_TYPE,
        j.WorkMode AS WORK_MODE,
        j.SalaryMin AS SALARY_MIN,
        j.SalaryMax AS SALARY_MAX,
        j.MinimumExperience AS MIN_EXPERIENCE,
        j.MaximumExperience AS MAX_EXPERIENCE,
        j.PostedDate AS POSTED_DATE,
        j.JobUrl AS JOB_URL,
        j.ApplicationUrl AS APPLICATION_URL,
        j.RequiredSkillsText AS REQUIRED_SKILLS,
        CASE WHEN j.PostedDate >= DATEADD(day, -30, GETUTCDATE()) THEN 'Active' ELSE 'Expired' END AS STATUS,
        (SELECT COUNT(*) FROM Applications a WHERE a.JobId = j.Id) AS APPLICATION_COUNT
    FROM Jobs j
    JOIN Companies c ON j.CompanyId = c.Id
    JOIN JobSources js ON j.SourceId = js.Id
    WHERE j.Id = @JOB_ID;
END;
GO

-- 8. PROC_ADMIN_UPDATE_JOB_STATUS
CREATE OR ALTER PROCEDURE PROC_ADMIN_UPDATE_JOB_STATUS
    @JOB_ID UNIQUEIDENTIFIER,
    @POSTED_DATE DATETIME2
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE Jobs
    SET PostedDate = @POSTED_DATE, UpdatedAt = GETUTCDATE()
    WHERE Id = @JOB_ID;

    SELECT @JOB_ID AS JOB_ID, @POSTED_DATE AS POSTED_DATE;
END;
GO

-- 9. PROC_ADMIN_FETCH_APPLICATIONS
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_APPLICATIONS
    @SEARCH NVARCHAR(100) = NULL,
    @USER_ID NVARCHAR(450) = NULL,
    @JOB_ID UNIQUEIDENTIFIER = NULL,
    @COMPANY_NAME NVARCHAR(100) = NULL,
    @STATUS INT = NULL,
    @SOURCE NVARCHAR(50) = NULL,
    @FROM_DATE DATETIME2 = NULL,
    @TO_DATE DATETIME2 = NULL,
    @LOCATION NVARCHAR(100) = NULL,
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        a.Id AS APPLICATION_ID,
        u.Id AS USER_ID,
        ISNULL(up.FullName, u.UserName) AS USER_NAME,
        u.Email AS USER_EMAIL,
        j.Id AS JOB_ID,
        j.JobTitle AS JOB_TITLE,
        c.Name AS COMPANY_NAME,
        j.Location AS LOCATION,
        js.Name AS SOURCE,
        a.Status AS STATUS,
        a.MatchScorePercent AS MATCH_SCORE,
        a.CreatedAt AS APPLIED_DATE,
        ISNULL(a.UpdatedAt, a.CreatedAt) AS LAST_UPDATED
    FROM Applications a
    JOIN UserProfiles up ON a.UserProfileId = up.Id
    JOIN AspNetUsers u ON up.UserId = u.Id
    JOIN Jobs j ON a.JobId = j.Id
    JOIN Companies c ON j.CompanyId = c.Id
    JOIN JobSources js ON j.SourceId = js.Id
    WHERE (@SEARCH IS NULL OR j.JobTitle LIKE '%' + @SEARCH + '%' OR c.Name LIKE '%' + @SEARCH + '%' OR u.Email LIKE '%' + @SEARCH + '%')
      AND (@USER_ID IS NULL OR u.Id = @USER_ID)
      AND (@JOB_ID IS NULL OR j.Id = @JOB_ID)
      AND (@COMPANY_NAME IS NULL OR c.Name LIKE '%' + @COMPANY_NAME + '%')
      AND (@STATUS IS NULL OR a.Status = @STATUS)
      AND (@SOURCE IS NULL OR js.Name = @SOURCE)
      AND (@LOCATION IS NULL OR j.Location LIKE '%' + @LOCATION + '%')
      AND (@FROM_DATE IS NULL OR a.CreatedAt >= @FROM_DATE)
      AND (@TO_DATE IS NULL OR a.CreatedAt <= @TO_DATE)
    ORDER BY a.CreatedAt DESC
    OFFSET (@PAGE - 1) * @PAGE_SIZE ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- 10. PROC_ADMIN_FETCH_JOB_SOURCES
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_JOB_SOURCES
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        js.Id AS SOURCE_ID,
        js.Name AS NAME,
        js.BaseUrl AS BASE_URL,
        js.IsActive AS IS_ACTIVE,
        js.ConnectorTypeName AS CONNECTOR_TYPE_NAME,
        (SELECT COUNT(*) FROM Jobs j WHERE j.SourceId = js.Id) AS TOTAL_JOBS_DISCOVERED,
        (SELECT TOP 1 StartTime FROM SearchRuns sr ORDER BY sr.StartTime DESC) AS LAST_RUN_TIME
    FROM JobSources js
    ORDER BY js.Name;
END;
GO

-- 11. PROC_ADMIN_UPDATE_JOB_SOURCE_STATUS
CREATE OR ALTER PROCEDURE PROC_ADMIN_UPDATE_JOB_SOURCE_STATUS
    @SOURCE_ID UNIQUEIDENTIFIER,
    @IS_ACTIVE BIT
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE JobSources
    SET IsActive = @IS_ACTIVE, UpdatedAt = GETUTCDATE()
    WHERE Id = @SOURCE_ID;

    SELECT @SOURCE_ID AS SOURCE_ID, @IS_ACTIVE AS IS_ACTIVE;
END;
GO

-- 12. PROC_ADMIN_FETCH_JOB_SOURCE_LOGS
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_JOB_SOURCE_LOGS
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        sr.Id AS LOG_ID,
        'Global Engine' AS SOURCE,
        sr.StartTime AS LAST_RUN,
        sr.JobsDiscovered AS TOTAL_JOBS_FETCHED,
        sr.JobsMatched AS NEW_JOBS,
        sr.JobsFiltered AS DUPLICATE_JOBS,
        CASE WHEN sr.ErrorSummary IS NOT NULL THEN 1 ELSE 0 END AS FAILED_JOBS,
        CAST(sr.Status AS NVARCHAR(50)) AS STATUS,
        sr.ErrorSummary AS ERROR_MESSAGE
    FROM SearchRuns sr
    ORDER BY sr.StartTime DESC
    OFFSET (@PAGE - 1) * @PAGE_SIZE ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- 13. PROC_ADMIN_APPLICATION_REPORT
CREATE OR ALTER PROCEDURE PROC_ADMIN_APPLICATION_REPORT
    @FROM_DATE DATETIME2 = NULL,
    @TO_DATE DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        CAST(a.CreatedAt AS DATE) AS REPORT_DATE,
        COUNT(*) AS TOTAL_APPLICATIONS,
        SUM(CASE WHEN a.Status = 2 THEN 1 ELSE 0 END) AS SUBMITTED_COUNT,
        SUM(CASE WHEN a.Status = 5 THEN 1 ELSE 0 END) AS REJECTED_COUNT,
        SUM(CASE WHEN a.Status = 4 THEN 1 ELSE 0 END) AS INTERVIEW_COUNT,
        SUM(CASE WHEN a.Status = 6 THEN 1 ELSE 0 END) AS OFFER_COUNT
    FROM Applications a
    WHERE (@FROM_DATE IS NULL OR a.CreatedAt >= @FROM_DATE)
      AND (@TO_DATE IS NULL OR a.CreatedAt <= @TO_DATE)
    GROUP BY CAST(a.CreatedAt AS DATE)
    ORDER BY REPORT_DATE DESC;
END;
GO

-- 14. PROC_ADMIN_APPLICATION_REPORT_BY_SOURCE
CREATE OR ALTER PROCEDURE PROC_ADMIN_APPLICATION_REPORT_BY_SOURCE
    @FROM_DATE DATETIME2 = NULL,
    @TO_DATE DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        js.Name AS GROUP_NAME,
        COUNT(*) AS TOTAL_COUNT
    FROM Applications a
    JOIN Jobs j ON a.JobId = j.Id
    JOIN JobSources js ON j.SourceId = js.Id
    WHERE (@FROM_DATE IS NULL OR a.CreatedAt >= @FROM_DATE)
      AND (@TO_DATE IS NULL OR a.CreatedAt <= @TO_DATE)
    GROUP BY js.Name
    ORDER BY TOTAL_COUNT DESC;
END;
GO

-- 15. PROC_ADMIN_APPLICATION_REPORT_BY_LOCATION
CREATE OR ALTER PROCEDURE PROC_ADMIN_APPLICATION_REPORT_BY_LOCATION
    @FROM_DATE DATETIME2 = NULL,
    @TO_DATE DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        j.Location AS GROUP_NAME,
        COUNT(*) AS TOTAL_COUNT
    FROM Applications a
    JOIN Jobs j ON a.JobId = j.Id
    WHERE (@FROM_DATE IS NULL OR a.CreatedAt >= @FROM_DATE)
      AND (@TO_DATE IS NULL OR a.CreatedAt <= @TO_DATE)
    GROUP BY j.Location
    ORDER BY TOTAL_COUNT DESC;
END;
GO

-- 16. PROC_ADMIN_APPLICATION_REPORT_BY_STATUS
CREATE OR ALTER PROCEDURE PROC_ADMIN_APPLICATION_REPORT_BY_STATUS
    @FROM_DATE DATETIME2 = NULL,
    @TO_DATE DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        CAST(a.Status AS NVARCHAR(50)) AS GROUP_NAME,
        COUNT(*) AS TOTAL_COUNT
    FROM Applications a
    WHERE (@FROM_DATE IS NULL OR a.CreatedAt >= @FROM_DATE)
      AND (@TO_DATE IS NULL OR a.CreatedAt <= @TO_DATE)
    GROUP BY a.Status
    ORDER BY TOTAL_COUNT DESC;
END;
GO

-- 17. PROC_ADMIN_FETCH_ACTIVITY_LOGS
CREATE OR ALTER PROCEDURE PROC_ADMIN_FETCH_ACTIVITY_LOGS
    @USER_ID NVARCHAR(450) = NULL,
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        al.Id AS LOG_ID,
        al.UserId AS USER_ID,
        al.Action AS ACTION,
        al.Description AS DESCRIPTION,
        al.IpAddress AS IP_ADDRESS,
        al.CreatedAt AS CREATED_DATE
    FROM ActivityLogs al
    WHERE (@USER_ID IS NULL OR al.UserId = @USER_ID)
    ORDER BY al.CreatedAt DESC
    OFFSET (@PAGE - 1) * @PAGE_SIZE ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- 18. PROC_ADMIN_INSERT_AUDIT_LOG
CREATE OR ALTER PROCEDURE PROC_ADMIN_INSERT_AUDIT_LOG
    @ADMIN_ID NVARCHAR(450),
    @ACTION NVARCHAR(100),
    @ENTITY_TYPE NVARCHAR(100),
    @ENTITY_ID NVARCHAR(100) = NULL,
    @DESCRIPTION NVARCHAR(MAX) = NULL,
    @IP_ADDRESS NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO AdminAuditLogs (AdminId, Action, EntityType, EntityId, Description, IpAddress, CreatedAt)
    VALUES (@ADMIN_ID, @ACTION, @ENTITY_TYPE, @ENTITY_ID, @DESCRIPTION, @IP_ADDRESS, GETUTCDATE());

    SELECT SCOPE_IDENTITY() AS AUDIT_ID;
END;
GO

-- 19. PROC_ADMIN_GET_SETTINGS
CREATE OR ALTER PROCEDURE PROC_ADMIN_GET_SETTINGS
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        SettingKey AS SETTING_KEY,
        SettingValue AS SETTING_VALUE,
        Description AS DESCRIPTION,
        UpdatedAt AS UPDATED_AT
    FROM SystemSettings
    ORDER BY SettingKey;
END;
GO

-- 20. PROC_ADMIN_UPDATE_SETTINGS
CREATE OR ALTER PROCEDURE PROC_ADMIN_UPDATE_SETTINGS
    @SETTING_KEY NVARCHAR(100),
    @SETTING_VALUE NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE SystemSettings
    SET SettingValue = @SETTING_VALUE, UpdatedAt = GETUTCDATE()
    WHERE SettingKey = @SETTING_KEY;

    SELECT @SETTING_KEY AS SETTING_KEY, @SETTING_VALUE AS SETTING_VALUE;
END;
GO
