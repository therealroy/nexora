export interface SupportCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  iconName: string;
  displayOrder: number;
  isActive: boolean;
}

export interface SupportAttachment {
  fileName: string;
  fileUrl: string;
  fileSize: string;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: string; // 'User' | 'Admin' | 'Support Staff'
  message: string;
  attachments: SupportAttachment[];
  createdAt: string;
  isRead: boolean;
}

export interface SupportInternalNote {
  id: string;
  ticketId: string;
  staffUserId: string;
  staffName: string;
  noteText: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketId: string;
  userId: string;
  userEmail: string;
  userName: string;
  subject: string;
  categoryId?: string;
  categoryName: string;
  priority: string; // 'Low' | 'Medium' | 'High' | 'Urgent'
  status: string; // 'Open' | 'In Progress' | 'Waiting for User' | 'Resolved' | 'Closed'
  assignedToUserId?: string;
  assignedToName?: string;
  lastRepliedAt: string;
  lastRepliedByRole: string;
  unreadForUser: boolean;
  unreadForAdmin: boolean;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  closedAt?: string;
  messageCount: number;
  messages: SupportMessage[];
  internalNotes: SupportInternalNote[];
}

export interface SupportDashboardStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  waitingForUserTickets: number;
  resolvedTickets: number;
  closedTickets: number;
}

export interface CreateSupportTicketInput {
  subject: string;
  categoryId?: string;
  categoryName: string;
  priority: string;
  message: string;
  attachments?: SupportAttachment[];
}

export interface SendTicketMessageInput {
  message: string;
  attachments?: SupportAttachment[];
}

export function normalizeSupportCategory(raw: any): SupportCategory {
  return {
    id: raw.id || raw.Id || '',
    name: raw.name || raw.Name || '',
    slug: raw.slug || raw.Slug || '',
    description: raw.description ?? raw.Description,
    iconName: raw.iconName || raw.IconName || 'HelpCircle',
    displayOrder: raw.displayOrder ?? raw.DisplayOrder ?? 0,
    isActive: raw.isActive ?? raw.IsActive ?? true,
  };
}

export function normalizeSupportAttachment(raw: any): SupportAttachment {
  return {
    fileName: raw.fileName || raw.FileName || 'attachment',
    fileUrl: raw.fileUrl || raw.FileUrl || '',
    fileSize: raw.fileSize || raw.FileSize || '1 MB',
  };
}

export function normalizeSupportMessage(raw: any): SupportMessage {
  const rawAtt = raw.attachments || raw.Attachments || [];
  return {
    id: raw.id || raw.Id || '',
    ticketId: raw.ticketId || raw.TicketId || '',
    senderId: raw.senderId || raw.SenderId || '',
    senderName: raw.senderName || raw.SenderName || 'Support',
    senderEmail: raw.senderEmail || raw.SenderEmail || '',
    senderRole: raw.senderRole || raw.SenderRole || 'User',
    message: raw.message || raw.Message || '',
    attachments: Array.isArray(rawAtt) ? rawAtt.map(normalizeSupportAttachment) : [],
    createdAt: raw.createdAt || raw.CreatedAt || new Date().toISOString(),
    isRead: raw.isRead ?? raw.IsRead ?? false,
  };
}

export function normalizeSupportInternalNote(raw: any): SupportInternalNote {
  return {
    id: raw.id || raw.Id || '',
    ticketId: raw.ticketId || raw.TicketId || '',
    staffUserId: raw.staffUserId || raw.StaffUserId || '',
    staffName: raw.staffName || raw.StaffName || 'Staff',
    noteText: raw.noteText || raw.NoteText || '',
    createdAt: raw.createdAt || raw.CreatedAt || new Date().toISOString(),
  };
}

export function normalizeSupportTicket(raw: any): SupportTicket {
  const rawMessages = raw.messages || raw.Messages || [];
  const rawNotes = raw.internalNotes || raw.InternalNotes || [];
  return {
    id: raw.id || raw.Id || '',
    ticketId: raw.ticketId || raw.TicketId || '',
    userId: raw.userId || raw.UserId || '',
    userEmail: raw.userEmail || raw.UserEmail || '',
    userName: raw.userName || raw.UserName || 'User',
    subject: raw.subject || raw.Subject || '',
    categoryId: raw.categoryId || raw.CategoryId,
    categoryName: raw.categoryName || raw.CategoryName || 'General',
    priority: raw.priority || raw.Priority || 'Medium',
    status: raw.status || raw.Status || 'Open',
    assignedToUserId: raw.assignedToUserId || raw.AssignedToUserId,
    assignedToName: raw.assignedToName || raw.AssignedToName,
    lastRepliedAt: raw.lastRepliedAt || raw.LastRepliedAt || new Date().toISOString(),
    lastRepliedByRole: raw.lastRepliedByRole || raw.LastRepliedByRole || 'User',
    unreadForUser: raw.unreadForUser ?? raw.UnreadForUser ?? false,
    unreadForAdmin: raw.unreadForAdmin ?? raw.UnreadForAdmin ?? false,
    createdAt: raw.createdAt || raw.CreatedAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.UpdatedAt,
    resolvedAt: raw.resolvedAt || raw.ResolvedAt,
    closedAt: raw.closedAt || raw.ClosedAt,
    messageCount: raw.messageCount ?? raw.MessageCount ?? (Array.isArray(rawMessages) ? rawMessages.length : 0),
    messages: Array.isArray(rawMessages) ? rawMessages.map(normalizeSupportMessage) : [],
    internalNotes: Array.isArray(rawNotes) ? rawNotes.map(normalizeSupportInternalNote) : [],
  };
}

export function normalizeSupportStats(raw: any): SupportDashboardStats {
  return {
    totalTickets: raw.totalTickets ?? raw.TotalTickets ?? 0,
    openTickets: raw.openTickets ?? raw.OpenTickets ?? 0,
    inProgressTickets: raw.inProgressTickets ?? raw.InProgressTickets ?? 0,
    waitingForUserTickets: raw.waitingForUserTickets ?? raw.WaitingForUserTickets ?? 0,
    resolvedTickets: raw.resolvedTickets ?? raw.ResolvedTickets ?? 0,
    closedTickets: raw.closedTickets ?? raw.ClosedTickets ?? 0,
  };
}

