using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers;

[ApiController]
[Produces("application/json")]
public abstract class BaseApiController : ControllerBase
{
    protected Guid UserProfileId
    {
        get
        {
            var claim = User.FindFirst("UserProfileId");
            if (claim != null && Guid.TryParse(claim.Value, out var profileId))
            {
                return profileId;
            }
            return Guid.Empty;
        }
    }

    protected string UserId => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
}
