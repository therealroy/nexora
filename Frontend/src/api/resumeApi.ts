import { apiClient } from './apiClient';
import type { ApiResponse, ResumeResponse, AtsScoreResponse, CreateResumeRequest } from '../types';

export const resumeApi = {
  createResume: async (data: CreateResumeRequest): Promise<ApiResponse<ResumeResponse>> => {
    const res = await apiClient.post<ApiResponse<ResumeResponse>>('/api/v1/resumes/create', data);
    return res.data;
  },

  getActiveResume: async (): Promise<ApiResponse<ResumeResponse>> => {
    const res = await apiClient.get<ApiResponse<ResumeResponse>>('/api/v1/resumes/active');
    return res.data;
  },

  uploadResume: async (file: File): Promise<ApiResponse<ResumeResponse>> => {
    const formData = new FormData();
    formData.append('RESUME_FILE', file);

    const res = await apiClient.post<ApiResponse<ResumeResponse>>('/api/v1/resumes/upload', formData);
    return res.data;
  },

  upload: async (file: File): Promise<ApiResponse<ResumeResponse>> => {
    return resumeApi.uploadResume(file);
  },

  updateActiveResumeText: async (rawText: string): Promise<ApiResponse<ResumeResponse>> => {
    const res = await apiClient.put<ApiResponse<ResumeResponse>>('/api/v1/resumes/active/text', { RAW_TEXT: rawText });
    return res.data;
  },

  calculateAtsScore: async (resumeText?: string): Promise<ApiResponse<AtsScoreResponse>> => {
    const res = await apiClient.post<ApiResponse<AtsScoreResponse>>('/api/v1/resumes/ats-score', {
      RESUME_TEXT: resumeText
    });
    return res.data;
  },

  downloadFile: async (fileName: string): Promise<Blob> => {
    const res = await apiClient.get(`/api/v1/resumes/file/${encodeURIComponent(fileName)}`, {
      responseType: 'blob',
    });
    return res.data;
  }
};
