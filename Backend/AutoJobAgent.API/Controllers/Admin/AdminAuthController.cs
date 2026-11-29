using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Infrastructure.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[AllowAnonymous]
[Route("api/v1/admin")]
[ApiController]
public class AdminAuthController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IConfiguration _config;
    private readonly IEmailService _emailService;

    public AdminAuthController(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        IConfiguration config,
        IEmailService emailService)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _config = config;
        _emailService = emailService;
    }

    /// <summary>
    /// Admin login endpoint returning JWT token with Admin role claim
    /// </summary>
    [HttpPost("Login")]
    [HttpPost("auth/login")]
    public async Task<IActionResult> AdminLogin([FromBody] AdminLoginRequest request)
    {
        try
        {
            var user = await FindAdminUserAsync(request.EMAIL);
            if (user == null || !await _userManager.CheckPasswordAsync(user, request.PASSWORD))
            {
                return Unauthorized(new
                {
                    status = HttpStatusCode.Unauthorized,
                    message = "Invalid admin credentials",
                    data = ""
                });
            }

            var roles = await _userManager.GetRolesAsync(user);
            if (!roles.Contains("Admin"))
            {
                return StatusCode(403, new
                {
                    status = HttpStatusCode.Forbidden,
                    message = "Access denied. User does not have Admin privileges.",
                    data = ""
                });
            }

            var expiresAt = DateTime.UtcNow.AddHours(24);
            var token = GenerateAdminJwtToken(user.Id, user.Email!, "Admin", expiresAt);

            var response = new AdminLoginResponse
            {
                TOKEN = token,
                ADMIN_ID = user.Id,
                EMAIL = user.Email!,
                ROLE = "Admin",
                EXPIRES_AT = expiresAt
            };

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Admin login successful",
                data = response
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "AdminLogin Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Internal Server Error",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Change admin password
    /// </summary>
    [HttpPost("change-password")]
    [HttpPost("auth/change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] AdminChangePasswordRequest request)
    {
        try
        {
            if (request == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Invalid request payload" });
            }

            if (string.IsNullOrWhiteSpace(request.CurrentPassword))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Current password is required" });
            }

            if (string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password cannot be empty" });
            }

            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password must be at least 6 characters long" });
            }

            if (request.NewPassword != request.ConfirmPassword)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password and confirmation password do not match" });
            }

            // Find target admin user from token claims or request email
            var email = User.FindFirstValue(ClaimTypes.Email)
                        ?? User.FindFirst(ClaimTypes.Email)?.Value
                        ?? request.Email;
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)
                         ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            ApplicationUser? user = null;
            if (!string.IsNullOrWhiteSpace(userId))
            {
                user = await _userManager.FindByIdAsync(userId);
            }
            if (user == null && !string.IsNullOrWhiteSpace(email))
            {
                user = await FindAdminUserAsync(email);
            }
            if (user == null)
            {
                // Fallback to default admin
                user = await FindAdminUserAsync("admin");
            }

            if (user == null)
            {
                return NotFound(new { status = HttpStatusCode.NotFound, message = "Admin account not found" });
            }

            // Check current password
            var isCurrentValid = await _userManager.CheckPasswordAsync(user, request.CurrentPassword);
            if (!isCurrentValid)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Current password is incorrect" });
            }

            // Change password
            var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = $"Failed to change password: {errors}" });
            }

            Log.Information("Password successfully changed for admin {Email}", user.Email);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Admin password updated successfully",
                data = true
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin ChangePassword Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "An error occurred while changing password",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Request password reset for Admin account
    /// </summary>
    [HttpPost("forgot-password")]
    [HttpPost("auth/forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] AdminForgotPasswordRequest request, CancellationToken ct)
    {
        try
        {
            if (request == null || string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Email or username is required." });
            }

            var identifier = request.Email.Trim();
            var user = await FindAdminUserAsync(identifier);

            if (user == null)
            {
                return Ok(new
                {
                    status = HttpStatusCode.OK,
                    message = "If an admin account with that email or username exists, password reset instructions have been sent.",
                    data = new { email = identifier }
                });
            }

            var roles = await _userManager.GetRolesAsync(user);
            if (!roles.Contains("Admin"))
            {
                return Ok(new
                {
                    status = HttpStatusCode.OK,
                    message = "If an admin account with that email or username exists, password reset instructions have been sent.",
                    data = new { email = user.Email }
                });
            }

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);

            // Construct password reset link pointing to the admin login / reset UI
            var frontendOrigin = Request.Headers["Origin"].FirstOrDefault()
                                 ?? Request.Headers["Referer"].FirstOrDefault()
                                 ?? _config["Frontend:BaseUrl"]
                                 ?? "https://nexora.winpritam.dev";
            var baseUri = frontendOrigin.TrimEnd('/');
            var resetLink = $"{baseUri}/admin/login?mode=reset&email={Uri.EscapeDataString(user.Email!)}&token={Uri.EscapeDataString(token)}";

            try
            {
                await _emailService.SendPasswordResetEmailAsync(user.Email!, resetLink, "Administrator", ct);
                Log.Information("Password reset email sent to admin {Email}", user.Email);
            }
            catch (Exception ex)
            {
                Log.Warning(ex, "Failed sending password reset email to {Email}", user.Email);
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Password reset instructions and verification token have been sent to your registered email.",
                data = new
                {
                    email = user.Email,
                    token = token,
                    resetLink = resetLink
                }
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin ForgotPassword Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "An error occurred while processing forgot password request",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Reset admin password using token
    /// </summary>
    [HttpPost("reset-password")]
    [HttpPost("auth/reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] AdminResetPasswordRequest request)
    {
        try
        {
            if (request == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Invalid request payload" });
            }

            if (string.IsNullOrWhiteSpace(request.Email))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Email or username is required" });
            }

            if (string.IsNullOrWhiteSpace(request.Token))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Password reset token is required" });
            }

            if (string.IsNullOrWhiteSpace(request.NewPassword))
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password cannot be empty" });
            }

            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password must be at least 6 characters long" });
            }

            if (request.NewPassword != request.ConfirmPassword)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "New password and confirmation password do not match" });
            }

            var identifier = request.Email.Trim();
            var user = await FindAdminUserAsync(identifier);

            if (user == null)
            {
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = "Invalid or expired reset token for this admin account." });
            }

            // ASP.NET Identity token might be URL encoded or have '+' replaced with space
            var result = await _userManager.ResetPasswordAsync(user, request.Token, request.NewPassword);
            if (!result.Succeeded)
            {
                var decodedToken = Uri.UnescapeDataString(request.Token);
                if (decodedToken != request.Token)
                {
                    result = await _userManager.ResetPasswordAsync(user, decodedToken, request.NewPassword);
                }
            }

            if (!result.Succeeded && request.Token.Contains(" "))
            {
                var plusToken = request.Token.Replace(" ", "+");
                result = await _userManager.ResetPasswordAsync(user, plusToken, request.NewPassword);
            }

            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                return BadRequest(new { status = HttpStatusCode.BadRequest, message = $"Password reset failed: {errors}" });
            }

            Log.Information("Password successfully reset for admin {Email}", user.Email);

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "Password has been successfully reset! You can now sign in with your new password.",
                data = true
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Admin ResetPassword Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "An error occurred while resetting password",
                error = ex.Message
            });
        }
    }

    private async Task<ApplicationUser?> FindAdminUserAsync(string identifier)
    {
        if (string.IsNullOrWhiteSpace(identifier)) return null;

        var clean = identifier.Trim();
        var adminUsers = await _userManager.GetUsersInRoleAsync("Admin");

        // 1. Check if matches any user in Admin role by Email, UserName, NormalizedEmail, NormalizedUserName
        var matchedAdmin = adminUsers.FirstOrDefault(u =>
            string.Equals(u.Email, clean, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(u.UserName, clean, StringComparison.OrdinalIgnoreCase) ||
            string.Equals(u.NormalizedEmail, clean.ToUpper(), StringComparison.OrdinalIgnoreCase) ||
            string.Equals(u.NormalizedUserName, clean.ToUpper(), StringComparison.OrdinalIgnoreCase));

        if (matchedAdmin != null) return matchedAdmin;

        // 2. Shorthand "admin" or "admin@example.com" returns the Admin role account
        if (clean.Equals("admin", StringComparison.OrdinalIgnoreCase) ||
            clean.Equals("admin@example.com", StringComparison.OrdinalIgnoreCase))
        {
            if (adminUsers.Count > 0) return adminUsers.First();
            return await _userManager.FindByNameAsync("admin") ?? await _userManager.FindByEmailAsync("admin@example.com");
        }

        // 3. Fallback to standard lookup
        if (clean.Contains("@"))
        {
            return await _userManager.FindByEmailAsync(clean);
        }
        return await _userManager.FindByNameAsync(clean);
    }

    private string GenerateAdminJwtToken(string userId, string email, string role, DateTime expiresAt)
    {
        var jwtSettings = _config.GetSection("Jwt");
        var secret = jwtSettings["Secret"] ?? jwtSettings["Key"] ?? "SuperSecretKeyForJobAgentApplicationSystem2026!#$AutoJobAgentLTS";

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Email, email),
            new Claim(ClaimTypes.Role, role)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: jwtSettings["Issuer"] ?? "AutoJobAgentAPI",
            audience: jwtSettings["Audience"] ?? "AutoJobAgentClient",
            claims: claims,
            expires: expiresAt,
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
