using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text;
using AutoJobAgent.Application.DTOs.Auth;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Infrastructure.Identity;
using Google.Apis.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Serilog;

namespace AutoJobAgent.API.Controllers;

[Route("api/v1/auth")]
[ApiController]
public class AuthController : ControllerBase
{
    private readonly IApiService _apiService;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IEmailService _emailService;

    public AuthController(
        IApiService apiService,
        UserManager<ApplicationUser> userManager,
        IConfiguration config,
        IHttpClientFactory httpClientFactory,
        IEmailService emailService)
    {
        _apiService = apiService;
        _userManager = userManager;
        _config = config;
        _httpClientFactory = httpClientFactory;
        _emailService = emailService;
    }

    /// <summary>
    /// Register a new user account
    /// </summary>
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        try
        {
            var existingUser = await _userManager.FindByEmailAsync(request.EMAIL);
            if (existingUser != null)
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "User with this email already exists.",
                    data = ""
                });
            }

            var appUser = new ApplicationUser
            {
                UserName = request.EMAIL,
                Email = request.EMAIL,
                PhoneNumber = request.PHONE
            };

            var createRes = await _userManager.CreateAsync(appUser, request.PASSWORD);
            if (!createRes.Succeeded)
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = string.Join("; ", createRes.Errors.Select(e => e.Description)),
                    data = ""
                });
            }

            try
            {
                await _userManager.AddToRoleAsync(appUser, "User");
            }
            catch { /* role already attached or handled */ }

            request.USER_ID = appUser.Id;
            var profileResult = await _apiService.RegisterAsync(request);
            var token = GenerateJwtToken(appUser.Id, appUser.Email!, profileResult?.USER_PROFILE_ID ?? "");

            var response = new RegisterResponse
            {
                USER_ID = appUser.Id,
                USER_PROFILE_ID = profileResult?.USER_PROFILE_ID ?? "",
                EMAIL = appUser.Email!,
                TOKEN = token
            };

            return StatusCode(201, new
            {
                status = HttpStatusCode.Created,
                message = "Registration successful",
                data = response
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Register Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Login user with credentials
    /// </summary>
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        try
        {
            var user = await _userManager.FindByEmailAsync(request.EMAIL);
            if (user == null || !await _userManager.CheckPasswordAsync(user, request.PASSWORD))
            {
                return Unauthorized(new
                {
                    status = HttpStatusCode.Unauthorized,
                    message = "Invalid email or password",
                    data = ""
                });
            }

            var profile = await _apiService.GetUserProfileAsync(user.Id);
            var token = GenerateJwtToken(user.Id, user.Email!, profile?.USER_PROFILE_ID.ToString() ?? "");

            var response = new LoginResponse
            {
                USER_ID = user.Id,
                EMAIL = user.Email!,
                ROLE = "User",
                TOKEN = token,
                EXPIRES_AT = DateTime.UtcNow.AddHours(24),
                USER_PROFILE_ID = profile?.USER_PROFILE_ID.ToString() ?? "",
                FULL_NAME = profile?.FULL_NAME ?? user.Email ?? ""
            };

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Login successful",
                data = response
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Login Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Returns the configured Google OAuth Client ID for frontend initialization
    /// </summary>
    [AllowAnonymous]
    [HttpGet("google-client-id")]
    public IActionResult GetGoogleClientId()
    {
        var clientId = _config["Authentication:Google:ClientId"];
        return Ok(new
        {
            status = HttpStatusCode.OK,
            clientId = clientId ?? string.Empty
        });
    }

    /// <summary>
    /// Authenticate or register user via Google OAuth 2.0 / Google Identity Services
    /// </summary>
    [AllowAnonymous]
    [HttpPost("google-login")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Credential) && string.IsNullOrWhiteSpace(request.AccessToken))
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "Google authentication credential or access token is required.",
                    data = ""
                });
            }

            string? email = null;
            string? fullName = null;
            string? picture = null;
            bool emailVerified = false;

            var expectedClientId = _config["Authentication:Google:ClientId"] 
                ?? "418963068378-rrvesrjmo4m5uaubgpeo7nm7atrnpcsg.apps.googleusercontent.com";

            var client = _httpClientFactory.CreateClient();

            // 1. Cryptographically validate Google ID token (Credential) if provided
            if (!string.IsNullOrWhiteSpace(request.Credential))
            {
                try
                {
                    var validationSettings = new GoogleJsonWebSignature.ValidationSettings
                    {
                        Audience = new[] { expectedClientId }
                    };

                    var payload = await GoogleJsonWebSignature.ValidateAsync(request.Credential, validationSettings);
                    if (payload != null && !string.IsNullOrWhiteSpace(payload.Email) && payload.EmailVerified)
                    {
                        email = payload.Email;
                        fullName = payload.Name;
                        picture = payload.Picture;
                        emailVerified = true;
                        Log.Information("Google ID Token cryptographically verified for {Email} via GoogleJsonWebSignature", email);
                    }
                }
                catch (InvalidJwtException ex)
                {
                    Log.Warning(ex, "Google ID Token validation rejected (InvalidJwtException): {Message}", ex.Message);
                    return Unauthorized(new
                    {
                        status = HttpStatusCode.Unauthorized,
                        message = "Google ID token validation failed: Invalid or expired token.",
                        data = ""
                    });
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "GoogleJsonWebSignature failed; attempting tokeninfo endpoint validation fallback");
                    try
                    {
                        var tokenInfoUrl = $"https://oauth2.googleapis.com/tokeninfo?id_token={request.Credential}";
                        var response = await client.GetAsync(tokenInfoUrl);
                        if (response.IsSuccessStatusCode)
                        {
                            var jsonStr = await response.Content.ReadAsStringAsync();
                            using var doc = System.Text.Json.JsonDocument.Parse(jsonStr);
                            var root = doc.RootElement;
                            var aud = root.TryGetProperty("aud", out var audProp) ? audProp.GetString() : null;
                            var iss = root.TryGetProperty("iss", out var issProp) ? issProp.GetString() : null;
                            var ev = root.TryGetProperty("email_verified", out var evProp) &&
                                (evProp.ValueKind == System.Text.Json.JsonValueKind.True || (evProp.ValueKind == System.Text.Json.JsonValueKind.String && evProp.GetString() == "true"));

                            if (aud == expectedClientId && (iss == "accounts.google.com" || iss == "https://accounts.google.com") && ev)
                            {
                                if (root.TryGetProperty("email", out var emailProp)) email = emailProp.GetString();
                                if (root.TryGetProperty("name", out var nameProp)) fullName = nameProp.GetString();
                                if (root.TryGetProperty("picture", out var picProp)) picture = picProp.GetString();
                                emailVerified = true;
                            }
                            else
                            {
                                Log.Warning("Google TokenInfo validation failed: aud={Aud}, iss={Iss}, email_verified={Ev}", aud, iss, ev);
                            }
                        }
                    }
                    catch (Exception fallbackEx)
                    {
                        Log.Warning(fallbackEx, "Failed to verify Google ID token with Google TokenInfo fallback");
                    }
                }
            }

            // 2. Validate Access Token via Google TokenInfo & UserInfo if AccessToken provided
            if (!emailVerified && !string.IsNullOrWhiteSpace(request.AccessToken))
            {
                try
                {
                    // Verify audience and token validity with Google TokenInfo
                    var tokenInfoUrl = $"https://oauth2.googleapis.com/tokeninfo?access_token={request.AccessToken}";
                    var tokenInfoRes = await client.GetAsync(tokenInfoUrl);
                    if (tokenInfoRes.IsSuccessStatusCode)
                    {
                        var tokenInfoStr = await tokenInfoRes.Content.ReadAsStringAsync();
                        using var doc = System.Text.Json.JsonDocument.Parse(tokenInfoStr);
                        var root = doc.RootElement;
                        var aud = root.TryGetProperty("aud", out var audProp) ? audProp.GetString() : null;
                        var azp = root.TryGetProperty("azp", out var azpProp) ? azpProp.GetString() : null;

                        // Token audience must match our configured Google Client ID
                        if (aud == expectedClientId || azp == expectedClientId)
                        {
                            // Fetch verified profile from Google UserInfo
                            using var userInfoRequest = new HttpRequestMessage(HttpMethod.Get, "https://www.googleapis.com/oauth2/v3/userinfo");
                            userInfoRequest.Headers.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", request.AccessToken);
                            var userInfoRes = await client.SendAsync(userInfoRequest);
                            if (userInfoRes.IsSuccessStatusCode)
                            {
                                var userJson = await userInfoRes.Content.ReadAsStringAsync();
                                using var userDoc = System.Text.Json.JsonDocument.Parse(userJson);
                                var userRoot = userDoc.RootElement;
                                var ev = userRoot.TryGetProperty("email_verified", out var evProp) &&
                                    (evProp.ValueKind == System.Text.Json.JsonValueKind.True || (evProp.ValueKind == System.Text.Json.JsonValueKind.String && evProp.GetString() == "true"));

                                if (ev)
                                {
                                    if (userRoot.TryGetProperty("email", out var emailProp)) email = emailProp.GetString();
                                    if (userRoot.TryGetProperty("name", out var nameProp)) fullName = nameProp.GetString();
                                    if (userRoot.TryGetProperty("picture", out var picProp)) picture = picProp.GetString();
                                    emailVerified = true;
                                }
                            }
                        }
                        else
                        {
                            Log.Warning("Google AccessToken audience mismatch: aud={Aud}, azp={Azp}, expected={ClientId}", aud, azp, expectedClientId);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Log.Warning(ex, "Failed to verify Google access token with Google UserInfo/TokenInfo");
                }
            }

            // Reject if email could not be verified directly from Google
            if (!emailVerified || string.IsNullOrWhiteSpace(email))
            {
                return Unauthorized(new
                {
                    status = HttpStatusCode.Unauthorized,
                    message = "Invalid, expired, or unverified Google authentication credentials.",
                    data = ""
                });
            }

            if (!string.IsNullOrWhiteSpace(request.Picture) && string.IsNullOrWhiteSpace(picture))
            {
                picture = request.Picture;
            }
            if (!string.IsNullOrWhiteSpace(request.FullName) && string.IsNullOrWhiteSpace(fullName))
            {
                fullName = request.FullName;
            }

            var cleanEmail = email.Trim().ToLowerInvariant();
            var displayName = !string.IsNullOrWhiteSpace(fullName) ? fullName.Trim() : cleanEmail.Split('@')[0];

            // Check if user exists in Identity
            var user = await _userManager.FindByEmailAsync(cleanEmail);
            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = cleanEmail,
                    Email = cleanEmail,
                    EmailConfirmed = true
                };

                var secureRandomPassword = Guid.NewGuid().ToString("N") + "Aa1!";
                var createRes = await _userManager.CreateAsync(user, secureRandomPassword);
                if (!createRes.Succeeded)
                {
                    return BadRequest(new
                    {
                        status = HttpStatusCode.BadRequest,
                        message = string.Join("; ", createRes.Errors.Select(e => e.Description)),
                        data = ""
                    });
                }

                // Register Profile in Application
                var regReq = new RegisterRequest
                {
                    USER_ID = user.Id,
                    FULL_NAME = displayName,
                    EMAIL = cleanEmail,
                    PASSWORD = secureRandomPassword,
                    TOTAL_EXPERIENCE_YEARS = 0,
                    NOTICE_PERIOD_DAYS = 30,
                    EXPECTED_SALARY = 0
                };
                await _apiService.RegisterAsync(regReq);
            }

            var profile = await _apiService.GetUserProfileAsync(user.Id);
            if (profile == null)
            {
                var regReq = new RegisterRequest
                {
                    USER_ID = user.Id,
                    FULL_NAME = displayName,
                    EMAIL = cleanEmail,
                    PASSWORD = Guid.NewGuid().ToString("N") + "Aa1!",
                    TOTAL_EXPERIENCE_YEARS = 0,
                    NOTICE_PERIOD_DAYS = 30,
                    EXPECTED_SALARY = 0
                };
                await _apiService.RegisterAsync(regReq);
                profile = await _apiService.GetUserProfileAsync(user.Id);
            }
            else if (!string.IsNullOrWhiteSpace(displayName))
            {
                // Synchronize latest verified Google name & picture if current profile has placeholder/empty name
                if (string.IsNullOrWhiteSpace(profile.FULL_NAME) || profile.FULL_NAME.Contains("@") || profile.FULL_NAME == "Candidate Name" || profile.FULL_NAME == "Candidate User")
                {
                    await _apiService.UpdateUserProfileAsync(user.Id, new AutoJobAgent.Application.DTOs.Profile.UpdateUserProfileRequest
                    {
                        FULL_NAME = displayName,
                        PROFILE_PICTURE_URL = picture
                    });
                    profile = await _apiService.GetUserProfileAsync(user.Id);
                }
            }

            var token = GenerateJwtToken(user.Id, user.Email ?? cleanEmail, profile?.USER_PROFILE_ID.ToString() ?? "");

            var responseData = new LoginResponse
            {
                USER_ID = user.Id,
                EMAIL = user.Email ?? cleanEmail,
                ROLE = "User",
                TOKEN = token,
                EXPIRES_AT = DateTime.UtcNow.AddHours(24),
                USER_PROFILE_ID = profile?.USER_PROFILE_ID.ToString() ?? "",
                FULL_NAME = !string.IsNullOrWhiteSpace(profile?.FULL_NAME) ? profile.FULL_NAME : displayName,
                PICTURE = picture
            };

            // Dispatch premium Google login confirmation email
            var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString()
                ?? Request.Headers["X-Forwarded-For"].FirstOrDefault()
                ?? "127.0.0.1 (Local Session)";
            var clientAgent = Request.Headers["User-Agent"].ToString();
            var candidateGreeting = !string.IsNullOrWhiteSpace(responseData.FULL_NAME) ? responseData.FULL_NAME : displayName;

            try
            {
                await _emailService.SendGoogleLoginSuccessEmailAsync(
                    cleanEmail,
                    candidateGreeting,
                    clientIp,
                    clientAgent,
                    ct: default);
            }
            catch (Exception emailEx)
            {
                Log.Warning(emailEx, "Failed to send Google login notification email to {Email}", cleanEmail);
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Google login successful",
                data = responseData
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GoogleLogin Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error during Google login",
                error = ex.Message
            });
        }
    }



    /// <summary>
    /// Logout current authenticated user
    /// </summary>
    [Authorize]
    [HttpPost("logout")]
    public IActionResult Logout()
    {
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Logged out successfully",
            data = true
        });
    }

    private string GenerateJwtToken(string userId, string email, string userProfileId)
    {
        var jwtSettings = _config.GetSection("Jwt");
        var secretKey = jwtSettings["Secret"] ?? "SuperSecretKeyForJobAgentApplicationSystem2026!#$AutoJobAgentLTS";
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Email, email),
            new Claim(ClaimTypes.Role, "User"),
            new Claim("UserProfileId", userProfileId)
        };

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"] ?? "AutoJobAgentAPI",
            audience: jwtSettings["Audience"] ?? "AutoJobAgentClient",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(24),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
