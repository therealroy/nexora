using System.Net;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Branding;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/branding")]
[ApiController]
public class AdminBrandingController : ControllerBase
{
    private readonly IBrandingService _brandingService;

    public AdminBrandingController(IBrandingService brandingService)
    {
        _brandingService = brandingService;
    }

    /// <summary>
    /// Get current website branding and logo configuration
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

    /// <summary>
    /// Update website name, tagline, logo, favicon, and copyright
    /// </summary>
    [HttpPut]
    public async Task<IActionResult> UpdateBranding([FromBody] BrandingSettingsDto request)
    {
        if (request == null)
            return BadRequest(new { message = "Invalid branding payload" });

        var success = await _brandingService.SaveBrandingSettingsAsync(request);
        if (!success)
            return StatusCode(500, new { message = "Failed to update branding settings" });

        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Website branding updated successfully",
            data = request
        });
    }

    /// <summary>
    /// Upload custom logo or favicon file
    /// </summary>
    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadAsset([FromForm] BrandingAssetUploadRequest request)
    {
        try
        {
            if (request?.File == null || request.File.Length == 0)
                return BadRequest(new { message = "No file provided for upload." });

            var assetType = string.IsNullOrWhiteSpace(request.AssetType) ? "logo" : request.AssetType;
            var url = await _brandingService.UploadBrandingAssetAsync(request.File, assetType);
            return Ok(new
            {
                status = HttpStatusCode.OK,
                message = "File uploaded successfully",
                data = new { url, assetType }
            });
        }
        catch (System.Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    /// <summary>
    /// Reset website branding to default configuration
    /// </summary>
    [HttpPost("reset")]
    public async Task<IActionResult> ResetDefaults()
    {
        var success = await _brandingService.ResetToDefaultsAsync();
        var defaults = await _brandingService.GetBrandingSettingsAsync();
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Branding reset to default configuration",
            data = defaults
        });
    }
}

public class BrandingAssetUploadRequest
{
    public IFormFile File { get; set; } = null!;
    public string AssetType { get; set; } = "logo";
}

