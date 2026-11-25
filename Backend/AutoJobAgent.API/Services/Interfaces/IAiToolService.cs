using System.Collections.Generic;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.AiTools;

namespace AutoJobAgent.Application.Interfaces;

public interface IAiToolService
{
    Task<List<AiToolDto>> GetAllToolsAsync(bool activeOnly = false);
    Task<AiToolDto?> GetToolByIdAsync(string id);
    Task<AiToolDto> CreateToolAsync(AiToolDto dto);
    Task<AiToolDto?> UpdateToolAsync(string id, AiToolDto dto);
    Task<bool> DeleteToolAsync(string id);
    Task<bool> ToggleToolStatusAsync(string id);
    Task<List<AiToolDto>> ResetDefaultToolsAsync();
}

