using System;

namespace AutoJobAgent.Application.DTOs.AiTools;

public class AiToolDto
{
    public string Id { get; set; } = Guid.NewGuid().ToString("N");
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Path { get; set; } = string.Empty;
    public string Icon { get; set; } = "Sparkles";
    public string Gradient { get; set; } = "from-purple-600 to-indigo-600 text-white";
    public string? Badge { get; set; }
    public string? BadgeColor { get; set; }
    public bool IsActive { get; set; } = true;
    public int SortOrder { get; set; } = 0;
    public bool OpenInNewTab { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}

