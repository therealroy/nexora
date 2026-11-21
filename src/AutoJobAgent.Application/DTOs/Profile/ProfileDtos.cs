namespace AutoJobAgent.Application.DTOs.Profile;

public class UserProfileResponse
{
    public Guid USER_PROFILE_ID { get; set; }
    public required string USER_ID { get; set; }
    public required string FULL_NAME { get; set; }
    public required string EMAIL { get; set; }
    public string? PHONE { get; set; }
    public string? CURRENT_LOCATION { get; set; }
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
    public string? PROFILE_PICTURE_URL { get; set; }
    public DateTime CREATED_AT { get; set; }
}

public class UpdateUserProfileRequest
{
    public string? FULL_NAME { get; set; }
    public string? PHONE { get; set; }
    public string? CURRENT_LOCATION { get; set; }
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
    public string? PROFILE_PICTURE_URL { get; set; }
}
