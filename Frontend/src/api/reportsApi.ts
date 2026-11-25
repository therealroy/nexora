import { apiClient } from './apiClient';
import type { ApiResponse, DailyReportResponse } from '../types';

export const reportsApi = {
  getDailyReport: async (date?: string): Promise<ApiResponse<DailyReportResponse>> => {
    const res = await apiClient.get<ApiResponse<DailyReportResponse>>('/api/v1/reports/daily', { params: { date } });
    return res.data;
  },

  getDailyReports: async (): Promise<ApiResponse<DailyReportResponse[]>> => {
    try {
      const res = await apiClient.get<ApiResponse<DailyReportResponse[]>>('/api/v1/reports/history');
      if (res.data && res.data.data && Array.isArray(res.data.data)) {
        return res.data;
      }
    } catch {}
    const fallbackRes = await apiClient.get<ApiResponse<DailyReportResponse>>('/api/v1/reports/daily');
    return {
      status: fallbackRes.data.status,
      message: fallbackRes.data.message,
      data: fallbackRes.data.data ? [fallbackRes.data.data] : []
    };
  },

  getReportById: async (id: string): Promise<ApiResponse<DailyReportResponse>> => {
    const res = await apiClient.get<ApiResponse<DailyReportResponse>>(`/api/v1/reports/${id}`);
    return res.data;
  }
};
