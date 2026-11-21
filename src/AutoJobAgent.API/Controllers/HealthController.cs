using AutoJobAgent.Application.Common;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers;

[ApiController]
[Route("api/v1/health")]
[Produces("application/json")]
public class HealthController : ControllerBase
{
    private readonly ApplicationDbContext _dbContext;
    private readonly ILogger<HealthController> _logger;

    public HealthController(ApplicationDbContext dbContext, ILogger<HealthController> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    /// <summary>
    /// Health Check endpoint verifying Web API status and SQL Server database connectivity
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<HealthCheckStatusDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<HealthCheckStatusDto>), StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> CheckHealth(CancellationToken ct)
    {
        bool dbConnected = false;
        string dbProvider = _dbContext.Database.ProviderName ?? "Unknown";

        try
        {
            dbConnected = await _dbContext.Database.CanConnectAsync(ct);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Health check database connection test failed.");
        }

        var healthDto = new HealthCheckStatusDto(
            Status: dbConnected ? "Healthy" : "Degraded",
            DatabaseProvider: dbProvider,
            DatabaseConnected: dbConnected,
            Timestamp: DateTime.UtcNow
        );

        if (!dbConnected)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, ApiResponse<HealthCheckStatusDto>.FailureResponse("Database connection unavailable.", statusCode: 503));
        }

        return Ok(ApiResponse<HealthCheckStatusDto>.SuccessResponse(healthDto, "Service and Database are operational."));
    }
}

public record HealthCheckStatusDto(
    string Status,
    string DatabaseProvider,
    bool DatabaseConnected,
    DateTime Timestamp
);
