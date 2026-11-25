using System;

namespace AutoJobAgent.Application.DTOs.Branding;

public class BrandingSettingsDto
{
    public string SiteName { get; set; } = "NEXORA AI";
    public string Tagline { get; set; } = "";
    public string ShortName { get; set; } = "NEXORA";
    public string LogoUrl { get; set; } = "";
    public string FaviconUrl { get; set; } = "/favicon.svg";
    public string AdminPanelTitle { get; set; } = "Admin Console";
    public string FooterCopyright { get; set; } = "NEXORA AI. All rights reserved to NEXORA AI and team.";
    public string SupportEmail { get; set; } = "support@nexora-ai.com";
    public string ContactPhone { get; set; } = "";
    public string PrimaryColor { get; set; } = "#0A66C2";
    public DateTime LastUpdatedUtc { get; set; } = DateTime.UtcNow;
}

