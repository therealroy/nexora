using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.AiTools;
using AutoJobAgent.Application.Interfaces;
using Microsoft.Extensions.Hosting;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class AiToolService : IAiToolService
{
    private readonly IHostEnvironment _env;
    private readonly string _toolsFilePath;
    private static readonly SemaphoreSlim _fileLock = new(1, 1);

    public AiToolService(IHostEnvironment env)
    {
        _env = env;
        _toolsFilePath = Path.Combine(env.ContentRootPath, "ai-tools.json");
    }

    public async Task<List<AiToolDto>> GetAllToolsAsync(bool activeOnly = false)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            if (activeOnly)
            {
                return list.Where(t => t.IsActive).OrderBy(t => t.SortOrder).ToList();
            }
            return list.OrderBy(t => t.SortOrder).ToList();
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<AiToolDto?> GetToolByIdAsync(string id)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            return list.FirstOrDefault(t => t.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<AiToolDto> CreateToolAsync(AiToolDto dto)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            if (string.IsNullOrWhiteSpace(dto.Id))
            {
                dto.Id = Guid.NewGuid().ToString("N");
            }
            dto.CreatedAt = DateTime.UtcNow;
            if (dto.SortOrder == 0 && list.Count > 0)
            {
                dto.SortOrder = list.Max(x => x.SortOrder) + 1;
            }

            list.Add(dto);
            await WriteToolsInternalAsync(list);
            return dto;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<AiToolDto?> UpdateToolAsync(string id, AiToolDto dto)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            var existing = list.FirstOrDefault(t => t.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
            if (existing == null) return null;

            existing.Name = dto.Name;
            existing.Description = dto.Description;
            existing.Path = dto.Path;
            existing.Icon = dto.Icon;
            existing.Gradient = dto.Gradient;
            existing.Badge = dto.Badge;
            existing.BadgeColor = dto.BadgeColor;
            existing.IsActive = dto.IsActive;
            existing.SortOrder = dto.SortOrder;
            existing.OpenInNewTab = dto.OpenInNewTab;
            existing.UpdatedAt = DateTime.UtcNow;

            await WriteToolsInternalAsync(list);
            return existing;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<bool> DeleteToolAsync(string id)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            var countBefore = list.Count;
            list.RemoveAll(t => t.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
            if (list.Count != countBefore)
            {
                await WriteToolsInternalAsync(list);
                return true;
            }
            return false;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<bool> ToggleToolStatusAsync(string id)
    {
        await _fileLock.WaitAsync();
        try
        {
            var list = await ReadToolsInternalAsync();
            var item = list.FirstOrDefault(t => t.Id.Equals(id, StringComparison.OrdinalIgnoreCase));
            if (item == null) return false;

            item.IsActive = !item.IsActive;
            item.UpdatedAt = DateTime.UtcNow;
            await WriteToolsInternalAsync(list);
            return true;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    public async Task<List<AiToolDto>> ResetDefaultToolsAsync()
    {
        await _fileLock.WaitAsync();
        try
        {
            var defaults = GetDefaultTools();
            await WriteToolsInternalAsync(defaults);
            return defaults;
        }
        finally
        {
            _fileLock.Release();
        }
    }

    private async Task<List<AiToolDto>> ReadToolsInternalAsync()
    {
        if (File.Exists(_toolsFilePath))
        {
            try
            {
                var json = await File.ReadAllTextAsync(_toolsFilePath);
                var list = JsonSerializer.Deserialize<List<AiToolDto>>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });
                if (list != null && list.Count > 0) return list;
            }
            catch (Exception ex)
            {
                Log.Error(ex, "Failed reading ai-tools.json, recreating defaults");
            }
        }

        var defaultTools = GetDefaultTools();
        await WriteToolsInternalAsync(defaultTools);
        return defaultTools;
    }

    private async Task WriteToolsInternalAsync(List<AiToolDto> tools)
    {
        try
        {
            var json = JsonSerializer.Serialize(tools, new JsonSerializerOptions
            {
                WriteIndented = true,
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            });
            await File.WriteAllTextAsync(_toolsFilePath, json);
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed writing to ai-tools.json");
        }
    }

    private static List<AiToolDto> GetDefaultTools()
    {
        return new List<AiToolDto>
        {
            new()
            {
                Id = "cover-letter",
                Name = "AI Cover Letter Generator",
                Description = "Role-tailored letters, tone customization & live ATS preview",
                Path = "/cover-letter",
                Icon = "FileSignature",
                Gradient = "from-fuchsia-600 to-purple-600 text-white",
                Badge = "Popular",
                BadgeColor = "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
                IsActive = true,
                SortOrder = 1
            },
            new()
            {
                Id = "salary-insights",
                Name = "Salary Insights",
                Description = "Market compensation benchmarks & AI salary negotiation",
                Path = "/salary-insights",
                Icon = "TrendingUp",
                Gradient = "from-emerald-500 to-teal-600 text-white",
                Badge = "Intelligence",
                BadgeColor = "bg-emerald-50 text-emerald-700 border-emerald-200",
                IsActive = true,
                SortOrder = 2
            },
            new()
            {
                Id = "resume-optimizer",
                Name = "Resume Optimizer",
                Description = "ATS score analysis, keyword matching & profile enhancement",
                Path = "/profile",
                Icon = "UserCheck",
                Gradient = "from-blue-600 to-indigo-600 text-white",
                IsActive = true,
                SortOrder = 3
            },
            new()
            {
                Id = "career-roadmap",
                Name = "AI Career Roadmap",
                Description = "Dynamic learning phases, skills gap analysis & job readiness",
                Path = "/career-roadmap",
                Icon = "Compass",
                Gradient = "from-indigo-600 via-purple-600 to-cyan-500 text-white",
                Badge = "New",
                BadgeColor = "bg-indigo-50 text-indigo-700 border-indigo-200",
                IsActive = true,
                SortOrder = 4
            },
            new()
            {
                Id = "recruiter-messages",
                Name = "Recruiter Message Generator",
                Description = "High-conversion LinkedIn outreach & referral pitches",
                Path = "/cover-letter?tab=recruiter",
                Icon = "Send",
                Gradient = "from-amber-500 to-rose-500 text-white",
                Badge = "Popular",
                BadgeColor = "bg-amber-50 text-amber-700 border-amber-200",
                IsActive = true,
                SortOrder = 5
            }
        };
    }
}
