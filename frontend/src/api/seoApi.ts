import { apiClient } from './apiClient';
import type { SeoSettings, SeoAuditResult } from '../types/seo';

export const seoApi = {
  getSeoSettings: () =>
    apiClient.get<{ status: number; message: string; data: SeoSettings }>('/api/v1/admin/seo'),

  updateSeoSettings: (settings: SeoSettings) =>
    apiClient.put<{ status: number; message: string; data: SeoSettings }>('/api/v1/admin/seo', settings),

  getSeoAudit: () =>
    apiClient.get<{ status: number; message: string; data: SeoAuditResult }>('/api/v1/admin/seo/audit'),

  regenerateSitemap: () =>
    apiClient.post<{ status: number; message: string; sitemapBytes: number; timestamp: string }>(
      '/api/v1/admin/seo/regenerate-sitemap'
    )
};

