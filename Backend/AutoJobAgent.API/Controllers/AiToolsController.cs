using System.Net;
using System.Threading.Tasks;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers;

[AllowAnonymous]
[Route("api/v1/ai-tools")]
[ApiController]
public class AiToolsController : ControllerBase
{
    private readonly IAiToolService _aiToolService;

    public AiToolsController(IAiToolService aiToolService)
    {
        _aiToolService = aiToolService;
    }

    /// <summary>
    /// Get all active AI tools for navbar and candidate portal
    /// </summary>
    [HttpGet]
    public async Task<IActionResult> GetActiveTools()
    {
        var tools = await _aiToolService.GetAllToolsAsync(activeOnly: true);
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Active AI tools retrieved successfully",
            data = tools
        });
    }
}

