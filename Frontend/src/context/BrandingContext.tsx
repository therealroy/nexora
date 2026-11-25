import React, { createContext, useContext, useState, useEffect } from 'react';
import { brandingApi, defaultBranding } from '../api/brandingApi';
import type { BrandingSettings } from '../api/brandingApi';

interface BrandingContextType {
  branding: BrandingSettings;
  loading: boolean;
  isUpdating: boolean;
  updateBranding: (newSettings: BrandingSettings) => Promise<boolean>;
  resetBranding: () => Promise<boolean>;
  refreshBranding: () => Promise<void>;
}

const BrandingContext = createContext<BrandingContextType>({
  branding: defaultBranding,
  loading: false,
  isUpdating: false,
  updateBranding: async () => false,
  resetBranding: async () => false,
  refreshBranding: async () => {},
});

const STORAGE_KEY = 'nexora_branding_cache';

export const BrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branding, setBranding] = useState<BrandingSettings>(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        return { ...defaultBranding, ...JSON.parse(cached) };
      }
    } catch {
      // ignore
    }
    return defaultBranding;
  });

  const [loading, setLoading] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Apply dynamic favicon to the DOM
  const applyFavicon = (faviconUrl: string) => {
    if (!faviconUrl) return;
    try {
      let link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = faviconUrl;
    } catch {
      // ignore DOM error in SSR/tests
    }
  };

  const applySiteTitle = (siteName: string, tagline: string) => {
    try {
      if (siteName) {
        document.title = tagline ? `${siteName} - ${tagline}` : siteName;
      }
    } catch {
      // ignore
    }
  };

  const loadBranding = async () => {
    try {
      setLoading(true);
      const data = await brandingApi.getBranding();
      setBranding(data);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      applyFavicon(data.faviconUrl);
      applySiteTitle(data.siteName, data.tagline);
    } catch {
      // Keep cached / default
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial apply from cache
    applyFavicon(branding.faviconUrl);
    applySiteTitle(branding.siteName, branding.tagline);

    // Then fetch latest from server
    loadBranding();
  }, []);

  const updateBranding = async (newSettings: BrandingSettings): Promise<boolean> => {
    try {
      setIsUpdating(true);
      const saved = await brandingApi.updateBranding(newSettings);
      setBranding(saved);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      applyFavicon(saved.faviconUrl);
      applySiteTitle(saved.siteName, saved.tagline);
      return true;
    } catch {
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  const resetBranding = async (): Promise<boolean> => {
    try {
      setIsUpdating(true);
      const reset = await brandingApi.resetDefaults();
      setBranding(reset);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
      applyFavicon(reset.faviconUrl);
      applySiteTitle(reset.siteName, reset.tagline);
      return true;
    } catch {
      return false;
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <BrandingContext.Provider
      value={{
        branding,
        loading,
        isUpdating,
        updateBranding,
        resetBranding,
        refreshBranding: loadBranding,
      }}
    >
      {children}
    </BrandingContext.Provider>
  );
};

export const useBranding = () => useContext(BrandingContext);

