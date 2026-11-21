using System.Net;
using System.Threading.Tasks;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers;

[AllowAnonymous]
[Route("api/v1/branding")]
[ApiController]
public class BrandingController : ControllerBase
{
    private readonly IBrandingService _brandingService;

    public BrandingController(IBrandingService brandingService)
    {
        _brandingService = brandingService;
    }

    /// <summary>
    /// Get dynamic website branding, logo, favicon, and identity metadata
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetBranding()
    {
        var settings = await _brandingService.GetBrandingSettingsAsync();
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Branding settings retrieved successfully",
            data = settings
        });
    }
}

