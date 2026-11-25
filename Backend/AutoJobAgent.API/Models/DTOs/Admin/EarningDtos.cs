using System;
using System.Collections.Generic;

namespace AutoJobAgent.Application.DTOs.Admin;

public class AdminEarningSummaryDto
{
    public decimal TotalRevenue { get; set; }
    public decimal ProjectRevenue { get; set; }
    public decimal PreparationRevenue { get; set; }
    public decimal InterviewRevenue { get; set; }
    public int TotalTransactions { get; set; }
    public int SuccessfulTransactions { get; set; }
    public int PendingTransactions { get; set; }
    public decimal TodayRevenue { get; set; }
    public decimal ThisMonthRevenue { get; set; }
    public int UniquePayingUsers { get; set; }
}

public class AdminTransactionDto
{
    public Guid Id { get; set; }
    public string OrderId { get; set; } = string.Empty;
    public string TransactionId { get; set; } = string.Empty;
    public string UserId { get; set; } = string.Empty;
    public string UserName { get; set; } = string.Empty;
    public string UserEmail { get; set; } = string.Empty;
    public string UserPhone { get; set; } = string.Empty;
    
    // Category: "Projects & Products", "Job Preparation & Notes", "Interview Experience", "Question Set"
    public string ItemCategory { get; set; } = string.Empty;
    public string ItemId { get; set; } = string.Empty;
    public string ItemTitle { get; set; } = string.Empty;
    
    public decimal Amount { get; set; }
    public string Currency { get; set; } = "INR";
    public string PaymentGateway { get; set; } = "Cashfree";
    public string PaymentStatus { get; set; } = "SUCCESS";
    public DateTime CreatedAt { get; set; }
}

public class AdminTransactionQuery
{
    public string? Search { get; set; }
    public string? Category { get; set; }
    public string? Status { get; set; }
    public string? DatePreset { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 50;
}

public class AdminTransactionListResponse
{
    public List<AdminTransactionDto> Transactions { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public decimal FilteredRevenue { get; set; }
}

