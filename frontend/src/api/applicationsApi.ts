import { apiClient } from './apiClient';
import type { 
  AddApplicationNoteRequest, 
  ApiResponse, 
  ApplicationAnswerResponse, 
  ApplicationHistoryResponse, 
  ApplicationResponse, 
  ApplicationSearchRequest, 
  UpdateApplicationStatusRequest 
} from '../types';

export const applicationsApi = {
  getApplications: async (query?: ApplicationSearchRequest): Promise<ApiResponse<ApplicationResponse[]>> => {
    const res = await apiClient.get<ApiResponse<ApplicationResponse[]>>('/api/v1/applications', { params: query });
    return res.data;
  },

  search: async (query?: ApplicationSearchRequest): Promise<ApiResponse<ApplicationResponse[]>> => {
    return applicationsApi.getApplications(query);
  },

  getApplicationById: async (id: string): Promise<ApiResponse<ApplicationResponse>> => {
    const res = await apiClient.get<ApiResponse<ApplicationResponse>>(`/api/v1/applications/${id}`);
    return res.data;
  },

  getById: async (id: string): Promise<ApiResponse<ApplicationResponse>> => {
    return applicationsApi.getApplicationById(id);
  },

  createApplication: async (request: { JOB_ID: string }): Promise<ApiResponse<ApplicationResponse>> => {
    const res = await apiClient.post<ApiResponse<ApplicationResponse>>('/api/v1/applications', request);
    return res.data;
  },

  apply: async (jobId: string): Promise<ApiResponse<ApplicationResponse>> => {
    return applicationsApi.createApplication({ JOB_ID: jobId });
  },

  updateStatus: async (id: string | UpdateApplicationStatusRequest, request?: UpdateApplicationStatusRequest): Promise<ApiResponse<ApplicationResponse>> => {
    const appId = typeof id === 'string' ? id : id.APPLICATION_ID;
    const req = typeof id === 'string' ? request! : id;
    const res = await apiClient.put<ApiResponse<ApplicationResponse>>(`/api/v1/applications/${appId}/status`, req);
    return res.data;
  },

  addNote: async (id: string | AddApplicationNoteRequest, request?: AddApplicationNoteRequest): Promise<ApiResponse<ApplicationResponse>> => {
    const appId = typeof id === 'string' ? id : id.APPLICATION_ID;
    const req = typeof id === 'string' ? request! : id;
    const res = await apiClient.post<ApiResponse<ApplicationResponse>>(`/api/v1/applications/${appId}/notes`, req);
    return res.data;
  },

  getHistory: async (id: string): Promise<ApiResponse<ApplicationHistoryResponse[]>> => {
    const res = await apiClient.get<ApiResponse<ApplicationHistoryResponse[]>>(`/api/v1/applications/${id}/timeline`);
    return res.data;
  },

  getAnswers: async (id: string): Promise<ApiResponse<ApplicationAnswerResponse[]>> => {
    const res = await apiClient.get<ApiResponse<ApplicationAnswerResponse[]>>(`/api/v1/applications/${id}/answers`);
    return res.data;
  },

  getSubmittedFields: async (id: string): Promise<ApiResponse<any[]>> => {
    const res = await apiClient.get<ApiResponse<any[]>>(`/api/v1/applications/${id}/submitted-data`);
    return res.data;
  },

  getConfirmationEmail: async (id: string): Promise<ApiResponse<any>> => {
    const res = await apiClient.get<ApiResponse<any>>(`/api/v1/applications/${id}/confirmation-email`);
    return res.data;
  }
};
