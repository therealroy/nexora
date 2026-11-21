import { apiClient } from './apiClient';
import { applicationsApi } from './applicationsApi';
import type { ApiResponse, JobResponse, JobSearchRequest, JobMatchResponse, PlatformIntegration } from '../types';

export const jobsApi = {
  searchJobs: async (query?: JobSearchRequest): Promise<ApiResponse<JobResponse[]>> => {
    const res = await apiClient.get<ApiResponse<JobResponse[]>>('/api/v1/jobs', { params: query });
    return res.data;
  },

  search: async (query?: JobSearchRequest): Promise<ApiResponse<JobResponse[]>> => {
    return jobsApi.searchJobs(query);
  },

  getJobById: async (jobId: string): Promise<ApiResponse<JobResponse>> => {
    const res = await apiClient.get<ApiResponse<JobResponse>>(`/api/v1/jobs/${jobId}`);
    return res.data;
  },

  getById: async (jobId: string): Promise<ApiResponse<JobResponse>> => {
    return jobsApi.getJobById(jobId);
  },

  getJobMatch: async (jobId: string): Promise<ApiResponse<JobMatchResponse>> => {
    const res = await apiClient.get<ApiResponse<JobMatchResponse>>(`/api/v1/jobs/${jobId}/match`);
    return res.data;
  },

  apply: async (jobId: string): Promise<ApiResponse<any>> => {
    return applicationsApi.apply(jobId);
  },

  startSearchRun: async (request?: JobSearchRequest): Promise<ApiResponse<JobResponse[]>> => {
    const res = await apiClient.post<ApiResponse<JobResponse[]>>('/api/v1/search/run', request || {});
    return res.data;
  },

  getPlatformIntegrations: async (): Promise<ApiResponse<PlatformIntegration[]>> => {
    const res = await apiClient.get<ApiResponse<PlatformIntegration[]>>('/api/v1/job-sources/integrations');
    return res.data;
  },

  updatePlatformIntegration: async (req: {
    slug: string;
    action?: string;
    clientId?: string;
    clientSecret?: string;
    feedUrl?: string;
    region?: string;
    requestPartnerApproval?: boolean;
  }): Promise<ApiResponse<PlatformIntegration>> => {
    const res = await apiClient.post<ApiResponse<PlatformIntegration>>('/api/v1/job-sources/integrations', req);
    return res.data;
  },

  syncPlatformIntegration: async (slug: string): Promise<ApiResponse<PlatformIntegration>> => {
    const res = await apiClient.post<ApiResponse<PlatformIntegration>>(`/api/v1/job-sources/integrations/${slug}/sync`);
    return res.data;
  }
};
