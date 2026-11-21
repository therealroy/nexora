using System.Text.Json;
using AutoJobAgent.Application.DTOs.Support;
using AutoJobAgent.Application.Interfaces;
using AutoJobAgent.Domain.Entities;
using AutoJobAgent.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Serilog;

namespace AutoJobAgent.Infrastructure.Services;

public class SupportTicketService : ISupportTicketService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;

    public SupportTicketService(ApplicationDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<List<SupportCategoryDto>> GetCategoriesAsync(CancellationToken ct = default)
    {
        return await _db.SupportCategories
            .Where(c => c.IsActive)
            .OrderBy(c => c.DisplayOrder)
            .Select(c => new SupportCategoryDto
            {
                Id = c.Id,
                Name = c.Name,
                Slug = c.Slug,
                Description = c.Description,
                IconName = c.IconName,
                DisplayOrder = c.DisplayOrder,
                IsActive = c.IsActive
            })
            .ToListAsync(ct);
    }

    public async Task<List<SupportTicketDto>> GetUserTicketsAsync(string userId, CancellationToken ct = default)
    {
        var tickets = await _db.SupportTickets
            .Include(t => t.Category)
            .Include(t => t.Messages)
            .Where(t => t.UserId == userId)
            .OrderByDescending(t => t.LastRepliedAt)
            .ToListAsync(ct);

        return tickets.Select(t => MapToDto(t, false)).ToList();
    }

    public async Task<SupportTicketDto?> GetUserTicketByIdAsync(string userId, Guid id, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets
            .Include(t => t.Category)
            .Include(t => t.Messages.OrderBy(m => m.CreatedAt))
            .FirstOrDefaultAsync(t => t.Id == id && t.UserId == userId, ct);

        if (ticket == null) return null;

        // Mark read for user
        if (ticket.UnreadForUser)
        {
            ticket.UnreadForUser = false;
            foreach (var m in ticket.Messages.Where(m => !m.IsRead && m.SenderRole != "User"))
            {
                m.IsRead = true;
            }
            await _db.SaveChangesAsync(ct);
        }

        return MapToDto(ticket, false);
    }

    public async Task<SupportTicketDto> CreateTicketAsync(
        string userId,
        string userEmail,
        string userName,
        CreateSupportTicketRequest request,
        CancellationToken ct = default)
    {
        var ticketCode = $"TICK-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..18].ToUpper();

        var categoryName = request.CategoryName;
        if (request.CategoryId.HasValue)
        {
            var cat = await _db.SupportCategories.FirstOrDefaultAsync(c => c.Id == request.CategoryId.Value, ct);
            if (cat != null) categoryName = cat.Name;
        }

        var ticket = new SupportTicket
        {
            TicketId = ticketCode,
            UserId = userId,
            UserEmail = userEmail,
            UserName = string.IsNullOrWhiteSpace(userName) ? "User" : userName,
            Subject = request.Subject,
            CategoryId = request.CategoryId,
            CategoryName = categoryName,
            Priority = string.IsNullOrWhiteSpace(request.Priority) ? "Medium" : request.Priority,
            Status = "Open",
            LastRepliedAt = DateTime.UtcNow,
            LastRepliedByRole = "User",
            UnreadForUser = false,
            UnreadForAdmin = true,
            CreatedAt = DateTime.UtcNow
        };

        var attachmentsJson = request.Attachments != null && request.Attachments.Any()
            ? JsonSerializer.Serialize(request.Attachments)
            : null;

        ticket.Messages.Add(new SupportMessage
        {
            SenderId = userId,
            SenderName = ticket.UserName,
            SenderEmail = userEmail,
            SenderRole = "User",
            Message = request.Message,
            AttachmentsJson = attachmentsJson,
            CreatedAt = DateTime.UtcNow,
            IsRead = true
        });

        _db.SupportTickets.Add(ticket);

        // Add User Notification
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == userId, ct);
        if (profile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = profile.Id,
                Title = "Support Ticket Created",
                Message = $"Your ticket {ticketCode} - '{request.Subject}' has been submitted. Our support team will respond shortly.",
                Type = Domain.Enums.NotificationType.ActionRequired,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(ct);

        return MapToDto(ticket, false);
    }

    public async Task<SupportMessageDto> SendUserMessageAsync(
        string userId,
        string userName,
        string userEmail,
        Guid ticketId,
        SendTicketMessageRequest request,
        CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId && t.UserId == userId, ct)
            ?? throw new KeyNotFoundException("Ticket not found or unauthorized.");

        if (ticket.Status == "Closed")
        {
            throw new InvalidOperationException("Cannot send message to a closed ticket. Please reopen it first.");
        }

        var attachmentsJson = request.Attachments != null && request.Attachments.Any()
            ? JsonSerializer.Serialize(request.Attachments)
            : null;

        var message = new SupportMessage
        {
            TicketId = ticket.Id,
            SenderId = userId,
            SenderName = string.IsNullOrWhiteSpace(userName) ? ticket.UserName : userName,
            SenderEmail = userEmail,
            SenderRole = "User",
            Message = request.Message,
            AttachmentsJson = attachmentsJson,
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _db.SupportMessages.Add(message);

        // Update Ticket State
        ticket.LastRepliedAt = DateTime.UtcNow;
        ticket.LastRepliedByRole = "User";
        ticket.UnreadForAdmin = true;
        ticket.UnreadForUser = false;
        ticket.UpdatedAt = DateTime.UtcNow;

        if (ticket.Status == "Waiting for User" || ticket.Status == "Resolved")
        {
            ticket.Status = "In Progress";
        }

        await _db.SaveChangesAsync(ct);

        return MapMessageToDto(message);
    }

    public async Task<bool> ReopenUserTicketAsync(string userId, Guid ticketId, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId && t.UserId == userId, ct);
        if (ticket == null) return false;

        ticket.Status = "Open";
        ticket.ClosedAt = null;
        ticket.ResolvedAt = null;
        ticket.UnreadForAdmin = true;
        ticket.UpdatedAt = DateTime.UtcNow;

        ticket.Messages.Add(new SupportMessage
        {
            SenderId = userId,
            SenderName = ticket.UserName,
            SenderEmail = ticket.UserEmail,
            SenderRole = "User",
            Message = "User has reopened this support ticket.",
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        });

        await _db.SaveChangesAsync(ct);
        return true;
    }

    // Admin Methods
    public async Task<SupportDashboardStatsDto> GetAdminStatsAsync(CancellationToken ct = default)
    {
        var total = await _db.SupportTickets.CountAsync(ct);
        var open = await _db.SupportTickets.CountAsync(t => t.Status == "Open", ct);
        var inProgress = await _db.SupportTickets.CountAsync(t => t.Status == "In Progress", ct);
        var waiting = await _db.SupportTickets.CountAsync(t => t.Status == "Waiting for User", ct);
        var resolved = await _db.SupportTickets.CountAsync(t => t.Status == "Resolved", ct);
        var closed = await _db.SupportTickets.CountAsync(t => t.Status == "Closed", ct);

        return new SupportDashboardStatsDto
        {
            TotalTickets = total,
            OpenTickets = open,
            InProgressTickets = inProgress,
            WaitingForUserTickets = waiting,
            ResolvedTickets = resolved,
            ClosedTickets = closed
        };
    }

    public async Task<List<SupportTicketDto>> GetAdminTicketsAsync(
        string? status = null,
        string? category = null,
        string? priority = null,
        string? search = null,
        CancellationToken ct = default)
    {
        var query = _db.SupportTickets
            .Include(t => t.Category)
            .Include(t => t.Messages)
            .Include(t => t.InternalNotes)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
        {
            query = query.Where(t => t.Status.ToLower() == status.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(category) && category.ToLower() != "all")
        {
            query = query.Where(t => t.CategoryName.ToLower() == category.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(priority) && priority.ToLower() != "all")
        {
            query = query.Where(t => t.Priority.ToLower() == priority.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(t => t.TicketId.ToLower().Contains(s) ||
                                     t.Subject.ToLower().Contains(s) ||
                                     t.UserName.ToLower().Contains(s) ||
                                     t.UserEmail.ToLower().Contains(s));
        }

        var list = await query
            .OrderByDescending(t => t.UnreadForAdmin)
            .ThenByDescending(t => t.LastRepliedAt)
            .ToListAsync(ct);

        return list.Select(t => MapToDto(t, true)).ToList();
    }

    public async Task<SupportTicketDto?> GetAdminTicketByIdAsync(Guid id, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets
            .Include(t => t.Category)
            .Include(t => t.Messages.OrderBy(m => m.CreatedAt))
            .Include(t => t.InternalNotes.OrderByDescending(n => n.CreatedAt))
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        if (ticket == null) return null;

        // Mark read for admin
        if (ticket.UnreadForAdmin)
        {
            ticket.UnreadForAdmin = false;
            foreach (var m in ticket.Messages.Where(m => !m.IsRead && m.SenderRole == "User"))
            {
                m.IsRead = true;
            }
            await _db.SaveChangesAsync(ct);
        }

        return MapToDto(ticket, true);
    }

    public async Task<SupportMessageDto> SendAdminReplyAsync(
        string staffUserId,
        string staffName,
        string staffEmail,
        Guid ticketId,
        SendTicketMessageRequest request,
        CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct)
            ?? throw new KeyNotFoundException("Ticket not found.");

        var attachmentsJson = request.Attachments != null && request.Attachments.Any()
            ? JsonSerializer.Serialize(request.Attachments)
            : null;

        var message = new SupportMessage
        {
            TicketId = ticket.Id,
            SenderId = staffUserId,
            SenderName = string.IsNullOrWhiteSpace(staffName) ? "AutoJobAgent Support" : staffName,
            SenderEmail = staffEmail,
            SenderRole = "Admin",
            Message = request.Message,
            AttachmentsJson = attachmentsJson,
            CreatedAt = DateTime.UtcNow,
            IsRead = false
        };

        _db.SupportMessages.Add(message);

        // Update ticket
        ticket.Status = "Waiting for User";
        ticket.LastRepliedAt = DateTime.UtcNow;
        ticket.LastRepliedByRole = "Admin";
        ticket.UnreadForUser = true;
        ticket.UnreadForAdmin = false;
        ticket.UpdatedAt = DateTime.UtcNow;

        // Send User Notification
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == ticket.UserId, ct);
        if (profile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = profile.Id,
                Title = $"Support Reply on {ticket.TicketId}",
                Message = $"Support staff replied to '{ticket.Subject}': {Truncate(request.Message, 80)}",
                Type = Domain.Enums.NotificationType.ActionRequired,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(ct);

        return MapMessageToDto(message);
    }

    public async Task<SupportInternalNoteDto> AddInternalNoteAsync(
        string staffUserId,
        string staffName,
        Guid ticketId,
        AddInternalNoteRequest request,
        CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct)
            ?? throw new KeyNotFoundException("Ticket not found.");

        var note = new SupportInternalNote
        {
            TicketId = ticket.Id,
            StaffUserId = staffUserId,
            StaffName = string.IsNullOrWhiteSpace(staffName) ? "Staff Member" : staffName,
            NoteText = request.NoteText,
            CreatedAt = DateTime.UtcNow
        };

        _db.SupportInternalNotes.Add(note);
        ticket.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return new SupportInternalNoteDto
        {
            Id = note.Id,
            TicketId = note.TicketId,
            StaffUserId = note.StaffUserId,
            StaffName = note.StaffName,
            NoteText = note.NoteText,
            CreatedAt = note.CreatedAt
        };
    }

    public async Task<bool> UpdateTicketStatusAsync(Guid ticketId, string status, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct);
        if (ticket == null) return false;

        ticket.Status = status;
        ticket.UpdatedAt = DateTime.UtcNow;

        if (status.Equals("Resolved", StringComparison.OrdinalIgnoreCase))
        {
            ticket.ResolvedAt = DateTime.UtcNow;
        }
        else if (status.Equals("Closed", StringComparison.OrdinalIgnoreCase))
        {
            ticket.ClosedAt = DateTime.UtcNow;
        }

        // Notify user
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(u => u.UserId == ticket.UserId, ct);
        if (profile != null)
        {
            _db.Notifications.Add(new Notification
            {
                UserProfileId = profile.Id,
                Title = $"Ticket {ticket.TicketId} Status Updated",
                Message = $"Your support ticket '{ticket.Subject}' is now marked as {status}.",
                Type = Domain.Enums.NotificationType.ActionRequired,
                IsRead = false
            });
        }

        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> UpdateTicketPriorityAsync(Guid ticketId, string priority, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct);
        if (ticket == null) return false;

        ticket.Priority = priority;
        ticket.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<bool> AssignTicketAsync(Guid ticketId, AssignTicketRequest request, CancellationToken ct = default)
    {
        var ticket = await _db.SupportTickets.FirstOrDefaultAsync(t => t.Id == ticketId, ct);
        if (ticket == null) return false;

        ticket.AssignedToUserId = request.StaffUserId;
        ticket.AssignedToName = request.StaffName;
        ticket.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<List<SupportSettingDto>> GetSettingsAsync(CancellationToken ct = default)
    {
        return await _db.SupportSettings
            .Select(s => new SupportSettingDto
            {
                Key = s.Key,
                Value = s.Value,
                Description = s.Description
            })
            .ToListAsync(ct);
    }

    public async Task<bool> UpdateSettingAsync(string key, string value, CancellationToken ct = default)
    {
        var setting = await _db.SupportSettings.FirstOrDefaultAsync(s => s.Key == key, ct);
        if (setting == null)
        {
            _db.SupportSettings.Add(new SupportSetting { Key = key, Value = value });
        }
        else
        {
            setting.Value = value;
            setting.UpdatedAt = DateTime.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<SupportCategoryDto> CreateCategoryAsync(UpsertSupportCategoryRequest request, CancellationToken ct = default)
    {
        var cat = new SupportCategory
        {
            Name = request.Name,
            Slug = string.IsNullOrWhiteSpace(request.Slug) ? request.Name.ToLower().Replace(" ", "-") : request.Slug.ToLower(),
            Description = request.Description,
            IconName = request.IconName,
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive
        };
        _db.SupportCategories.Add(cat);
        await _db.SaveChangesAsync(ct);
        return new SupportCategoryDto
        {
            Id = cat.Id,
            Name = cat.Name,
            Slug = cat.Slug,
            Description = cat.Description,
            IconName = cat.IconName,
            DisplayOrder = cat.DisplayOrder,
            IsActive = cat.IsActive
        };
    }

    public async Task<SupportCategoryDto> UpdateCategoryAsync(Guid id, UpsertSupportCategoryRequest request, CancellationToken ct = default)
    {
        var cat = await _db.SupportCategories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new KeyNotFoundException("Category not found.");

        cat.Name = request.Name;
        cat.Slug = string.IsNullOrWhiteSpace(request.Slug) ? request.Name.ToLower().Replace(" ", "-") : request.Slug.ToLower();
        cat.Description = request.Description;
        cat.IconName = request.IconName;
        cat.DisplayOrder = request.DisplayOrder;
        cat.IsActive = request.IsActive;
        cat.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return new SupportCategoryDto
        {
            Id = cat.Id,
            Name = cat.Name,
            Slug = cat.Slug,
            Description = cat.Description,
            IconName = cat.IconName,
            DisplayOrder = cat.DisplayOrder,
            IsActive = cat.IsActive
        };
    }

    public async Task<bool> DeleteCategoryAsync(Guid id, CancellationToken ct = default)
    {
        var cat = await _db.SupportCategories.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (cat == null) return false;
        _db.SupportCategories.Remove(cat);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    private static SupportTicketDto MapToDto(SupportTicket t, bool includeInternalNotes)
    {
        return new SupportTicketDto
        {
            Id = t.Id,
            TicketId = t.TicketId,
            UserId = t.UserId,
            UserEmail = t.UserEmail,
            UserName = t.UserName,
            Subject = t.Subject,
            CategoryId = t.CategoryId,
            CategoryName = t.Category?.Name ?? t.CategoryName,
            Priority = t.Priority,
            Status = t.Status,
            AssignedToUserId = t.AssignedToUserId,
            AssignedToName = t.AssignedToName,
            LastRepliedAt = t.LastRepliedAt,
            LastRepliedByRole = t.LastRepliedByRole,
            UnreadForUser = t.UnreadForUser,
            UnreadForAdmin = t.UnreadForAdmin,
            CreatedAt = t.CreatedAt,
            UpdatedAt = t.UpdatedAt,
            ResolvedAt = t.ResolvedAt,
            ClosedAt = t.ClosedAt,
            MessageCount = t.Messages?.Count ?? 0,
            Messages = t.Messages?.OrderBy(m => m.CreatedAt).Select(MapMessageToDto).ToList() ?? new List<SupportMessageDto>(),
            InternalNotes = includeInternalNotes && t.InternalNotes != null
                ? t.InternalNotes.OrderByDescending(n => n.CreatedAt).Select(n => new SupportInternalNoteDto
                {
                    Id = n.Id,
                    TicketId = n.TicketId,
                    StaffUserId = n.StaffUserId,
                    StaffName = n.StaffName,
                    NoteText = n.NoteText,
                    CreatedAt = n.CreatedAt
                }).ToList()
                : new List<SupportInternalNoteDto>()
        };
    }

    private static SupportMessageDto MapMessageToDto(SupportMessage m)
    {
        List<SupportAttachmentDto> attachments = new();
        if (!string.IsNullOrEmpty(m.AttachmentsJson))
        {
            try
            {
                attachments = JsonSerializer.Deserialize<List<SupportAttachmentDto>>(m.AttachmentsJson) ?? new();
            }
            catch
            {
                // fallback
            }
        }

        return new SupportMessageDto
        {
            Id = m.Id,
            TicketId = m.TicketId,
            SenderId = m.SenderId,
            SenderName = m.SenderName,
            SenderEmail = m.SenderEmail,
            SenderRole = m.SenderRole,
            Message = m.Message,
            Attachments = attachments,
            CreatedAt = m.CreatedAt,
            IsRead = m.IsRead
        };
    }

    private static string Truncate(string text, int length)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        return text.Length <= length ? text : text[..length] + "...";
    }
}

