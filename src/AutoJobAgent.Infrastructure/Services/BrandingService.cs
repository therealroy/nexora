using System;
using System.IO;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Branding;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Hosting;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class BrandingService : IBrandingService
{
    private readonly IHostEnvironment _env;
    private readonly string _settingsFilePath;
    private readonly string _uploadDirectory;
    private static readonly SemaphoreSlim _fileLock = new(1, 1);

    public BrandingService(IHostEnvironment env)
    {
        _env = env;
        _settingsFilePath = Path.Combine(env.ContentRootPath, "branding-settings.json");
        _uploadDirectory = Path.Combine(env.ContentRootPath, "wwwroot", "uploads", "branding");
    }

    public async Task<BrandingSettingsDto> GetBrandingSettingsAsync()
    {
        await _fileLock.WaitAsync();
        try
        {
            if (File.Exists(_settingsFilePath))
            {
                var json = await File.ReadAllTextAsync(_settingsFilePath);
                var settings = JsonSerializer.Deserialize<BrandingSettingsDto>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (settings != null) return settings;
            }

            var defaultSettings = new BrandingSettingsDto();
            var serialized = JsonSerializer.Serialize(defaultSettings, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_settingsFilePath, serialized);
            return defaultSettings;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to read branding-settings.json, falling back to defaults.");
            return new BrandingSettingsDto();
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<bool> SaveBrandingSettingsAsync(BrandingSettingsDto settings)
    {
        await _fileLock.WaitAsync();
        try
        {
            settings.LastUpdatedUtc = DateTime.UtcNow;
            var json = JsonSerializer.Serialize(settings, new JsonSerializerOptions { WriteIndented = true });
            await File.WriteAllTextAsync(_settingsFilePath, json);
            return true;
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to save branding-settings.json.");
            return false;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<string> UploadBrandingAssetAsync(IFormFile file, string assetType)
    {
        if (file == null || file.Length == 0)
            throw new ArgumentException("Uploaded file is empty.");

        var allowedExtensions = new[] { ".png", ".jpg", ".jpeg", ".svg", ".ico", ".webp" };
        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();

        if (Array.IndexOf(allowedExtensions, ext) < 0)
            throw new InvalidOperationException($"Invalid file extension '{ext}'. Allowed: png, jpg, jpeg, svg, ico, webp.");

        if (file.Length > 5 * 1024 * 1024)
            throw new InvalidOperationException("File size must not exceed 5 MB.");

        if (!Directory.Exists(_uploadDirectory))
        {
            Directory.CreateDirectory(_uploadDirectory);
        }

        var safeType = string.IsNullOrWhiteSpace(assetType) ? "asset" : assetType.ToLowerInvariant();
        var fileName = $"{safeType}_{DateTime.UtcNow:yyyyMMddHHmmss}_{Guid.NewGuid().ToString("N")[..6]}{ext}";
        var physicalPath = Path.Combine(_uploadDirectory, fileName);

        await using (var stream = new FileStream(physicalPath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Return relative path accessible via static files
        return $"/uploads/branding/{fileName}";
    }

    public async Task<bool> ResetToDefaultsAsync()
    {
        var defaults = new BrandingSettingsDto();
        return await SaveBrandingSettingsAsync(defaults);
    }
}

