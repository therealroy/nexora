using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;

namespace AutoJobAgent.API.Attributes;

/// <summary>
/// Thin authorization attribute built on top of ASP.NET Core JWT Bearer Authentication.
/// Used for authenticating protected APIs requiring valid JWT credentials.
/// </summary>
[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true, Inherited = true)]
public class PrivateAuthAttribute : AuthorizeAttribute
{
    public PrivateAuthAttribute()
    {
        AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme;
    }

    public PrivateAuthAttribute(string roles) : this()
    {
        Roles = roles;
    }
}
