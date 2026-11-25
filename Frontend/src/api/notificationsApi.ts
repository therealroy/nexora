import { apiClient } from './apiClient';
import type { ApiResponse, NotificationResponse } from '../types';

export const notificationsApi = {
  getNotifications: async (): Promise<ApiResponse<NotificationResponse[]>> => {
    const res = await apiClient.get<ApiResponse<NotificationResponse[]>>('/api/v1/notifications');
    return res.data;
  },

  getAll: async (): Promise<ApiResponse<NotificationResponse[]>> => {
    return notificationsApi.getNotifications();
  },

  markAsRead: async (id: string): Promise<ApiResponse<NotificationResponse>> => {
    const res = await apiClient.put<ApiResponse<NotificationResponse>>(`/api/v1/notifications/${id}/read`);
    return res.data;
  },

  markAllAsRead: async (): Promise<ApiResponse<boolean>> => {
    const res = await apiClient.put<ApiResponse<boolean>>('/api/v1/notifications/read-all');
    return res.data;
  }
};
