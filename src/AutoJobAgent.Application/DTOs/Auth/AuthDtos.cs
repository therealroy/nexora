namespace AutoJobAgent.Application.DTOs.Auth;

public class LoginRequest
{
    public required string EMAIL { get; set; }
    public required string PASSWORD { get; set; }
}

public class LoginResponse
{
    public string USER_ID { get; set; } = string.Empty;
    public string EMAIL { get; set; } = string.Empty;
    public string ROLE { get; set; } = "User";
    public string TOKEN { get; set; } = string.Empty;
    public DateTime EXPIRES_AT { get; set; }
    public string USER_PROFILE_ID { get; set; } = string.Empty;
    public string FULL_NAME { get; set; } = string.Empty;
    public string? PICTURE { get; set; }
}

public class RegisterRequest
{
    public string? USER_ID { get; set; }
    public required string FULL_NAME { get; set; }
    public required string EMAIL { get; set; }
    public required string PASSWORD { get; set; }
    public string? CONFIRM_PASSWORD { get; set; }
    public string? PHONE { get; set; }
    public string? CURRENT_LOCATION { get; set; }
    public int TOTAL_EXPERIENCE_YEARS { get; set; }
    public int NOTICE_PERIOD_DAYS { get; set; }
    public decimal EXPECTED_SALARY { get; set; }
    public string? WORK_AUTHORIZATION { get; set; }
}

public class RegisterResponse
{
    public string USER_ID { get; set; } = string.Empty;
    public string USER_PROFILE_ID { get; set; } = string.Empty;
    public string EMAIL { get; set; } = string.Empty;
    public string TOKEN { get; set; } = string.Empty;
}
