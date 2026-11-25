import { apiClient } from './apiClient';
import type { ApiResponse, GoogleLoginRequest, LoginRequest, LoginResponse, RegisterRequest, RegisterResponse } from '../types';

export const authApi = {
  login: async (request: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>('/api/v1/auth/login', request);
    return res.data;
  },

  googleLogin: async (request: GoogleLoginRequest): Promise<ApiResponse<LoginResponse>> => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>('/api/v1/auth/google-login', request);
    return res.data;
  },

  adminLogin: async (request: LoginRequest): Promise<ApiResponse<LoginResponse>> => {
    const res = await apiClient.post<ApiResponse<LoginResponse>>('/api/v1/admin/Login', request);
    return res.data;
  },

  register: async (request: RegisterRequest): Promise<ApiResponse<RegisterResponse>> => {
    const res = await apiClient.post<ApiResponse<RegisterResponse>>('/api/v1/auth/register', request);
    return res.data;
  },

  logout: async (): Promise<void> => {
    try {
      await apiClient.post('/api/v1/auth/logout');
    } catch {
      // Ignore logout errors
    } finally {
      localStorage.removeItem('autojob_token');
      localStorage.removeItem('autojob_user');
    }
  }
};
