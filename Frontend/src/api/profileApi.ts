import { apiClient } from './apiClient';
import type { ApiResponse, GetProfileResponse, JobPreferenceResponse, UpdateUserProfileRequest } from '../types';

export const profileApi = {
  getProfile: async (): Promise<ApiResponse<GetProfileResponse>> => {
    const res = await apiClient.get<ApiResponse<GetProfileResponse>>('/api/v1/profile');
    return res.data;
  },

  updateProfile: async (request: UpdateUserProfileRequest): Promise<ApiResponse<GetProfileResponse>> => {
    const res = await apiClient.put<ApiResponse<GetProfileResponse>>('/api/v1/profile', request);
    return res.data;
  },

  uploadPhoto: async (file: File): Promise<ApiResponse<{ photoUrl: string; profile: GetProfileResponse }>> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.post<ApiResponse<{ photoUrl: string; profile: GetProfileResponse }>>('/api/v1/profile/photo', formData);
    return res.data;
  },

  deletePhoto: async (): Promise<ApiResponse<{ photoUrl: null; profile: GetProfileResponse }>> => {
    const res = await apiClient.delete<ApiResponse<{ photoUrl: null; profile: GetProfileResponse }>>('/api/v1/profile/photo');
    return res.data;
  },

  getPreferences: async (): Promise<ApiResponse<JobPreferenceResponse>> => {
    const res = await apiClient.get<ApiResponse<JobPreferenceResponse>>('/api/v1/preferences');
    return res.data;
  },

  updatePreferences: async (request: any): Promise<ApiResponse<any>> => {
    const res = await apiClient.put<ApiResponse<any>>('/api/v1/preferences', request);
    return res.data;
  }
};
