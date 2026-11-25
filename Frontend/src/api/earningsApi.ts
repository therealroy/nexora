import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';

export interface AdminEarningSummary {
  totalRevenue: number;
  projectRevenue: number;
  preparationRevenue: number;
  interviewRevenue: number;
  totalTransactions: number;
  successfulTransactions: number;
  pendingTransactions: number;
  todayRevenue: number;
  thisMonthRevenue: number;
  uniquePayingUsers: number;
}

export interface AdminTransaction {
  id: string;
  orderId: string;
  transactionId: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone?: string;
  itemCategory: string;
  itemId: string;
  itemTitle: string;
  amount: number;
  currency: string;
  paymentGateway: string;
  paymentStatus: string;
  createdAt: string;
}

export interface AdminTransactionQuery {
  search?: string;
  category?: string;
  status?: string;
  datePreset?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminTransactionListResponse {
  transactions: AdminTransaction[];
  totalCount: number;
  page: number;
  pageSize: number;
  filteredRevenue: number;
}

export const earningsApi = {
  getSummary: async (): Promise<AdminEarningSummary> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/admin/earnings/summary');
    const raw = res.data?.data || res.data || {};
    return {
      totalRevenue: raw.totalRevenue ?? raw.TotalRevenue ?? 0,
      projectRevenue: raw.projectRevenue ?? raw.ProjectRevenue ?? 0,
      preparationRevenue: raw.preparationRevenue ?? raw.PreparationRevenue ?? 0,
      interviewRevenue: raw.interviewRevenue ?? raw.InterviewRevenue ?? 0,
      totalTransactions: raw.totalTransactions ?? raw.TotalTransactions ?? 0,
      successfulTransactions: raw.successfulTransactions ?? raw.SuccessfulTransactions ?? 0,
      pendingTransactions: raw.pendingTransactions ?? raw.PendingTransactions ?? 0,
      todayRevenue: raw.todayRevenue ?? raw.TodayRevenue ?? 0,
      thisMonthRevenue: raw.thisMonthRevenue ?? raw.ThisMonthRevenue ?? 0,
      uniquePayingUsers: raw.uniquePayingUsers ?? raw.UniquePayingUsers ?? 0,
    };
  },

  getTransactions: async (query?: AdminTransactionQuery): Promise<AdminTransactionListResponse> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/admin/earnings/transactions', { params: query });
    const raw = res.data?.data || res.data || {};
    const items = (raw.transactions ?? raw.Transactions ?? []).map((t: any) => ({
      id: t.id ?? t.Id,
      orderId: t.orderId ?? t.OrderId ?? '',
      transactionId: t.transactionId ?? t.TransactionId ?? '',
      userId: t.userId ?? t.UserId ?? '',
      userName: t.userName ?? t.UserName ?? 'Subrata Roy',
      userEmail: t.userEmail ?? t.UserEmail ?? '',
      userPhone: t.userPhone ?? t.UserPhone ?? '',
      itemCategory: t.itemCategory ?? t.ItemCategory ?? '',
      itemId: t.itemId ?? t.ItemId ?? '',
      itemTitle: t.itemTitle ?? t.ItemTitle ?? '',
      amount: t.amount ?? t.Amount ?? 0,
      currency: t.currency ?? t.Currency ?? 'INR',
      paymentGateway: t.paymentGateway ?? t.PaymentGateway ?? 'Cashfree',
      paymentStatus: t.paymentStatus ?? t.PaymentStatus ?? 'SUCCESS',
      createdAt: t.createdAt ?? t.CreatedAt ?? new Date().toISOString(),
    }));

    return {
      transactions: items,
      totalCount: raw.totalCount ?? raw.TotalCount ?? items.length,
      page: raw.page ?? raw.Page ?? 1,
      pageSize: raw.pageSize ?? raw.PageSize ?? 50,
      filteredRevenue: raw.filteredRevenue ?? raw.FilteredRevenue ?? 0,
    };
  },

  downloadCsv: async (query?: AdminTransactionQuery): Promise<void> => {
    const res = await apiClient.get('/api/v1/admin/earnings/export-csv', {
      params: query,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `earnings_ledger_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};

