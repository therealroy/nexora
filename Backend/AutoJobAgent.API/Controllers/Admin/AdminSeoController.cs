using System.Net;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Serilog;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/seo")]
[ApiController]
public class AdminSeoController : ControllerBase
{
    private readonly ISeoService _seoService;

    public AdminSeoController(ISeoService seoService)
    {
        _seoService = seoService;
    }

    /// <summary>
    /// Get current SEO configuration settings
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetSeoSettings()
    {
        try
        {
            var settings = await _seoService.GetSeoSettingsAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "SEO settings retrieved successfully",
                data = settings
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "GetSeoSettings Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to retrieve SEO configuration",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Update and save SEO configuration
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpdateSeoSettings([FromBody] SeoSettingsDto settings)
    {
        try
        {
            var success = await _seoService.SaveSeoSettingsAsync(settings);
            if (!success)
            {
                return BadRequest(new
                {
                    status = HttpStatusCode.BadRequest,
                    message = "Failed to persist SEO settings"
                });
            }

            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "SEO settings saved successfully and sitemap refreshed",
                data = settings
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "UpdateSeoSettings Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to update SEO settings",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Run real-time SEO audit and health check
    /// </summary>
    [HttpGet("audit")]
    public async Task<IActionResult> RunSeoAudit()
    {
        try
        {
            var audit = await _seoService.RunSeoAuditAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "SEO audit completed successfully",
                data = audit
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "RunSeoAudit Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to complete SEO audit",
                error = ex.Message
            });
        }
    }

    /// <summary>
    /// Regenerate XML sitemap immediately
    /// </summary>
    [HttpPost("regenerate-sitemap")]
    public async Task<IActionResult> RegenerateSitemap()
    {
        try
        {
            var xml = await _seoService.GenerateXmlSitemapAsync();
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "XML Sitemap successfully regenerated",
                sitemapBytes = xml.Length,
                timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            Log.Error(ex, "RegenerateSitemap Error");
            return StatusCode(500, new
            {
                status = HttpStatusCode.InternalServerError,
                message = "Failed to regenerate XML sitemap",
                error = ex.Message
            });
        }
    }
}

