import { apiClient } from './apiClient';
import type {
  InterviewCompany,
  InterviewExperience,
  InterviewQuestionSet,
  InterviewOrderAdmin,
} from '../types/interviews';
import {
  normalizeInterviewCompany,
  normalizeInterviewExperience,
  normalizeQuestionSet,
} from '../types/interviews';

export const interviewsApi = {
  // Candidate / Public
  async getCompanies(): Promise<InterviewCompany[]> {
    const res = await apiClient.get('/api/v1/interviews/companies');
    const items = res.data?.data || [];
    return items.map(normalizeInterviewCompany);
  },

  async getExperiences(params?: { companyId?: string; role?: string; difficulty?: string; search?: string }): Promise<InterviewExperience[]> {
    const res = await apiClient.get('/api/v1/interviews/experiences', { params });
    const items = res.data?.data || [];
    return items.map(normalizeInterviewExperience);
  },

  async getExperience(id: string): Promise<InterviewExperience> {
    const res = await apiClient.get(`/api/v1/interviews/experiences/${id}`);
    return normalizeInterviewExperience(res.data?.data || {});
  },

  async getQuestionSets(params?: { companyId?: string; category?: string; search?: string }): Promise<InterviewQuestionSet[]> {
    const res = await apiClient.get('/api/v1/interviews/question-sets', { params });
    const items = res.data?.data || [];
    return items.map(normalizeQuestionSet);
  },

  async getQuestionSet(id: string): Promise<InterviewQuestionSet> {
    const res = await apiClient.get(`/api/v1/interviews/question-sets/${id}`);
    return normalizeQuestionSet(res.data?.data || {});
  },

  async submitExperience(data: any): Promise<InterviewExperience> {
    const res = await apiClient.post('/api/v1/interviews/submit', data);
    return normalizeInterviewExperience(res.data?.data || {});
  },

  async createOrder(data: { experienceId?: string; questionSetId?: string }): Promise<any> {
    const res = await apiClient.post('/api/v1/interviews/create-order', data);
    return res.data?.data;
  },

  async verifyPayment(data: { experienceId?: string; questionSetId?: string; orderId: string }): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post('/api/v1/interviews/verify-payment', data);
    return res.data;
  },

  async getMyPurchases(): Promise<InterviewExperience[]> {
    const res = await apiClient.get('/api/v1/interviews/my-purchases');
    const items = res.data?.data || [];
    return items.map(normalizeInterviewExperience);
  },

  // Admin
  async adminGetExperiences(moderationStatus?: string): Promise<InterviewExperience[]> {
    const res = await apiClient.get('/api/v1/admin/interviews/experiences', { params: { moderationStatus } });
    const items = res.data?.data || [];
    return items.map(normalizeInterviewExperience);
  },

  async adminModerateExperience(id: string, status: string): Promise<boolean> {
    const res = await apiClient.patch(`/api/v1/admin/interviews/experiences/${id}/moderate`, { status });
    return res.data?.success;
  },

  async adminCreateCompany(data: any): Promise<InterviewCompany> {
    const res = await apiClient.post('/api/v1/admin/interviews/companies', data);
    return normalizeInterviewCompany(res.data?.data);
  },

  async adminUpdateCompany(id: string, data: any): Promise<InterviewCompany> {
    const res = await apiClient.put(`/api/v1/admin/interviews/companies/${id}`, data);
    return normalizeInterviewCompany(res.data?.data);
  },

  async adminDeleteCompany(id: string): Promise<boolean> {
    const res = await apiClient.delete(`/api/v1/admin/interviews/companies/${id}`);
    return res.data?.success;
  },

  async adminCreateQuestionSet(data: any): Promise<InterviewQuestionSet> {
    const res = await apiClient.post('/api/v1/admin/interviews/question-sets', data);
    return normalizeQuestionSet(res.data?.data);
  },

  async adminUpdateQuestionSet(id: string, data: any): Promise<InterviewQuestionSet> {
    const res = await apiClient.put(`/api/v1/admin/interviews/question-sets/${id}`, data);
    return normalizeQuestionSet(res.data?.data);
  },

  async adminDeleteQuestionSet(id: string): Promise<boolean> {
    const res = await apiClient.delete(`/api/v1/admin/interviews/question-sets/${id}`);
    return res.data?.success;
  },

  async adminGetOrders(): Promise<InterviewOrderAdmin[]> {
    const res = await apiClient.get('/api/v1/admin/interviews/orders');
    return res.data?.data || [];
  },
};
