namespace AutoJobAgent.Application.DTOs.Auth;

public class GoogleLoginRequest
{
    public string? Credential { get; set; }   // Google ID Token (from Google Identity Services)
    public string? AccessToken { get; set; }  // Google OAuth Access Token
    public string? Email { get; set; }
    public string? FullName { get; set; }
    public string? Picture { get; set; }
}
