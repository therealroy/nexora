import { apiClient } from './apiClient';
import type {
  SupportCategory,
  SupportTicket,
  SupportMessage,
  SupportInternalNote,
  SupportDashboardStats,
  CreateSupportTicketInput,
  SendTicketMessageInput,
} from '../types/support';
import {
  normalizeSupportCategory,
  normalizeSupportTicket,
  normalizeSupportMessage,
  normalizeSupportInternalNote,
  normalizeSupportStats,
} from '../types/support';

export const supportApi = {
  // Candidate / Public methods
  async getCategories(): Promise<SupportCategory[]> {
    const res = await apiClient.get('/api/v1/support/categories');
    const items = res.data?.data || [];
    return items.map(normalizeSupportCategory);
  },

  async getMyTickets(): Promise<SupportTicket[]> {
    const res = await apiClient.get('/api/v1/support/tickets');
    const items = res.data?.data || [];
    return items.map(normalizeSupportTicket);
  },

  async getTicket(id: string): Promise<SupportTicket> {
    const res = await apiClient.get(`/api/v1/support/tickets/${id}`);
    return normalizeSupportTicket(res.data?.data || {});
  },

  async createTicket(input: CreateSupportTicketInput): Promise<SupportTicket> {
    const res = await apiClient.post('/api/v1/support/tickets', input);
    return normalizeSupportTicket(res.data?.data || {});
  },

  async sendMessage(ticketId: string, input: SendTicketMessageInput): Promise<SupportMessage> {
    const res = await apiClient.post(`/api/v1/support/tickets/${ticketId}/messages`, input);
    return normalizeSupportMessage(res.data?.data || {});
  },

  async reopenTicket(ticketId: string): Promise<boolean> {
    const res = await apiClient.post(`/api/v1/support/tickets/${ticketId}/reopen`);
    return res.data?.success;
  },

  // Admin methods
  async adminGetStats(): Promise<SupportDashboardStats> {
    const res = await apiClient.get('/api/v1/admin/support/stats');
    return normalizeSupportStats(res.data?.data || {});
  },

  async adminGetTickets(params?: { status?: string; category?: string; priority?: string; search?: string }): Promise<SupportTicket[]> {
    const res = await apiClient.get('/api/v1/admin/support/tickets', { params });
    const items = res.data?.data || [];
    return items.map(normalizeSupportTicket);
  },

  async adminGetTicket(id: string): Promise<SupportTicket> {
    const res = await apiClient.get(`/api/v1/admin/support/tickets/${id}`);
    return normalizeSupportTicket(res.data?.data || {});
  },

  async adminSendReply(ticketId: string, input: SendTicketMessageInput): Promise<SupportMessage> {
    const res = await apiClient.post(`/api/v1/admin/support/tickets/${ticketId}/reply`, input);
    return normalizeSupportMessage(res.data?.data || {});
  },

  async adminAddNote(ticketId: string, noteText: string): Promise<SupportInternalNote> {
    const res = await apiClient.post(`/api/v1/admin/support/tickets/${ticketId}/notes`, { noteText });
    return normalizeSupportInternalNote(res.data?.data || {});
  },

  async adminUpdateStatus(ticketId: string, status: string): Promise<boolean> {
    const res = await apiClient.patch(`/api/v1/admin/support/tickets/${ticketId}/status`, { status });
    return res.data?.success;
  },

  async adminUpdatePriority(ticketId: string, priority: string): Promise<boolean> {
    const res = await apiClient.patch(`/api/v1/admin/support/tickets/${ticketId}/priority`, { priority });
    return res.data?.success;
  },

  async adminAssignTicket(ticketId: string, staffUserId: string, staffName: string): Promise<boolean> {
    const res = await apiClient.patch(`/api/v1/admin/support/tickets/${ticketId}/assign`, { staffUserId, staffName });
    return res.data?.success;
  },

  async adminCreateCategory(data: any): Promise<SupportCategory> {
    const res = await apiClient.post('/api/v1/admin/support/categories', data);
    return normalizeSupportCategory(res.data?.data);
  },

  async adminDeleteCategory(id: string): Promise<boolean> {
    const res = await apiClient.delete(`/api/v1/admin/support/categories/${id}`);
    return res.data?.success;
  },
};

