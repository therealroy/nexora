using AutoJobAgent.Application.DTOs.Admin;

namespace AutoJobAgent.Application.Interfaces;

public interface ISeoService
{
    Task<SeoSettingsDto> GetSeoSettingsAsync();
    Task<bool> SaveSeoSettingsAsync(SeoSettingsDto settings);
    Task<string> GenerateXmlSitemapAsync();
    Task<string> GetRobotsTxtAsync();
    Task<SeoAuditResultDto> RunSeoAuditAsync();
}

