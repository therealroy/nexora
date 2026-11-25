import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';
import type {
  ProjectCategory,
  ProjectProduct,
  ProjectPaymentOrderResult,
  ProjectOrderAdmin,
  ProjectReview,
  SellerDashboard,
  SellerPayout,
  MarketplaceSettings,
  SubmitProjectPayload,
} from '../types/projects';
import {
  normalizeProjectCategory,
  normalizeProjectProduct,
} from '../types/projects';

export const projectsApi = {
  // Public & Buyer
  getCategories: async (): Promise<ProjectCategory[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/projects/categories');
    const raw = res.data?.data || [];
    return raw.map(normalizeProjectCategory);
  },

  getProjects: async (params?: { categoryId?: string; search?: string; isFree?: boolean }): Promise<ProjectProduct[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/projects', { params });
    const raw = res.data?.data || [];
    return raw.map(normalizeProjectProduct);
  },

  getProject: async (identifier: string): Promise<ProjectProduct> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/projects/${identifier}`);
    const raw = res.data?.data || {};
    return normalizeProjectProduct(raw);
  },

  incrementView: async (projectId: string): Promise<void> => {
    try {
      await apiClient.post(`/api/v1/projects/${projectId}/view`);
    } catch {
      // non-blocking telemetry
    }
  },

  getMyPurchasedProjects: async (): Promise<ProjectProduct[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/projects/my-purchases');
    const raw = res.data?.data || [];
    return raw.map(normalizeProjectProduct);
  },

  createOrder: async (projectId: string): Promise<ProjectPaymentOrderResult> => {
    const res = await apiClient.post<ApiResponse<ProjectPaymentOrderResult>>('/api/v1/projects/create-order', { projectId });
    return res.data?.data as ProjectPaymentOrderResult;
  },

  verifyPayment: async (projectId: string, orderId: string, paymentSessionId?: string): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/projects/verify-payment', {
      projectId,
      orderId,
      paymentSessionId,
    });
    return {
      success: (res.data?.status ?? 200) < 400,
      message: res.data?.message ?? 'Payment processed successfully',
    };
  },

  // Reviews
  getProjectReviews: async (projectId: string): Promise<ProjectReview[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>(`/api/v1/projects/${projectId}/reviews`);
    const raw = res.data?.data || [];
    return raw.map((r: any) => ({
      id: r.id || r.Id || '',
      projectId: r.projectId || r.ProjectId || '',
      userId: r.userId || r.UserId || '',
      buyerName: r.buyerName || r.BuyerName || 'Verified Buyer',
      rating: Number(r.rating ?? r.Rating ?? 5),
      reviewText: r.reviewText || r.ReviewText || '',
      createdAt: r.createdAt || r.CreatedAt || '',
    }));
  },

  submitReview: async (projectId: string, payload: { rating: number; reviewText: string }): Promise<ProjectReview> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/projects/${projectId}/reviews`, payload);
    const r = res.data?.data || {};
    return {
      id: r.id || r.Id || '',
      projectId: r.projectId || r.ProjectId || '',
      userId: r.userId || r.UserId || '',
      buyerName: r.buyerName || r.BuyerName || 'Verified Buyer',
      rating: Number(r.rating ?? r.Rating ?? 5),
      reviewText: r.reviewText || r.ReviewText || '',
      createdAt: r.createdAt || r.CreatedAt || '',
    };
  },

  // Seller Operations
  submitProject: async (payload: SubmitProjectPayload): Promise<ProjectProduct> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/projects/submit', payload);
    return normalizeProjectProduct(res.data?.data || {});
  },

  resubmitProject: async (projectId: string, payload: SubmitProjectPayload): Promise<ProjectProduct> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/projects/${projectId}/resubmit`, payload);
    return normalizeProjectProduct(res.data?.data || {});
  },

  getSellerDashboard: async (): Promise<SellerDashboard> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/projects/seller/dashboard');
    const raw = res.data?.data || {};
    const rawProjects = raw.projects || raw.Projects || [];
    const rawEarnings = raw.recentEarnings || raw.RecentEarnings || [];
    const rawPayouts = raw.recentPayouts || raw.RecentPayouts || [];

    return {
      totalProjectsSubmitted: Number(raw.totalProjectsSubmitted ?? raw.TotalProjectsSubmitted ?? 0),
      approvedProjectsCount: Number(raw.approvedProjectsCount ?? raw.ApprovedProjectsCount ?? 0),
      pendingProjectsCount: Number(raw.pendingProjectsCount ?? raw.PendingProjectsCount ?? 0),
      totalSalesCount: Number(raw.totalSalesCount ?? raw.TotalSalesCount ?? 0),
      grossRevenue: Number(raw.grossRevenue ?? raw.GrossRevenue ?? 0),
      totalCommission: Number(raw.totalCommission ?? raw.TotalCommission ?? 0),
      netEarnings: Number(raw.netEarnings ?? raw.NetEarnings ?? 0),
      availableBalance: Number(raw.availableBalance ?? raw.AvailableBalance ?? 0),
      pendingPayoutAmount: Number(raw.pendingPayoutAmount ?? raw.PendingPayoutAmount ?? 0),
      projects: rawProjects.map(normalizeProjectProduct),
      recentEarnings: rawEarnings.map((e: any) => ({
        id: e.id || e.Id || '',
        projectId: e.projectId || e.ProjectId || '',
        projectTitle: e.projectTitle || e.ProjectTitle || '',
        orderAmount: Number(e.orderAmount ?? e.OrderAmount ?? 0),
        commissionPercent: Number(e.commissionPercent ?? e.CommissionPercent ?? 0),
        platformFee: Number(e.platformFee ?? e.PlatformFee ?? 0),
        sellerAmount: Number(e.sellerAmount ?? e.SellerAmount ?? 0),
        createdAt: e.createdAt || e.CreatedAt || '',
      })),
      recentPayouts: rawPayouts.map((p: any) => ({
        id: p.id || p.Id || '',
        sellerId: p.sellerId || p.SellerId || '',
        sellerName: p.sellerName || p.SellerName || '',
        amount: Number(p.amount ?? p.Amount ?? 0),
        payoutMethod: p.payoutMethod || p.PayoutMethod || 'UPI',
        accountDetails: p.accountDetails || p.AccountDetails || '',
        status: p.status || p.Status || 'Pending',
        adminNotes: p.adminNotes || p.AdminNotes,
        transactionReference: p.transactionReference || p.TransactionReference,
        requestedAt: p.requestedAt || p.RequestedAt || '',
        processedAt: p.processedAt || p.ProcessedAt,
      })),
    };
  },

  getSellerProjects: async (): Promise<ProjectProduct[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/projects/seller/projects');
    const raw = res.data?.data || [];
    return raw.map(normalizeProjectProduct);
  },

  requestPayout: async (payload: { amount: number; payoutMethod: string; accountDetails: string }): Promise<SellerPayout> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/projects/seller/payout-request', payload);
    const p = res.data?.data || {};
    return {
      id: p.id || p.Id || '',
      sellerId: p.sellerId || p.SellerId || '',
      sellerName: p.sellerName || p.SellerName || '',
      amount: Number(p.amount ?? p.Amount ?? 0),
      payoutMethod: p.payoutMethod || p.PayoutMethod || 'UPI',
      accountDetails: p.accountDetails || p.AccountDetails || '',
      status: p.status || p.Status || 'Pending',
      requestedAt: p.requestedAt || p.RequestedAt || '',
    };
  },

  getSellerPayouts: async (): Promise<SellerPayout[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/projects/seller/payouts');
    const raw = res.data?.data || [];
    return raw.map((p: any) => ({
      id: p.id || p.Id || '',
      sellerId: p.sellerId || p.SellerId || '',
      sellerName: p.sellerName || p.SellerName || '',
      amount: Number(p.amount ?? p.Amount ?? 0),
      payoutMethod: p.payoutMethod || p.PayoutMethod || 'UPI',
      accountDetails: p.accountDetails || p.AccountDetails || '',
      status: p.status || p.Status || 'Pending',
      adminNotes: p.adminNotes || p.AdminNotes,
      transactionReference: p.transactionReference || p.TransactionReference,
      requestedAt: p.requestedAt || p.RequestedAt || '',
      processedAt: p.processedAt || p.ProcessedAt,
    }));
  },

  uploadFile: async (file: File): Promise<{ url: string; fileName: string; fileSize: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<{ url: string; fileName: string; fileSize: string }>>('/api/v1/projects/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data as any;
  },

  // Admin Endpoints
  adminGetAllProjects: async (status?: string, search?: string): Promise<ProjectProduct[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/projects/all', {
      params: { status, search },
    });
    const raw = res.data?.data || [];
    return raw.map(normalizeProjectProduct);
  },

  adminUpdateProjectStatus: async (projectId: string, payload: { status: string; adminFeedback?: string; approvedPriceInInr?: number; isFeatured?: boolean }): Promise<ProjectProduct> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/admin/projects/${projectId}/status`, payload);
    return normalizeProjectProduct(res.data?.data || {});
  },

  adminGetSettings: async (): Promise<MarketplaceSettings> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/admin/projects/settings');
    const raw = res.data?.data || {};
    return {
      commissionPercentage: Number(raw.commissionPercentage ?? raw.CommissionPercentage ?? 10),
      minProjectPrice: Number(raw.minProjectPrice ?? raw.MinProjectPrice ?? 99),
      maxProjectPrice: Number(raw.maxProjectPrice ?? raw.MaxProjectPrice ?? 50000),
      autoApproveProjects: Boolean(raw.autoApproveProjects ?? raw.AutoApproveProjects ?? false),
      adminAlertEmail: raw.adminAlertEmail || raw.AdminAlertEmail || 'support@nexora-ai.com',
    };
  },

  adminUpdateSettings: async (settings: MarketplaceSettings): Promise<MarketplaceSettings> => {
    const res = await apiClient.put<ApiResponse<any>>('/api/v1/admin/projects/settings', settings);
    const raw = res.data?.data || settings;
    return {
      commissionPercentage: Number(raw.commissionPercentage ?? raw.CommissionPercentage ?? 10),
      minProjectPrice: Number(raw.minProjectPrice ?? raw.MinProjectPrice ?? 99),
      maxProjectPrice: Number(raw.maxProjectPrice ?? raw.MaxProjectPrice ?? 50000),
      autoApproveProjects: Boolean(raw.autoApproveProjects ?? raw.AutoApproveProjects ?? false),
      adminAlertEmail: raw.adminAlertEmail || raw.AdminAlertEmail || 'support@nexora-ai.com',
    };
  },

  adminGetPayouts: async (): Promise<SellerPayout[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/projects/payouts');
    const raw = res.data?.data || [];
    return raw.map((p: any) => ({
      id: p.id || p.Id || '',
      sellerId: p.sellerId || p.SellerId || '',
      sellerName: p.sellerName || p.SellerName || '',
      amount: Number(p.amount ?? p.Amount ?? 0),
      payoutMethod: p.payoutMethod || p.PayoutMethod || 'UPI',
      accountDetails: p.accountDetails || p.AccountDetails || '',
      status: p.status || p.Status || 'Pending',
      adminNotes: p.adminNotes || p.AdminNotes,
      transactionReference: p.transactionReference || p.TransactionReference,
      requestedAt: p.requestedAt || p.RequestedAt || '',
      processedAt: p.processedAt || p.ProcessedAt,
    }));
  },

  adminProcessPayout: async (payoutId: string, payload: { status: string; adminNotes?: string; transactionReference?: string }): Promise<SellerPayout> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/admin/projects/payouts/${payoutId}/process`, payload);
    const p = res.data?.data || {};
    return {
      id: p.id || p.Id || '',
      sellerId: p.sellerId || p.SellerId || '',
      sellerName: p.sellerName || p.SellerName || '',
      amount: Number(p.amount ?? p.Amount ?? 0),
      payoutMethod: p.payoutMethod || p.PayoutMethod || 'UPI',
      accountDetails: p.accountDetails || p.AccountDetails || '',
      status: p.status || p.Status || 'Processed',
      adminNotes: p.adminNotes || p.AdminNotes,
      transactionReference: p.transactionReference || p.TransactionReference,
      requestedAt: p.requestedAt || p.RequestedAt || '',
      processedAt: p.processedAt || p.ProcessedAt,
    };
  },

  adminCreateCategory: async (category: any): Promise<ProjectCategory> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/projects/categories', category);
    return normalizeProjectCategory(res.data?.data || {});
  },

  adminUpdateCategory: async (id: string, category: any): Promise<ProjectCategory> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/projects/categories/${id}`, category);
    return normalizeProjectCategory(res.data?.data || {});
  },

  adminDeleteCategory: async (id: string): Promise<boolean> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/admin/projects/categories/${id}`);
    return (res.data?.status ?? 200) < 400;
  },

  adminCreateProject: async (project: any): Promise<ProjectProduct> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/projects', project);
    return normalizeProjectProduct(res.data?.data || {});
  },

  adminUpdateProject: async (id: string, project: any): Promise<ProjectProduct> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/projects/${id}`, project);
    return normalizeProjectProduct(res.data?.data || {});
  },

  adminDeleteProject: async (id: string): Promise<boolean> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/admin/projects/${id}`);
    return (res.data?.status ?? 200) < 400;
  },

  adminToggleProject: async (id: string, isPublished?: boolean, isFeatured?: boolean): Promise<boolean> => {
    const res = await apiClient.patch<ApiResponse<any>>(`/api/v1/admin/projects/${id}/toggle`, null, {
      params: { isPublished, isFeatured },
    });
    return (res.data?.status ?? 200) < 400;
  },

  adminGetOrders: async (): Promise<ProjectOrderAdmin[]> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/projects/orders');
    const raw = res.data?.data || [];
    return raw.map((o: any) => ({
      id: o.id || o.Id || '',
      userId: o.userId || o.UserId || '',
      userEmail: o.userEmail || o.UserEmail || '',
      projectId: o.projectId || o.ProjectId || '',
      projectTitle: o.projectTitle || o.ProjectTitle || '',
      amountPaid: Number(o.amountPaid ?? o.AmountPaid ?? 0),
      platformFee: Number(o.platformFee ?? o.PlatformFee ?? 0),
      sellerAmount: Number(o.sellerAmount ?? o.SellerAmount ?? 0),
      currency: o.currency || o.Currency || 'INR',
      paymentOrderId: o.paymentOrderId || o.PaymentOrderId || '',
      paymentStatus: o.paymentStatus || o.PaymentStatus || 'SUCCESS',
      purchasedAt: o.purchasedAt || o.PurchasedAt || '',
    }));
  },
};
