namespace AutoJobAgent.Domain.Enums;

public enum WorkMode
{
    Remote = 1,
    Hybrid = 2,
    OnSite = 3,
    Flexible = 4
}

public enum JobType
{
    FullTime = 1,
    Contract = 2,
    Internship = 3,
    PartTime = 4,
    Temporary = 5
}

public enum SkillRequirementType
{
    Required = 1,
    Preferred = 2,
    Optional = 3
}

public enum ApplicationStatus
{
    Pending = 1,
    Applying = 2,
    Submitted = 3,
    Confirmed = 4,
    Failed = 5,
    Rejected = 6,
    Interview = 7,
    Offer = 8,
    Withdrawn = 9,
    Discovered = 10,
    Matched = 11,
    ActionRequired = 12
}

public enum ConfirmationEmailStatus
{
    Pending = 1,
    Received = 2,
    NotRequired = 3,
    Failed = 4
}

public enum SubmissionMode
{
    Manual = 1,
    Assisted = 2,
    Automatic = 3
}

public enum SearchRunStatus
{
    Queued = 1,
    Running = 2,
    Completed = 3,
    PartialFailure = 4,
    Failed = 5,
    Cancelled = 6
}

public enum NotificationType
{
    HighMatchJob = 1,
    ApplicationSubmitted = 2,
    ApplicationFailed = 3,
    ActionRequired = 4,
    InterviewUpdate = 5,
    DailyReport = 6
}

public enum JobListingStatus
{
    Active = 1,
    Expired = 2,
    Removed = 3,
    PendingVerification = 4,
    ApiError = 5
}

public enum SocialPlatform
{
    LinkedIn = 1,
    GitHub = 2,
    Portfolio = 3,
    Other = 4
}
