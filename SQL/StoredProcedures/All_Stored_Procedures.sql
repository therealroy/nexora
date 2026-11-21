-- ============================================================================
-- SQL Server Stored Procedures for AutoJobAgent System
-- Target Database: AutoJobAgentDb
-- Server: LAPTOP-9URI5TL0\SQLEXPRESS
-- ============================================================================

USE [AutoJobAgentDb];
GO

-- ----------------------------------------------------------------------------
-- 1. PROC_USER_LOGIN
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_USER_LOGIN]
    @EMAIL NVARCHAR(256),
    @PASSWORD NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        u.Id AS USER_ID,
        u.Email AS EMAIL,
        'User' AS ROLE,
        p.Id AS USER_PROFILE_ID,
        p.FullName AS FULL_NAME
    FROM [dbo].[AspNetUsers] u
    LEFT JOIN [dbo].[UserProfiles] p ON p.UserId = u.Id
    WHERE LOWER(u.Email) = LOWER(@EMAIL);
END;
GO

-- ----------------------------------------------------------------------------
-- 2. PROC_USER_REGISTER
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_USER_REGISTER]
    @USER_ID NVARCHAR(450),
    @FULL_NAME NVARCHAR(256),
    @EMAIL NVARCHAR(256),
    @PHONE NVARCHAR(50) = NULL,
    @CURRENT_LOCATION NVARCHAR(100) = NULL,
    @TOTAL_EXPERIENCE_YEARS INT = 0,
    @NOTICE_PERIOD_DAYS INT = 0,
    @EXPECTED_SALARY DECIMAL(18,2) = 0.0,
    @WORK_AUTHORIZATION NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ProfileId UNIQUEIDENTIFIER = NEWID();
    DECLARE @Now DATETIME = GETUTCDATE();

    INSERT INTO [dbo].[UserProfiles]
    (
        Id, UserId, FullName, Email, Phone, CurrentLocation,
        TotalExperienceYears, NoticePeriodDays, ExpectedSalary, WorkAuthorization, CreatedAt
    )
    VALUES
    (
        @ProfileId, @USER_ID, @FULL_NAME, @EMAIL, @PHONE, @CURRENT_LOCATION,
        @TOTAL_EXPERIENCE_YEARS, @NOTICE_PERIOD_DAYS, @EXPECTED_SALARY, @WORK_AUTHORIZATION, @Now
    );

    SELECT
        CAST(@ProfileId AS NVARCHAR(450)) AS USER_PROFILE_ID,
        CAST(@USER_ID AS NVARCHAR(450)) AS USER_ID,
        @FULL_NAME AS FULL_NAME,
        @EMAIL AS EMAIL,
        @PHONE AS PHONE,
        @CURRENT_LOCATION AS CURRENT_LOCATION,
        @TOTAL_EXPERIENCE_YEARS AS TOTAL_EXPERIENCE_YEARS,
        @NOTICE_PERIOD_DAYS AS NOTICE_PERIOD_DAYS,
        @EXPECTED_SALARY AS EXPECTED_SALARY,
        @WORK_AUTHORIZATION AS WORK_AUTHORIZATION;
END;
GO

-- ----------------------------------------------------------------------------
-- 3. PROC_GET_USER_PROFILE
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_USER_PROFILE]
    @USER_ID NVARCHAR(450)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        p.Id AS USER_PROFILE_ID,
        p.UserId AS USER_ID,
        p.FullName AS FULL_NAME,
        p.Email AS EMAIL,
        p.Phone AS PHONE,
        p.CurrentLocation AS CURRENT_LOCATION,
        p.TotalExperienceYears AS TOTAL_EXPERIENCE_YEARS,
        p.NoticePeriodDays AS NOTICE_PERIOD_DAYS,
        p.ExpectedSalary AS EXPECTED_SALARY,
        p.WorkAuthorization AS WORK_AUTHORIZATION,
        p.CreatedAt AS CREATED_AT
    FROM [dbo].[UserProfiles] p
    WHERE p.UserId = @USER_ID OR p.Id = TRY_CAST(@USER_ID AS UNIQUEIDENTIFIER);
END;
GO

-- ----------------------------------------------------------------------------
-- 4. PROC_UPDATE_USER_PROFILE
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_UPDATE_USER_PROFILE]
    @USER_ID NVARCHAR(450),
    @FULL_NAME NVARCHAR(256),
    @PHONE NVARCHAR(50) = NULL,
    @CURRENT_LOCATION NVARCHAR(100) = NULL,
    @TOTAL_EXPERIENCE_YEARS INT = 0,
    @NOTICE_PERIOD_DAYS INT = 0,
    @EXPECTED_SALARY DECIMAL(18,2) = 0.0,
    @WORK_AUTHORIZATION NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE [dbo].[UserProfiles]
    SET
        FullName = COALESCE(@FULL_NAME, FullName),
        Phone = COALESCE(@PHONE, Phone),
        CurrentLocation = COALESCE(@CURRENT_LOCATION, CurrentLocation),
        TotalExperienceYears = COALESCE(@TOTAL_EXPERIENCE_YEARS, TotalExperienceYears),
        NoticePeriodDays = COALESCE(@NOTICE_PERIOD_DAYS, NoticePeriodDays),
        ExpectedSalary = COALESCE(@EXPECTED_SALARY, ExpectedSalary),
        WorkAuthorization = COALESCE(@WORK_AUTHORIZATION, WorkAuthorization),
        UpdatedAt = GETUTCDATE()
    WHERE UserId = @USER_ID OR Id = TRY_CAST(@USER_ID AS UNIQUEIDENTIFIER);

    EXEC [dbo].[PROC_GET_USER_PROFILE] @USER_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 5. PROC_INSERT_RESUME
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_INSERT_RESUME]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @ORIGINAL_FILE_NAME NVARCHAR(256),
    @STORED_FILE_NAME NVARCHAR(256),
    @CONTENT_TYPE NVARCHAR(100),
    @FILE_SIZE BIGINT,
    @RAW_TEXT NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ResumeId UNIQUEIDENTIFIER = NEWID();
    DECLARE @Now DATETIME = GETUTCDATE();

    -- Deactivate previous active resumes
    UPDATE [dbo].[Resumes]
    SET IsActive = 0, UpdatedAt = @Now
    WHERE UserProfileId = @USER_PROFILE_ID;

    INSERT INTO [dbo].[Resumes]
    (
        Id, UserProfileId, OriginalFileName, StoredFileName, ContentType,
        FileSize, CurrentVersionNumber, IsActive, RawText, CreatedAt
    )
    VALUES
    (
        @ResumeId, @USER_PROFILE_ID, @ORIGINAL_FILE_NAME, @STORED_FILE_NAME, @CONTENT_TYPE,
        @FILE_SIZE, 1, 1, @RAW_TEXT, @Now
    );

    SELECT
        r.Id AS RESUME_ID,
        r.OriginalFileName AS ORIGINAL_FILE_NAME,
        r.StoredFileName AS STORED_FILE_NAME,
        r.ContentType AS CONTENT_TYPE,
        r.FileSize AS FILE_SIZE,
        r.CurrentVersionNumber AS VERSION_NUMBER,
        r.IsActive AS IS_ACTIVE,
        r.CreatedAt AS UPLOADED_AT
    FROM [dbo].[Resumes] r
    WHERE r.Id = @ResumeId;
END;
GO

-- ----------------------------------------------------------------------------
-- 6. PROC_GET_USER_RESUME
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_USER_RESUME]
    @USER_PROFILE_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        r.Id AS RESUME_ID,
        r.OriginalFileName AS ORIGINAL_FILE_NAME,
        r.StoredFileName AS STORED_FILE_NAME,
        r.ContentType AS CONTENT_TYPE,
        r.FileSize AS FILE_SIZE,
        r.CurrentVersionNumber AS VERSION_NUMBER,
        r.IsActive AS IS_ACTIVE,
        r.CreatedAt AS UPLOADED_AT
    FROM [dbo].[Resumes] r
    WHERE r.UserProfileId = @USER_PROFILE_ID AND r.IsActive = 1
    ORDER BY r.CreatedAt DESC;
END;
GO

-- ----------------------------------------------------------------------------
-- 7. PROC_SEARCH_JOBS
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_SEARCH_JOBS]
    @KEYWORDS NVARCHAR(256) = NULL,
    @SKILLS NVARCHAR(256) = NULL,
    @LOCATION NVARCHAR(256) = NULL,
    @WORK_MODE INT = NULL,
    @JOB_TYPE INT = NULL,
    @EXPERIENCE_MIN INT = NULL,
    @EXPERIENCE_MAX INT = NULL,
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    IF @PAGE < 1 SET @PAGE = 1;
    IF @PAGE_SIZE < 1 SET @PAGE_SIZE = 20;

    DECLARE @Offset INT = (@PAGE - 1) * @PAGE_SIZE;

    SELECT
        j.Id AS JOB_ID,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.SourceId AS SOURCE_ID,
        ISNULL(s.Name, 'Unknown') AS SOURCE_NAME,
        j.CompanyId AS COMPANY_ID,
        ISNULL(c.Name, 'Unknown') AS COMPANY_NAME,
        j.JobTitle AS JOB_TITLE,
        j.Description AS DESCRIPTION,
        j.Location AS LOCATION,
        j.WorkMode AS WORK_MODE,
        j.JobType AS JOB_TYPE,
        j.SalaryMin AS SALARY_MIN,
        j.SalaryMax AS SALARY_MAX,
        j.MinimumExperience AS EXPERIENCE_MIN,
        j.MaximumExperience AS EXPERIENCE_MAX,
        j.PostedDate AS POSTED_DATE,
        j.JobUrl AS JOB_URL,
        j.ApplicationUrl AS APPLICATION_URL,
        j.RequiredSkillsText AS REQUIRED_SKILLS_TEXT,
        j.PreferredSkillsText AS PREFERRED_SKILLS_TEXT
    FROM [dbo].[Jobs] j
    LEFT JOIN [dbo].[JobSources] s ON s.Id = j.SourceId
    LEFT JOIN [dbo].[Companies] c ON c.Id = j.CompanyId
    WHERE
        (@KEYWORDS IS NULL OR LOWER(j.JobTitle) LIKE '%' + LOWER(@KEYWORDS) + '%' OR LOWER(j.Description) LIKE '%' + LOWER(@KEYWORDS) + '%')
        AND (@LOCATION IS NULL OR LOWER(j.Location) LIKE '%' + LOWER(@LOCATION) + '%')
        AND (@WORK_MODE IS NULL OR j.WorkMode = @WORK_MODE)
        AND (@JOB_TYPE IS NULL OR j.JobType = @JOB_TYPE)
        AND (@EXPERIENCE_MIN IS NULL OR j.MinimumExperience >= @EXPERIENCE_MIN)
        AND (@EXPERIENCE_MAX IS NULL OR j.MaximumExperience <= @EXPERIENCE_MAX)
    ORDER BY j.PostedDate DESC
    OFFSET @Offset ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- ----------------------------------------------------------------------------
-- 8. PROC_GET_JOB_BY_ID
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_JOB_BY_ID]
    @JOB_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        j.Id AS JOB_ID,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.SourceId AS SOURCE_ID,
        ISNULL(s.Name, 'Unknown') AS SOURCE_NAME,
        j.CompanyId AS COMPANY_ID,
        ISNULL(c.Name, 'Unknown') AS COMPANY_NAME,
        j.JobTitle AS JOB_TITLE,
        j.Description AS DESCRIPTION,
        j.Location AS LOCATION,
        j.WorkMode AS WORK_MODE,
        j.JobType AS JOB_TYPE,
        j.SalaryMin AS SALARY_MIN,
        j.SalaryMax AS SALARY_MAX,
        j.MinimumExperience AS EXPERIENCE_MIN,
        j.MaximumExperience AS EXPERIENCE_MAX,
        j.PostedDate AS POSTED_DATE,
        j.JobUrl AS JOB_URL,
        j.ApplicationUrl AS APPLICATION_URL,
        j.RequiredSkillsText AS REQUIRED_SKILLS_TEXT,
        j.PreferredSkillsText AS PREFERRED_SKILLS_TEXT
    FROM [dbo].[Jobs] j
    LEFT JOIN [dbo].[JobSources] s ON s.Id = j.SourceId
    LEFT JOIN [dbo].[Companies] c ON c.Id = j.CompanyId
    WHERE j.Id = @JOB_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 9. PROC_CHECK_ALREADY_APPLIED
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_CHECK_ALREADY_APPLIED]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @JOB_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1 FROM [dbo].[Applications]
        WHERE UserProfileId = @USER_PROFILE_ID AND JobId = @JOB_ID
    )
        SELECT 1 AS HAS_APPLIED;
    ELSE
        SELECT 0 AS HAS_APPLIED;
END;
GO

-- ----------------------------------------------------------------------------
-- 10. PROC_INSERT_APPLICATION
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_INSERT_APPLICATION]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @JOB_ID UNIQUEIDENTIFIER,
    @STATUS INT = 2, -- Saved
    @SUBMISSION_MODE INT = 1, -- Assisted
    @MATCH_SCORE FLOAT = 75.0,
    @NOTES NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @AppId UNIQUEIDENTIFIER = NEWID();
    DECLARE @Now DATETIME = GETUTCDATE();

    INSERT INTO [dbo].[Applications]
    (
        Id, UserProfileId, JobId, Status, PreferredSubmissionMode, MatchScorePercent, Notes, CreatedAt
    )
    VALUES
    (
        @AppId, @USER_PROFILE_ID, @JOB_ID, @STATUS, @SUBMISSION_MODE, @MATCH_SCORE, @NOTES, @Now
    );

    INSERT INTO [dbo].[ApplicationEvents]
    (
        Id, ApplicationId, StatusFrom, StatusTo, Timestamp, EventNotes, CreatedAt
    )
    VALUES
    (
        NEWID(), @AppId, 0, @STATUS, @Now, 'Application created and saved.', @Now
    );

    EXEC [dbo].[PROC_FETCH_APPLICATION_BY_ID] @USER_PROFILE_ID, @AppId;
END;
GO

-- ----------------------------------------------------------------------------
-- 11. PROC_FETCH_APPLICATIONS
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_FETCH_APPLICATIONS]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @STATUS INT = NULL,
    @SOURCE NVARCHAR(100) = NULL,
    @LOCATION NVARCHAR(100) = NULL,
    @COMPANY NVARCHAR(100) = NULL,
    @MIN_MATCH_SCORE FLOAT = NULL,
    @PAGE INT = 1,
    @PAGE_SIZE INT = 20
AS
BEGIN
    SET NOCOUNT ON;

    IF @PAGE < 1 SET @PAGE = 1;
    IF @PAGE_SIZE < 1 SET @PAGE_SIZE = 20;

    DECLARE @Offset INT = (@PAGE - 1) * @PAGE_SIZE;

    SELECT
        a.Id AS APPLICATION_ID,
        a.JobId AS JOB_ID,
        a.Status AS STATUS,
        a.PreferredSubmissionMode AS SUBMISSION_MODE,
        a.MatchScorePercent AS MATCH_SCORE,
        a.Notes AS NOTES,
        a.CreatedAt AS CREATED_AT,
        a.UpdatedAt AS UPDATED_AT,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.JobTitle AS JOB_TITLE,
        j.Location AS LOCATION,
        ISNULL(s.Name, 'Unknown') AS SOURCE_NAME,
        ISNULL(c.Name, 'Unknown') AS COMPANY_NAME
    FROM [dbo].[Applications] a
    INNER JOIN [dbo].[Jobs] j ON j.Id = a.JobId
    LEFT JOIN [dbo].[JobSources] s ON s.Id = j.SourceId
    LEFT JOIN [dbo].[Companies] c ON c.Id = j.CompanyId
    WHERE
        a.UserProfileId = @USER_PROFILE_ID
        AND (@STATUS IS NULL OR a.Status = @STATUS)
        AND (@SOURCE IS NULL OR LOWER(s.Name) LIKE '%' + LOWER(@SOURCE) + '%')
        AND (@LOCATION IS NULL OR LOWER(j.Location) LIKE '%' + LOWER(@LOCATION) + '%')
        AND (@COMPANY IS NULL OR LOWER(c.Name) LIKE '%' + LOWER(@COMPANY) + '%')
        AND (@MIN_MATCH_SCORE IS NULL OR a.MatchScorePercent >= @MIN_MATCH_SCORE)
    ORDER BY a.CreatedAt DESC
    OFFSET @Offset ROWS
    FETCH NEXT @PAGE_SIZE ROWS ONLY;
END;
GO

-- ----------------------------------------------------------------------------
-- 12. PROC_FETCH_APPLICATION_BY_ID
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_FETCH_APPLICATION_BY_ID]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @APPLICATION_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 1
        a.Id AS APPLICATION_ID,
        a.JobId AS JOB_ID,
        a.Status AS STATUS,
        a.PreferredSubmissionMode AS SUBMISSION_MODE,
        a.MatchScorePercent AS MATCH_SCORE,
        a.Notes AS NOTES,
        a.CreatedAt AS CREATED_AT,
        a.UpdatedAt AS UPDATED_AT,
        j.ExternalJobId AS EXTERNAL_JOB_ID,
        j.JobTitle AS JOB_TITLE,
        j.Location AS LOCATION,
        ISNULL(s.Name, 'Unknown') AS SOURCE_NAME,
        ISNULL(c.Name, 'Unknown') AS COMPANY_NAME
    FROM [dbo].[Applications] a
    INNER JOIN [dbo].[Jobs] j ON j.Id = a.JobId
    LEFT JOIN [dbo].[JobSources] s ON s.Id = j.SourceId
    LEFT JOIN [dbo].[Companies] c ON c.Id = j.CompanyId
    WHERE a.Id = @APPLICATION_ID AND a.UserProfileId = @USER_PROFILE_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 13. PROC_UPDATE_APPLICATION_STATUS
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_UPDATE_APPLICATION_STATUS]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @APPLICATION_ID UNIQUEIDENTIFIER,
    @STATUS INT,
    @REMARKS NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @OldStatus INT;
    SELECT @OldStatus = Status FROM [dbo].[Applications] WHERE Id = @APPLICATION_ID AND UserProfileId = @USER_PROFILE_ID;

    IF @OldStatus IS NOT NULL
    BEGIN
        DECLARE @Now DATETIME = GETUTCDATE();

        UPDATE [dbo].[Applications]
        SET Status = @STATUS, UpdatedAt = @Now
        WHERE Id = @APPLICATION_ID AND UserProfileId = @USER_PROFILE_ID;

        INSERT INTO [dbo].[ApplicationEvents]
        (
            Id, ApplicationId, StatusFrom, StatusTo, Timestamp, EventNotes, CreatedAt
        )
        VALUES
        (
            NEWID(), @APPLICATION_ID, @OldStatus, @STATUS, @Now, COALESCE(@REMARKS, 'Status updated'), @Now
        );
    END;

    EXEC [dbo].[PROC_FETCH_APPLICATION_BY_ID] @USER_PROFILE_ID, @APPLICATION_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 14. PROC_INSERT_APPLICATION_NOTE
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_INSERT_APPLICATION_NOTE]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @APPLICATION_ID UNIQUEIDENTIFIER,
    @NOTE NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @ExistingNotes NVARCHAR(MAX);
    SELECT @ExistingNotes = Notes FROM [dbo].[Applications] WHERE Id = @APPLICATION_ID AND UserProfileId = @USER_PROFILE_ID;

    IF @ExistingNotes IS NOT NULL
    BEGIN
        DECLARE @UpdatedNotes NVARCHAR(MAX);
        IF ISNULL(@ExistingNotes, '') = ''
            SET @UpdatedNotes = @NOTE;
        ELSE
            SET @UpdatedNotes = @ExistingNotes + CHAR(13) + CHAR(10) + '[' + CONVERT(NVARCHAR, GETUTCDATE(), 120) + '] ' + @NOTE;

        UPDATE [dbo].[Applications]
        SET Notes = @UpdatedNotes, UpdatedAt = GETUTCDATE()
        WHERE Id = @APPLICATION_ID AND UserProfileId = @USER_PROFILE_ID;
    END;

    EXEC [dbo].[PROC_FETCH_APPLICATION_BY_ID] @USER_PROFILE_ID, @APPLICATION_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 15. PROC_FETCH_APPLICATION_HISTORY
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_FETCH_APPLICATION_HISTORY]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @APPLICATION_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        e.Id AS EVENT_ID,
        e.StatusFrom AS STATUS_FROM,
        e.StatusTo AS STATUS_TO,
        e.Timestamp AS TIMESTAMP,
        e.EventNotes AS MESSAGE
    FROM [dbo].[ApplicationEvents] e
    INNER JOIN [dbo].[Applications] a ON a.Id = e.ApplicationId
    WHERE a.Id = @APPLICATION_ID AND a.UserProfileId = @USER_PROFILE_ID
    ORDER BY e.Timestamp DESC;
END;
GO

-- ----------------------------------------------------------------------------
-- 16. PROC_FETCH_APPLICATION_ANSWERS
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_FETCH_APPLICATION_ANSWERS]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @APPLICATION_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        ans.Id AS ANSWER_ID,
        ans.Question AS QUESTION,
        ans.Answer AS ANSWER,
        ans.AnswerSource AS ANSWER_SOURCE,
        ans.IsAIGenerated AS IS_AI_GENERATED,
        ans.IsUserApproved AS IS_USER_APPROVED
    FROM [dbo].[ApplicationAnswers] ans
    INNER JOIN [dbo].[Applications] a ON a.Id = ans.ApplicationId
    WHERE a.Id = @APPLICATION_ID AND a.UserProfileId = @USER_PROFILE_ID;
END;
GO

-- ----------------------------------------------------------------------------
-- 17. PROC_GET_DASHBOARD_SUMMARY (Multiple Result Sets)
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_DASHBOARD_SUMMARY]
    @USER_PROFILE_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    -- Result Set 1: Overall Summary Counts
    SELECT
        (SELECT COUNT(1) FROM [dbo].[SearchResults] sr INNER JOIN [dbo].[SearchRuns] r ON r.Id = sr.SearchRunId WHERE r.UserProfileId = @USER_PROFILE_ID) AS TOTAL_JOBS_FOUND,
        (SELECT COUNT(1) FROM [dbo].[SearchResults] sr INNER JOIN [dbo].[SearchRuns] r ON r.Id = sr.SearchRunId WHERE r.UserProfileId = @USER_PROFILE_ID AND sr.IsMatched = 1) AS TOTAL_MATCHED_JOBS,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID) AS TOTAL_APPLICATIONS,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status = 3) AS TOTAL_SUBMITTED,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status IN (2, 4, 5)) AS TOTAL_PENDING,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status = 8) AS TOTAL_REJECTED,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status IN (6, 7)) AS TOTAL_INTERVIEWS,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status = 9) AS TOTAL_OFFERS,
        (SELECT COUNT(1) FROM [dbo].[Applications] WHERE UserProfileId = @USER_PROFILE_ID AND Status = 10) AS TOTAL_ACTION_REQUIRED;

    -- Result Set 2: Source Breakdown
    SELECT
        ISNULL(s.Name, 'Other') AS SOURCE_NAME,
        COUNT(a.Id) AS APPLICATION_COUNT
    FROM [dbo].[Applications] a
    INNER JOIN [dbo].[Jobs] j ON j.Id = a.JobId
    LEFT JOIN [dbo].[JobSources] s ON s.Id = j.SourceId
    WHERE a.UserProfileId = @USER_PROFILE_ID
    GROUP BY s.Name;

    -- Result Set 3: Location Breakdown
    SELECT
        j.Location AS LOCATION_NAME,
        COUNT(a.Id) AS APPLICATION_COUNT
    FROM [dbo].[Applications] a
    INNER JOIN [dbo].[Jobs] j ON j.Id = a.JobId
    WHERE a.UserProfileId = @USER_PROFILE_ID
    GROUP BY j.Location;
END;
GO

-- ----------------------------------------------------------------------------
-- 18. PROC_GET_NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_NOTIFICATIONS]
    @USER_PROFILE_ID UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        n.Id AS NOTIFICATION_ID,
        n.Title AS TITLE,
        n.Message AS MESSAGE,
        n.Type AS TYPE,
        n.IsRead AS IS_READ,
        n.CreatedAt AS CREATED_AT
    FROM [dbo].[Notifications] n
    WHERE n.UserProfileId = @USER_PROFILE_ID
    ORDER BY n.CreatedAt DESC;
END;
GO

-- ----------------------------------------------------------------------------
-- 19. PROC_MARK_NOTIFICATION_READ
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_MARK_NOTIFICATION_READ]
    @USER_PROFILE_ID UNIQUEIDENTIFIER,
    @NOTIFICATION_ID UNIQUEIDENTIFIER = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @NOTIFICATION_ID IS NOT NULL
    BEGIN
        UPDATE [dbo].[Notifications]
        SET IsRead = 1
        WHERE Id = @NOTIFICATION_ID AND UserProfileId = @USER_PROFILE_ID;
    END
    ELSE
    BEGIN
        UPDATE [dbo].[Notifications]
        SET IsRead = 1
        WHERE UserProfileId = @USER_PROFILE_ID;
    END;

    SELECT 1 AS SUCCESS;
END;
GO

-- ----------------------------------------------------------------------------
-- 20. PROC_GET_JOB_SOURCES
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_JOB_SOURCES]
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        s.Id AS SOURCE_ID,
        s.Name AS NAME,
        s.BaseUrl AS BASE_URL,
        s.IsActive AS IS_ACTIVE,
        s.ConnectorTypeName AS CONNECTOR_TYPE_NAME
    FROM [dbo].[JobSources] s
    WHERE s.IsActive = 1;
END;
GO

-- ----------------------------------------------------------------------------
-- 21. PROC_GET_DAILY_REPORT
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_GET_DAILY_REPORT]
    @REPORT_DATE DATETIME
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @TargetDate DATE = CAST(@REPORT_DATE AS DATE);

    SELECT TOP 1
        r.Id AS REPORT_ID,
        r.ReportDate AS REPORT_DATE,
        r.DiscoveredCount AS DISCOVERED_COUNT,
        r.MatchedCount AS MATCHED_COUNT,
        r.SubmittedCount AS SUBMITTED_COUNT,
        r.PendingCount AS PENDING_COUNT,
        r.ActionRequiredCount AS ACTION_REQUIRED_COUNT,
        r.FailedCount AS FAILED_COUNT,
        r.InterviewCount AS INTERVIEW_COUNT,
        r.RejectionCount AS REJECTION_COUNT,
        r.OfferCount AS OFFER_COUNT,
        78.5 AS AVERAGE_MATCH_SCORE,
        r.BreakdownBySourceJson AS BREAKDOWN_BY_SOURCE_JSON,
        r.BreakdownByLocationJson AS BREAKDOWN_BY_LOCATION_JSON
    FROM [dbo].[DailyReports] r
    WHERE CAST(r.ReportDate AS DATE) = @TargetDate;
END;
GO

-- ----------------------------------------------------------------------------
-- 22. PROC_SYSTEM_CLEAR_DATA
-- ----------------------------------------------------------------------------
CREATE OR ALTER PROCEDURE [dbo].[PROC_SYSTEM_CLEAR_DATA]
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRANSACTION;
    BEGIN TRY
        IF OBJECT_ID(N'[dbo].[ApplicationAnswers]', N'U') IS NOT NULL DELETE FROM [dbo].[ApplicationAnswers];
        IF OBJECT_ID(N'[dbo].[ApplicationHistories]', N'U') IS NOT NULL DELETE FROM [dbo].[ApplicationHistories];
        IF OBJECT_ID(N'[dbo].[ApplicationHistory]', N'U') IS NOT NULL DELETE FROM [dbo].[ApplicationHistory];
        IF OBJECT_ID(N'[dbo].[Applications]', N'U') IS NOT NULL DELETE FROM [dbo].[Applications];
        IF OBJECT_ID(N'[dbo].[JobSearches]', N'U') IS NOT NULL DELETE FROM [dbo].[JobSearches];
        IF OBJECT_ID(N'[dbo].[DailyReports]', N'U') IS NOT NULL DELETE FROM [dbo].[DailyReports];
        IF OBJECT_ID(N'[dbo].[Notifications]', N'U') IS NOT NULL DELETE FROM [dbo].[Notifications];
        IF OBJECT_ID(N'[dbo].[Resumes]', N'U') IS NOT NULL DELETE FROM [dbo].[Resumes];
        IF OBJECT_ID(N'[dbo].[JobPreferences]', N'U') IS NOT NULL DELETE FROM [dbo].[JobPreferences];
        IF OBJECT_ID(N'[dbo].[UserProfiles]', N'U') IS NOT NULL DELETE FROM [dbo].[UserProfiles];
        IF OBJECT_ID(N'[dbo].[Jobs]', N'U') IS NOT NULL DELETE FROM [dbo].[Jobs];

        IF OBJECT_ID(N'[dbo].[AspNetUserRoles]', N'U') IS NOT NULL
        BEGIN
            DELETE FROM [dbo].[AspNetUserRoles]
            WHERE UserId IN (
                SELECT u.Id FROM [dbo].[AspNetUsers] u
                LEFT JOIN [dbo].[AspNetUserRoles] ur ON u.Id = ur.UserId
                LEFT JOIN [dbo].[AspNetRoles] r ON ur.RoleId = r.Id
                WHERE r.Name <> 'Admin' OR r.Name IS NULL
            );
        END

        IF OBJECT_ID(N'[dbo].[AspNetUsers]', N'U') IS NOT NULL
        BEGIN
            DELETE FROM [dbo].[AspNetUsers]
            WHERE Email <> 'admin@example.com';
        END

        COMMIT TRANSACTION;
        SELECT 'System data cleared successfully' AS MESSAGE;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO
