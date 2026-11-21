using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Admin;

namespace AutoJobAgent.Application.Interfaces;

public interface IEarningService
{
    Task<AdminEarningSummaryDto> GetEarningSummaryAsync();
    Task<AdminTransactionListResponse> GetTransactionsAsync(AdminTransactionQuery query);
    Task<byte[]> ExportTransactionsCsvAsync(AdminTransactionQuery query);
}

