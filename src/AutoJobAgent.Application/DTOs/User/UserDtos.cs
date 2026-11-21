namespace AutoJobAgent.Application.DTOs.User;

public class CreateUserRequestDto
{
    public required string FULL_NAME { get; set; }
    public required string EMAIL { get; set; }
    public required string PASSWORD { get; set; }
    public string? PHONE { get; set; }
    public string? CURRENT_LOCATION { get; set; }
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
}

public class UpdateUserRequestDto
{
    public required string FULL_NAME { get; set; }
    public string? PHONE { get; set; }
    public string? CURRENT_LOCATION { get; set; }
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
}

public class UserResponseDto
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
}
