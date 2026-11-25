using AutoJobAgent.Application.DTOs.Support;

namespace AutoJobAgent.Application.Interfaces;

public interface ISupportTicketService
{
    // Public / Candidate Methods
    Task<List<SupportCategoryDto>> GetCategoriesAsync(CancellationToken ct = default);
    Task<List<SupportTicketDto>> GetUserTicketsAsync(string userId, CancellationToken ct = default);
    Task<SupportTicketDto?> GetUserTicketByIdAsync(string userId, Guid id, CancellationToken ct = default);
    Task<SupportTicketDto> CreateTicketAsync(string userId, string userEmail, string userName, CreateSupportTicketRequest request, CancellationToken ct = default);
    Task<SupportMessageDto> SendUserMessageAsync(string userId, string userName, string userEmail, Guid ticketId, SendTicketMessageRequest request, CancellationToken ct = default);
    Task<bool> ReopenUserTicketAsync(string userId, Guid ticketId, CancellationToken ct = default);

    // Admin Methods
    Task<SupportDashboardStatsDto> GetAdminStatsAsync(CancellationToken ct = default);
    Task<List<SupportTicketDto>> GetAdminTicketsAsync(string? status = null, string? category = null, string? priority = null, string? search = null, CancellationToken ct = default);
    Task<SupportTicketDto?> GetAdminTicketByIdAsync(Guid id, CancellationToken ct = default);
    Task<SupportMessageDto> SendAdminReplyAsync(string staffUserId, string staffName, string staffEmail, Guid ticketId, SendTicketMessageRequest request, CancellationToken ct = default);
    Task<SupportInternalNoteDto> AddInternalNoteAsync(string staffUserId, string staffName, Guid ticketId, AddInternalNoteRequest request, CancellationToken ct = default);
    Task<bool> UpdateTicketStatusAsync(Guid ticketId, string status, CancellationToken ct = default);
    Task<bool> UpdateTicketPriorityAsync(Guid ticketId, string priority, CancellationToken ct = default);
    Task<bool> AssignTicketAsync(Guid ticketId, AssignTicketRequest request, CancellationToken ct = default);

    // Dynamic Configuration
    Task<List<SupportSettingDto>> GetSettingsAsync(CancellationToken ct = default);
    Task<bool> UpdateSettingAsync(string key, string value, CancellationToken ct = default);
    Task<SupportCategoryDto> CreateCategoryAsync(UpsertSupportCategoryRequest request, CancellationToken ct = default);
    Task<SupportCategoryDto> UpdateCategoryAsync(Guid id, UpsertSupportCategoryRequest request, CancellationToken ct = default);
    Task<bool> DeleteCategoryAsync(Guid id, CancellationToken ct = default);
}

