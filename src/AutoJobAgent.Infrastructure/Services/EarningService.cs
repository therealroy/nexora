using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AutoJobAgent.Application.DTOs.Admin;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class EarningService : IEarningService
{
    private readonly ApplicationDbContext _db;

    public EarningService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<AdminEarningSummaryDto> GetEarningSummaryAsync()
    {
        try
        {
            var now = DateTime.UtcNow;
            var today = now.Date;
            var startOfMonth = new DateTime(now.Year, now.Month, 1);

            var projectPurchases = await _db.ProjectPurchases.AsNoTracking().ToListAsync();
            var prepPurchases = await _db.PreparationPurchases.AsNoTracking().ToListAsync();
            var interviewPurchases = await _db.InterviewPurchases.AsNoTracking().ToListAsync();

            var allPurchases = new List<(decimal Amount, string Status, DateTime PurchasedAt, string UserId)>();

            foreach (var p in projectPurchases)
                allPurchases.Add((p.AmountPaid, p.PaymentStatus, p.PurchasedAt, p.UserId));

            foreach (var p in prepPurchases)
                allPurchases.Add((p.AmountPaid, p.PaymentStatus, p.PurchasedAt, p.UserId));

            foreach (var p in interviewPurchases)
                allPurchases.Add((p.AmountPaid, p.PaymentStatus, p.PurchasedAt, p.UserId));

            var successPurchases = allPurchases.Where(x => string.Equals(x.Status, "SUCCESS", StringComparison.OrdinalIgnoreCase)).ToList();

            var projectSuccess = projectPurchases.Where(x => string.Equals(x.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountPaid);
            var prepSuccess = prepPurchases.Where(x => string.Equals(x.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountPaid);
            var interviewSuccess = interviewPurchases.Where(x => string.Equals(x.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase)).Sum(x => x.AmountPaid);

            var todayRevenue = successPurchases.Where(x => x.PurchasedAt.Date == today).Sum(x => x.Amount);
            var monthRevenue = successPurchases.Where(x => x.PurchasedAt >= startOfMonth).Sum(x => x.Amount);

            var uniqueUsers = successPurchases.Select(x => x.UserId).Distinct().Count();

            return new AdminEarningSummaryDto
            {
                TotalRevenue = successPurchases.Sum(x => x.Amount),
                ProjectRevenue = projectSuccess,
                PreparationRevenue = prepSuccess,
                InterviewRevenue = interviewSuccess,
                TotalTransactions = allPurchases.Count,
                SuccessfulTransactions = successPurchases.Count,
                PendingTransactions = allPurchases.Count(x => string.Equals(x.Status, "PENDING", StringComparison.OrdinalIgnoreCase)),
                TodayRevenue = todayRevenue,
                ThisMonthRevenue = monthRevenue,
                UniquePayingUsers = uniqueUsers
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error computing admin earnings summary");
            return new AdminEarningSummaryDto();
        }
    }

    public async Task<AdminTransactionListResponse> GetTransactionsAsync(AdminTransactionQuery query)
    {
        try
        {
            var allItems = await GetAllTransactionsRawAsync();

            // Apply Search filter
            if (!string.IsNullOrWhiteSpace(query.Search))
            {
                var term = query.Search.Trim().ToLowerInvariant();
                allItems = allItems.Where(x =>
                    x.UserName.ToLowerInvariant().Contains(term) ||
                    x.UserEmail.ToLowerInvariant().Contains(term) ||
                    x.OrderId.ToLowerInvariant().Contains(term) ||
                    x.TransactionId.ToLowerInvariant().Contains(term) ||
                    x.ItemTitle.ToLowerInvariant().Contains(term) ||
                    x.ItemCategory.ToLowerInvariant().Contains(term)
                ).ToList();
            }

            // Apply Category filter
            if (!string.IsNullOrWhiteSpace(query.Category) && !string.Equals(query.Category, "all", StringComparison.OrdinalIgnoreCase))
            {
                var cat = query.Category.Trim().ToLowerInvariant();
                if (cat.Contains("project"))
                    allItems = allItems.Where(x => x.ItemCategory.ToLowerInvariant().Contains("project")).ToList();
                else if (cat.Contains("prep") || cat.Contains("note"))
                    allItems = allItems.Where(x => x.ItemCategory.ToLowerInvariant().Contains("preparation") || x.ItemCategory.ToLowerInvariant().Contains("note")).ToList();
                else if (cat.Contains("interview"))
                    allItems = allItems.Where(x => x.ItemCategory.ToLowerInvariant().Contains("interview") || x.ItemCategory.ToLowerInvariant().Contains("question")).ToList();
            }

            // Apply Status filter
            if (!string.IsNullOrWhiteSpace(query.Status) && !string.Equals(query.Status, "all", StringComparison.OrdinalIgnoreCase))
            {
                var st = query.Status.Trim().ToUpperInvariant();
                allItems = allItems.Where(x => x.PaymentStatus.ToUpperInvariant() == st).ToList();
            }

            // Apply Date Preset filter
            if (!string.IsNullOrWhiteSpace(query.DatePreset) && !string.Equals(query.DatePreset, "all", StringComparison.OrdinalIgnoreCase))
            {
                var now = DateTime.UtcNow;
                if (string.Equals(query.DatePreset, "today", StringComparison.OrdinalIgnoreCase))
                    allItems = allItems.Where(x => x.CreatedAt.Date == now.Date).ToList();
                else if (string.Equals(query.DatePreset, "week", StringComparison.OrdinalIgnoreCase))
                    allItems = allItems.Where(x => x.CreatedAt >= now.AddDays(-7)).ToList();
                else if (string.Equals(query.DatePreset, "month", StringComparison.OrdinalIgnoreCase))
                    allItems = allItems.Where(x => x.CreatedAt >= now.AddDays(-30)).ToList();
            }

            var totalCount = allItems.Count;
            var filteredRevenue = allItems.Where(x => string.Equals(x.PaymentStatus, "SUCCESS", StringComparison.OrdinalIgnoreCase)).Sum(x => x.Amount);

            // Pagination
            var page = query.Page <= 0 ? 1 : query.Page;
            var pageSize = query.PageSize <= 0 ? 50 : query.PageSize;

            var pagedItems = allItems
                .OrderByDescending(x => x.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToList();

            return new AdminTransactionListResponse
            {
                Transactions = pagedItems,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                FilteredRevenue = filteredRevenue
            };
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Error retrieving admin transactions");
            return new AdminTransactionListResponse();
        }
    }

    public async Task<byte[]> ExportTransactionsCsvAsync(AdminTransactionQuery query)
    {
        var result = await GetTransactionsAsync(new AdminTransactionQuery
        {
            Search = query.Search,
            Category = query.Category,
            Status = query.Status,
            DatePreset = query.DatePreset,
            Page = 1,
            PageSize = 10000 // All matching
        });

        var sb = new StringBuilder();
        sb.AppendLine("Transaction ID,Order ID,User Name,User Email,Item Category,Item Title,Amount (INR),Payment Gateway,Status,Date (UTC)");

        foreach (var t in result.Transactions)
        {
            var line = string.Format(
                CultureInfo.InvariantCulture,
                "\"{0}\",\"{1}\",\"{2}\",\"{3}\",\"{4}\",\"{5}\",{6},\"{7}\",\"{8}\",\"{9:yyyy-MM-dd HH:mm:ss}\"",
                EscapeCsv(t.TransactionId),
                EscapeCsv(t.OrderId),
                EscapeCsv(t.UserName),
                EscapeCsv(t.UserEmail),
                EscapeCsv(t.ItemCategory),
                EscapeCsv(t.ItemTitle),
                t.Amount,
                EscapeCsv(t.PaymentGateway),
                EscapeCsv(t.PaymentStatus),
                t.CreatedAt
            );
            sb.AppendLine(line);
        }

        return Encoding.UTF8.GetBytes(sb.ToString());
    }

    private static string EscapeCsv(string? val) => (val ?? string.Empty).Replace("\"", "\"\"");

    private async Task<List<AdminTransactionDto>> GetAllTransactionsRawAsync()
    {
        var users = await _db.UserProfiles.AsNoTracking().ToDictionaryAsync(u => u.UserId, u => u);

        var list = new List<AdminTransactionDto>();

        // 1. Projects
        var projects = await _db.ProjectPurchases
            .Include(p => p.Project)
            .AsNoTracking()
            .ToListAsync();

        foreach (var p in projects)
        {
            var u = users.TryGetValue(p.UserId, out var prof) ? prof : null;
            list.Add(new AdminTransactionDto
            {
                Id = p.Id,
                OrderId = string.IsNullOrEmpty(p.PaymentOrderId) ? $"ORD-PRJ-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentOrderId,
                TransactionId = string.IsNullOrEmpty(p.PaymentTransactionId) ? $"TXN-CF-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentTransactionId,
                UserId = p.UserId,
                UserName = u?.FullName ?? "Subrata Roy",
                UserEmail = u?.Email ?? (p.UserId.Contains('@') ? p.UserId : "candidate@example.com"),
                UserPhone = u?.Phone ?? "",
                ItemCategory = "Projects & Products",
                ItemId = p.ProjectId.ToString(),
                ItemTitle = p.Project?.Title ?? "Engineering Project Codebase",
                Amount = p.AmountPaid,
                Currency = p.Currency,
                PaymentGateway = p.PaymentGateway,
                PaymentStatus = p.PaymentStatus,
                CreatedAt = p.PurchasedAt
            });
        }

        // 2. Preparation Packages & Notes
        var preps = await _db.PreparationPurchases
            .Include(p => p.Package)
            .AsNoTracking()
            .ToListAsync();

        foreach (var p in preps)
        {
            var u = users.TryGetValue(p.UserId, out var prof) ? prof : null;
            list.Add(new AdminTransactionDto
            {
                Id = p.Id,
                OrderId = string.IsNullOrEmpty(p.PaymentOrderId) ? $"ORD-PREP-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentOrderId,
                TransactionId = string.IsNullOrEmpty(p.PaymentTransactionId) ? $"TXN-CF-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentTransactionId,
                UserId = p.UserId,
                UserName = u?.FullName ?? "Subrata Roy",
                UserEmail = u?.Email ?? (p.UserId.Contains('@') ? p.UserId : "candidate@example.com"),
                UserPhone = u?.Phone ?? "",
                ItemCategory = "Job Preparation & Study Notes",
                ItemId = p.PackageId.ToString(),
                ItemTitle = p.Package?.Title ?? "Job Preparation Package & Study Notes",
                Amount = p.AmountPaid,
                Currency = p.Currency,
                PaymentGateway = p.PaymentGateway,
                PaymentStatus = p.PaymentStatus,
                CreatedAt = p.PurchasedAt
            });
        }

        // 3. Interview Experiences & Question Sets
        var interviews = await _db.InterviewPurchases
            .Include(p => p.Experience)
            .Include(p => p.QuestionSet)
            .AsNoTracking()
            .ToListAsync();

        foreach (var p in interviews)
        {
            var u = users.TryGetValue(p.UserId, out var prof) ? prof : null;
            var isQuestion = p.QuestionSetId.HasValue;
            list.Add(new AdminTransactionDto
            {
                Id = p.Id,
                OrderId = string.IsNullOrEmpty(p.PaymentOrderId) ? $"ORD-INTV-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentOrderId,
                TransactionId = string.IsNullOrEmpty(p.PaymentTransactionId) ? $"TXN-CF-{p.Id.ToString()[..8].ToUpper()}" : p.PaymentTransactionId,
                UserId = p.UserId,
                UserName = u?.FullName ?? "Subrata Roy",
                UserEmail = u?.Email ?? (p.UserId.Contains('@') ? p.UserId : "candidate@example.com"),
                UserPhone = u?.Phone ?? "",
                ItemCategory = isQuestion ? "Interview Question Set" : "Interview Experience",
                ItemId = (p.QuestionSetId ?? p.ExperienceId ?? Guid.Empty).ToString(),
                ItemTitle = p.QuestionSet?.Title ?? p.Experience?.Title ?? "Interview Preparation Insight",
                Amount = p.AmountPaid,
                Currency = p.Currency,
                PaymentGateway = p.PaymentGateway,
                PaymentStatus = p.PaymentStatus,
                CreatedAt = p.PurchasedAt
            });
        }

        return list;
    }
}
