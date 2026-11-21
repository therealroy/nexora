using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Branding;
using Microsoft.AspNetCore.Http;

namespace AutoJobAgent.Application.Interfaces;

public interface IBrandingService
{
    Task<BrandingSettingsDto> GetBrandingSettingsAsync();
    Task<bool> SaveBrandingSettingsAsync(BrandingSettingsDto settings);
    Task<string> UploadBrandingAssetAsync(IFormFile file, string assetType);
    Task<bool> ResetToDefaultsAsync();
}

