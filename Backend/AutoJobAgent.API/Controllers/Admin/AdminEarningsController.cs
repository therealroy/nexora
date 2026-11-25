using System.Net;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AutoJobAgent.API.Controllers.Admin;

[Authorize]
[Route("api/v1/admin/earnings")]
[ApiController]
public class AdminEarningsController : ControllerBase
{
    private readonly IEarningService _earningService;

    public AdminEarningsController(IEarningService earningService)
    {
        _earningService = earningService;
    }

    /// <summary>
    /// Get dynamic revenue and earnings summary across all modules
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary()
    {
        var summary = await _earningService.GetEarningSummaryAsync();
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Earnings summary retrieved successfully",
            data = summary
        });
    }

    /// <summary>
    /// Get list of all transactions across projects, preparation notes, and interviews with user names
    /// </summary>
    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactions([FromQuery] AdminTransactionQuery query)
    {
        var result = await _earningService.GetTransactionsAsync(query);
        return Ok(new
        {
            status = HttpStatusCode.OK,
            message = "Transactions retrieved successfully",
            data = result
        });
    }

    /// <summary>
    /// Export filtered transactions to CSV
    /// </summary>
    [HttpGet("export-csv")]
    public async Task<IActionResult> ExportCsv([FromQuery] AdminTransactionQuery query)
    {
        var bytes = await _earningService.ExportTransactionsCsvAsync(query);
        var fileName = $"nexora_earnings_ledger_{System.DateTime.UtcNow:yyyyMMdd_HHmm}.csv";
        return File(bytes, "text/csv", fileName);
    }
}

