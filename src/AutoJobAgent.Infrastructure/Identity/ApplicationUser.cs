using Microsoft.AspNetCore.Identity;

namespace AutoJobAgent.Infrastructure.Identity;

public class ApplicationUser : IdentityUser
{
    public Guid UserProfileId { get; set; }
}
