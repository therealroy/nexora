import { apiClient } from './apiClient';
import type { ApiResponse } from '../types';

export interface BrandingSettings {
  siteName: string;
  tagline: string;
  shortName: string;
  logoUrl: string;
  faviconUrl: string;
  adminPanelTitle: string;
  footerCopyright: string;
  supportEmail: string;
  contactPhone?: string;
  primaryColor?: string;
  lastUpdatedUtc?: string;
}

export const defaultBranding: BrandingSettings = {
  siteName: 'NEXORA AI',
  tagline: '',
  shortName: 'NEXORA',
  logoUrl: '',
  faviconUrl: '/favicon.svg',
  adminPanelTitle: 'Admin Console',
  footerCopyright: 'NEXORA AI. All rights reserved to NEXORA AI and team.',
  supportEmail: 'support@nexora-ai.com',
  contactPhone: '',
  primaryColor: '#0A66C2',
};

export const brandingApi = {
  getBranding: async (): Promise<BrandingSettings> => {
    try {
      const res = await apiClient.get<ApiResponse<any>>('/api/v1/branding');
      const raw: any = res.data?.data || res.data || {};
      return {
        siteName: raw.siteName ?? raw.SiteName ?? defaultBranding.siteName,
        tagline: raw.tagline ?? raw.Tagline ?? defaultBranding.tagline,
        shortName: raw.shortName ?? raw.ShortName ?? defaultBranding.shortName,
        logoUrl: raw.logoUrl ?? raw.LogoUrl ?? '',
        faviconUrl: raw.faviconUrl ?? raw.FaviconUrl ?? defaultBranding.faviconUrl,
        adminPanelTitle: raw.adminPanelTitle ?? raw.AdminPanelTitle ?? defaultBranding.adminPanelTitle,
        footerCopyright: raw.footerCopyright ?? raw.FooterCopyright ?? defaultBranding.footerCopyright,
        supportEmail: raw.supportEmail ?? raw.SupportEmail ?? defaultBranding.supportEmail,
        contactPhone: raw.contactPhone ?? raw.ContactPhone ?? '',
        primaryColor: raw.primaryColor ?? raw.PrimaryColor ?? defaultBranding.primaryColor,
        lastUpdatedUtc: raw.lastUpdatedUtc ?? raw.LastUpdatedUtc,
      };
    } catch {
      return defaultBranding;
    }
  },

  updateBranding: async (settings: BrandingSettings): Promise<BrandingSettings> => {
    const res = await apiClient.put<ApiResponse<any>>('/api/v1/admin/branding', settings);
    const raw: any = res.data?.data || res.data || {};
    return {
      siteName: raw.siteName ?? raw.SiteName ?? settings.siteName,
      tagline: raw.tagline ?? raw.Tagline ?? settings.tagline,
      shortName: raw.shortName ?? raw.ShortName ?? settings.shortName,
      logoUrl: raw.logoUrl ?? raw.LogoUrl ?? settings.logoUrl,
      faviconUrl: raw.faviconUrl ?? raw.FaviconUrl ?? settings.faviconUrl,
      adminPanelTitle: raw.adminPanelTitle ?? raw.AdminPanelTitle ?? settings.adminPanelTitle,
      footerCopyright: raw.footerCopyright ?? raw.FooterCopyright ?? settings.footerCopyright,
      supportEmail: raw.supportEmail ?? raw.SupportEmail ?? settings.supportEmail,
      contactPhone: raw.contactPhone ?? raw.ContactPhone ?? settings.contactPhone,
      primaryColor: raw.primaryColor ?? raw.PrimaryColor ?? settings.primaryColor,
    };
  },

  uploadAsset: async (file: File, assetType: 'logo' | 'favicon'): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('assetType', assetType);

    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/branding/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    const raw: any = res.data?.data || res.data || {};
    return raw.url ?? raw.Url ?? '';
  },

  resetDefaults: async (): Promise<BrandingSettings> => {
    const res = await apiClient.post<ApiResponse<any>>('/api/v1/admin/branding/reset');
    const raw: any = res.data?.data || res.data || {};
    return {
      siteName: raw.siteName ?? raw.SiteName ?? defaultBranding.siteName,
      tagline: raw.tagline ?? raw.Tagline ?? defaultBranding.tagline,
      shortName: raw.shortName ?? raw.ShortName ?? defaultBranding.shortName,
      logoUrl: raw.logoUrl ?? raw.LogoUrl ?? '',
      faviconUrl: raw.faviconUrl ?? raw.FaviconUrl ?? defaultBranding.faviconUrl,
      adminPanelTitle: raw.adminPanelTitle ?? raw.AdminPanelTitle ?? defaultBranding.adminPanelTitle,
      footerCopyright: raw.footerCopyright ?? raw.FooterCopyright ?? defaultBranding.footerCopyright,
      supportEmail: raw.supportEmail ?? raw.SupportEmail ?? defaultBranding.supportEmail,
      contactPhone: raw.contactPhone ?? raw.ContactPhone ?? '',
      primaryColor: raw.primaryColor ?? raw.PrimaryColor ?? defaultBranding.primaryColor,
    };
  },
};
