import { apiClient } from './apiClient';
import type { ApiResponse, DashboardResponse, DashboardSummaryResponse } from '../types';

export const dashboardApi = {
  getSummary: async (): Promise<ApiResponse<DashboardSummaryResponse>> => {
    const res = await apiClient.get<ApiResponse<DashboardSummaryResponse>>('/api/v1/dashboard/summary');
    return res.data;
  },

  getDashboard: async (): Promise<ApiResponse<DashboardResponse>> => {
    const res = await apiClient.get<ApiResponse<DashboardResponse>>('/api/v1/dashboard/summary');
    return res.data;
  },

  getStatistics: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/dashboard/statistics');
    return res.data;
  },

  getAutomationStatus: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/dashboard/automation-status');
    return res.data;
  },

  getApplicationSources: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/dashboard/application-sources');
    return res.data;
  },

  getTargetLocations: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>('/api/v1/dashboard/target-locations');
    return res.data;
  },

  runAutomation: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/dashboard/run-automation');
    return res.data;
  }
};
