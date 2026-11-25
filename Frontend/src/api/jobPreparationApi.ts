import { apiClient } from './apiClient';
import type {
  JobPreparationPackage,
  PaymentOrderResponse,
  VerifyPaymentRequest,
  VerifyPaymentResponse,
  UserPurchasedPackageSummary,
  CreatePackageRequest
} from '../types/jobPreparation';

export const jobPreparationApi = {
  // Candidate Endpoints
  getPackageForJob: (jobId: string) =>
    apiClient.get<{ status: number; message: string; data: JobPreparationPackage }>(
      `/api/v1/job-preparations/job/${jobId}`
    ),

  getPackageById: (packageId: string) =>
    apiClient.get<{ status: number; message: string; data: JobPreparationPackage }>(
      `/api/v1/job-preparations/package/${packageId}`
    ),

  createPaymentOrder: (packageId: string, jobId?: string) =>
    apiClient.post<{ status: number; message: string; data: PaymentOrderResponse }>(
      `/api/v1/job-preparations/${packageId}/order`,
      { packageId, jobId, gateway: 'Cashfree' }
    ),

  verifyPayment: (payload: VerifyPaymentRequest) =>
    apiClient.post<{ status: number; message: string; data: VerifyPaymentResponse }>(
      '/api/v1/job-preparations/verify-payment',
      payload
    ),

  getMyPurchases: () =>
    apiClient.get<{ status: number; message: string; data: UserPurchasedPackageSummary[] }>(
      '/api/v1/job-preparations/my-purchases'
    ),

  // Admin Endpoints
  getAllAdminPackages: () =>
    apiClient.get<{ status: number; message: string; data: JobPreparationPackage[] }>(
      '/api/v1/admin/job-preparations'
    ),

  getAdminPackageDetails: (id: string) =>
    apiClient.get<{ status: number; message: string; data: JobPreparationPackage }>(
      `/api/v1/admin/job-preparations/${id}`
    ),

  createPackage: (data: CreatePackageRequest) =>
    apiClient.post<{ status: number; message: string; data: JobPreparationPackage }>(
      '/api/v1/admin/job-preparations',
      data
    ),

  updatePackage: (id: string, data: Partial<CreatePackageRequest>) =>
    apiClient.put<{ status: number; message: string; data: JobPreparationPackage }>(
      `/api/v1/admin/job-preparations/${id}`,
      data
    ),

  deletePackage: (id: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${id}`),

  // Admin Content Management
  addVideo: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/videos`, data),

  deleteVideo: (packageId: string, videoId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/videos/${videoId}`),

  addNote: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/notes`, data),

  deleteNote: (packageId: string, noteId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/notes/${noteId}`),

  addQuestion: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/questions`, data),

  deleteQuestion: (packageId: string, questionId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/questions/${questionId}`),

  addTopic: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/topics`, data),

  deleteTopic: (packageId: string, topicId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/topics/${topicId}`),

  addAssignment: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/assignments`, data),

  deleteAssignment: (packageId: string, assignmentId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/assignments/${assignmentId}`),

  addResource: (packageId: string, data: any) =>
    apiClient.post(`/api/v1/admin/job-preparations/${packageId}/resources`, data),

  deleteResource: (packageId: string, resourceId: string) =>
    apiClient.delete(`/api/v1/admin/job-preparations/${packageId}/resources/${resourceId}`),
};

