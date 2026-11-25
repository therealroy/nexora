import { apiClient } from './apiClient';
import type { ApiResponse, JobSourceResponse, JobStatisticsResponse, AutomationTelemetryStatus } from '../types';

export const jobSourcesApi = {
  getJobSources: async (): Promise<ApiResponse<JobSourceResponse[]>> => {
    const res = await apiClient.get<ApiResponse<JobSourceResponse[]>>('/api/v1/job-sources');
    return res.data;
  },

  getAll: async (): Promise<ApiResponse<JobSourceResponse[]>> => {
    return jobSourcesApi.getJobSources();
  },

  getStatistics: async (): Promise<ApiResponse<JobStatisticsResponse>> => {
    const res = await apiClient.get<ApiResponse<JobStatisticsResponse>>('/api/v1/job-sources/statistics');
    return res.data;
  },

  syncAll: async (): Promise<ApiResponse<AutomationTelemetryStatus>> => {
    const res = await apiClient.post<ApiResponse<AutomationTelemetryStatus>>('/api/v1/job-sources/sync-all');
    return res.data;
  }
};
