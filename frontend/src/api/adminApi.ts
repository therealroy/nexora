import { apiClient } from './apiClient';
import type { 
  AdminDashboardResponse, 
  AdminSystemSettingDto, 
  AdminUserResponse, 
  ApiResponse, 
  JobSourceResponse 
} from '../types';

export const adminApi = {
  getDashboard: async (): Promise<ApiResponse<AdminDashboardResponse>> => {
    const res = await apiClient.get<ApiResponse<AdminDashboardResponse>>('/api/v1/admin/Dashboard');
    return res.data;
  },

  getUsers: async (params?: any): Promise<ApiResponse<AdminUserResponse[]>> => {
    const res = await apiClient.get<ApiResponse<AdminUserResponse[]>>('/api/v1/admin/Users', { params });
    return res.data;
  },

  updateUserStatus: async (id: string, isActive: boolean): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/Users/${id}/Status`, { IS_ACTIVE: isActive });
    return res.data;
  },

  toggleUserStatus: async (id: string, newActiveStatus: boolean): Promise<ApiResponse<any>> => {
    return adminApi.updateUserStatus(id, newActiveStatus);
  },

  deleteUser: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/admin/Users/${id}`);
    return res.data;
  },

  getJobs: async (params?: any): Promise<ApiResponse<any[]>> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/Jobs', { params });
    return res.data;
  },

  getJobById: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/admin/Jobs/${id}`);
    return res.data;
  },

  createJob: async (data: any): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/Jobs', data);
    return res.data;
  },

  updateJob: async (id: string, data: any): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/Jobs/${id}`, data);
    return res.data;
  },

  deleteJob: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/admin/Jobs/${id}`);
    return res.data;
  },

  getApplications: async (params?: any): Promise<ApiResponse<any[]>> => {
    const res = await apiClient.get<ApiResponse<any[]>>('/api/v1/admin/Applications', { params });
    return res.data;
  },

  getJobSources: async (): Promise<ApiResponse<JobSourceResponse[]>> => {
    const res = await apiClient.get<ApiResponse<JobSourceResponse[]>>('/api/v1/admin/JobSources');
    return res.data;
  },

  getSources: async (): Promise<ApiResponse<JobSourceResponse[]>> => {
    return adminApi.getJobSources();
  },

  createSource: async (data: { name: string; baseUrl: string; connectorTypeName?: string; apiKey?: string; isActive?: boolean }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/JobSources', data);
    return res.data;
  },

  deleteSource: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.delete<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}`);
    return res.data;
  },

  syncSource: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}/Sync`);
    return res.data;
  },

  syncAllSources: async (): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/JobSources/SyncAll');
    return res.data;
  },

  toggleSource: async (id: string, isActive?: boolean): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}/Status`, { IS_ACTIVE: isActive ?? true });
    return res.data;
  },

  testSource: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}/Test`);
    return res.data;
  },

  configureCredentials: async (id: string, data: { apiKey?: string; clientId?: string; clientSecret?: string; authType?: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}/Credentials`, data);
    return res.data;
  },

  getSourceJobs: async (id: string, page: number = 1, pageSize: number = 20): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/admin/JobSources/${id}/Jobs`, { params: { page, pageSize } });
    return res.data;
  },

  getSettings: async (): Promise<ApiResponse<AdminSystemSettingDto[]>> => {
    const res = await apiClient.get<ApiResponse<AdminSystemSettingDto[]>>('/api/v1/admin/Settings');
    return res.data;
  },

  getSystemSettings: async (): Promise<ApiResponse<AdminSystemSettingDto[]>> => {
    return adminApi.getSettings();
  },

  updateSetting: async (key: string, value: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>('/api/v1/admin/Settings', { SETTING_KEY: key, SETTING_VALUE: value });
    return res.data;
  },

  updateSystemSetting: async (key: string, value: string): Promise<ApiResponse<any>> => {
    return adminApi.updateSetting(key, value);
  },

  changePassword: async (payload: { currentPassword: string; newPassword: string; confirmPassword: string; email?: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/change-password', payload);
    return res.data;
  },

  forgotPassword: async (payload: { email: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/forgot-password', payload);
    return res.data;
  },

  resetPassword: async (payload: { email: string; token: string; newPassword: string; confirmPassword: string }): Promise<ApiResponse<any>> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/reset-password', payload);
    return res.data;
  }
};
