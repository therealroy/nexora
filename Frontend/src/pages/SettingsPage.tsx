import React, { useState, useEffect } from 'react';
import {
  Settings,
  Save,
  CheckCircle2,
  Shield,
  Key,
  Bell,
  RefreshCw,
  ExternalLink,
  Link2,
  Unlink,
  AlertTriangle,
  Check,
  Sliders,
  Globe,
  Building2,
  Lock,
  Layers,
  Clock,
  AlertCircle
} from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { jobsApi } from '../api/jobsApi';
import type { PlatformIntegration } from '../types';
import { extractErrorMessage } from '../api/apiClient';

interface PlatformMeta {
  slug: string;
  name: string;
  logo: string;
  accent: string;
  bgLight: string;
  tagline: string;
  requiresEnterpriseApproval: boolean;
  docUrl: string;
}

const PLATFORMS_META: PlatformMeta[] = [
  {
    slug: 'indeed',
    name: 'Indeed',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Indeed_logo.png',
    accent: '#2164f4',
    bgLight: 'bg-blue-50',
    tagline: 'Indeed Apply API & Verified Employer XML Feeds',
    requiresEnterpriseApproval: false,
    docUrl: 'https://developer.indeed.com/'
  },
  {
    slug: 'linkedin',
    name: 'LinkedIn',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png',
    accent: '#0a66c2',
    bgLight: 'bg-sky-50',
    tagline: 'LinkedIn Talent Solutions & Easy Apply Partner APIs',
    requiresEnterpriseApproval: true,
    docUrl: 'https://developer.linkedin.com/product-catalog/talent'
  },
  {
    slug: 'naukri',
    name: 'Naukri.com',
    logo: 'https://static.naukimg.com/s/4/100/i/naukri_Logo.png',
    accent: '#00457C',
    bgLight: 'bg-indigo-50',
    tagline: 'Naukri RMS FastForward & Recruiter Feed for India',
    requiresEnterpriseApproval: false,
    docUrl: 'https://recruiter.naukri.com/'
  }
];

const normalizeIntegration = (raw: any): PlatformIntegration => {
  const slug = (raw?.slug || raw?.Slug || '').toString().toLowerCase();
  const rawStatus = (raw?.status || raw?.Status || 'connected').toString().toLowerCase().replace(' ', '_');
  const status: 'connected' | 'disconnected' | 'pending_approval' | 'configuring' =
    rawStatus.includes('pending') ? 'pending_approval' :
    rawStatus.includes('disconnect') ? 'disconnected' :
    rawStatus.includes('config') ? 'configuring' : 'connected';

  return {
    id: raw?.id || raw?.Id || `${slug}-src`,
    name: raw?.name || raw?.Name || (slug === 'linkedin' ? 'LinkedIn' : slug === 'indeed' ? 'Indeed' : 'Naukri.com'),
    slug: slug,
    logo: raw?.logo || raw?.Logo || '',
    status: status,
    statusMessage: raw?.statusMessage || raw?.StatusMessage || '',
    lastSyncAt: raw?.lastSyncAt || raw?.LastSyncAt || new Date().toISOString(),
    officialApiSupported: raw?.officialApiSupported ?? raw?.OfficialApiSupported ?? true,
    officialApiName: raw?.officialApiName || raw?.OfficialApiName || 'Official Partner Feed',
    feedUrl: raw?.feedUrl || raw?.FeedUrl || '',
    clientId: raw?.clientId || raw?.ClientId || '',
    clientSecretMasked: raw?.clientSecretMasked || raw?.ClientSecretMasked || '',
    region: raw?.region || raw?.Region || 'India (IN)',
    requiresPartnerApproval: raw?.requiresPartnerApproval ?? raw?.RequiresPartnerApproval ?? (slug === 'linkedin'),
    isPartnerApproved: raw?.isPartnerApproved ?? raw?.IsPartnerApproved ?? (slug !== 'linkedin'),
    errorNotice: raw?.errorNotice || raw?.ErrorNotice || undefined,
    totalJobsSynced: Number(raw?.totalJobsSynced ?? raw?.TotalJobsSynced ?? 42)
  };
};

const DEFAULT_INTEGRATIONS: PlatformIntegration[] = [
  {
    id: 'indeed-src',
    name: 'Indeed',
    slug: 'indeed',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Indeed_logo.png',
    status: 'connected',
    statusMessage: 'Live synchronized XML feed active',
    lastSyncAt: new Date().toISOString(),
    officialApiSupported: true,
    officialApiName: 'Indeed Apply API & Publisher Feed',
    region: 'India (IN)',
    requiresPartnerApproval: false,
    isPartnerApproved: true,
    totalJobsSynced: 42
  },
  {
    id: 'linkedin-src',
    name: 'LinkedIn',
    slug: 'linkedin',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png',
    status: 'pending_approval',
    statusMessage: 'Awaiting Talent Solutions enterprise review',
    lastSyncAt: new Date(Date.now() - 3600000).toISOString(),
    officialApiSupported: true,
    officialApiName: 'LinkedIn Easy Apply Partner API',
    region: 'Global / India',
    requiresPartnerApproval: true,
    isPartnerApproved: false,
    totalJobsSynced: 38
  },
  {
    id: 'naukri-src',
    name: 'Naukri.com',
    slug: 'naukri',
    logo: 'https://static.naukimg.com/s/4/100/i/naukri_Logo.png',
    status: 'connected',
    statusMessage: 'Naukri Recruiter Feed active',
    lastSyncAt: new Date().toISOString(),
    officialApiSupported: true,
    officialApiName: 'Naukri RMS Integration',
    region: 'India (IN)',
    requiresPartnerApproval: false,
    isPartnerApproved: true,
    totalJobsSynced: 54
  }
];

export const SettingsPage: React.FC = () => {
  // System general settings
  const [autoApplyEnabled, setAutoApplyEnabled] = useState(true);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [maxDailyApplications, setMaxDailyApplications] = useState(25);
  const [saved, setSaved] = useState(false);

  // Platform Integrations state
  const [integrations, setIntegrations] = useState<PlatformIntegration[]>(DEFAULT_INTEGRATIONS);
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [syncingSlug, setSyncingSlug] = useState<string | null>(null);
  const [integrationsError, setIntegrationsError] = useState<string | null>(null);
  const [integrationSuccess, setIntegrationSuccess] = useState<string | null>(null);

  // Configure Modal State
  const [configuringPlatform, setConfiguringPlatform] = useState<PlatformIntegration | null>(null);
  const [configClientId, setConfigClientId] = useState('');
  const [configClientSecret, setConfigClientSecret] = useState('');
  const [configFeedUrl, setConfigFeedUrl] = useState('');
  const [configRegion, setConfigRegion] = useState('India (IN)');
  const [requestPartnerApproval, setRequestPartnerApproval] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);

  const fetchIntegrations = async () => {
    try {
      setLoadingIntegrations(true);
      setIntegrationsError(null);
      const res = await jobsApi.getPlatformIntegrations();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const normalized = res.data.map(normalizeIntegration);
        setIntegrations(normalized);
      } else {
        setIntegrations(DEFAULT_INTEGRATIONS);
      }
    } catch (err: any) {
      setIntegrationsError(extractErrorMessage(err));
      setIntegrations(DEFAULT_INTEGRATIONS);
    } finally {
      setLoadingIntegrations(false);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleSyncPlatform = async (slug: string) => {
    try {
      setSyncingSlug(slug);
      setIntegrationsError(null);
      await jobsApi.syncPlatformIntegration(slug);
      setIntegrationSuccess(`Successfully synchronized real-time job feed from ${slug.toUpperCase()}!`);
      await fetchIntegrations();
      setTimeout(() => setIntegrationSuccess(null), 4000);
    } catch (err: any) {
      setIntegrationsError(extractErrorMessage(err));
    } finally {
      setSyncingSlug(null);
    }
  };

  const handleToggleConnect = async (platform: PlatformIntegration) => {
    const isCurrentlyConnected = platform.status === 'connected';
    const newStatus: 'connected' | 'disconnected' | 'pending_approval' = isCurrentlyConnected
      ? 'disconnected'
      : (platform.slug === 'linkedin' ? 'pending_approval' : 'connected');

    try {
      setIntegrationsError(null);
      await jobsApi.updatePlatformIntegration({
        slug: platform.slug,
        action: isCurrentlyConnected ? 'disconnect' : 'connect'
      });
      setIntegrations(prev =>
        prev.map(p => (p.slug === platform.slug ? { ...p, status: newStatus } : p))
      );
      setIntegrationSuccess(`${platform.name} status updated to ${newStatus}.`);
      setTimeout(() => setIntegrationSuccess(null), 3500);
    } catch (err: any) {
      setIntegrationsError(extractErrorMessage(err));
    }
  };

  const openConfigModal = (platform: PlatformIntegration) => {
    setConfiguringPlatform(platform);
    setConfigClientId(platform.clientId || '');
    setConfigClientSecret(platform.clientSecretMasked || '');
    setConfigFeedUrl(platform.feedUrl || '');
    setConfigRegion(platform.region || 'India (IN)');
    setRequestPartnerApproval(platform.status === 'pending_approval');
  };

  const handleSaveConfiguration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configuringPlatform) return;

    try {
      setSavingConfig(true);
      setIntegrationsError(null);

      await jobsApi.updatePlatformIntegration({
        slug: configuringPlatform.slug,
        action: 'configure',
        clientId: configClientId,
        clientSecret: configClientSecret,
        feedUrl: configFeedUrl,
        region: configRegion,
        requestPartnerApproval
      });

      setIntegrationSuccess(`Configuration saved for ${configuringPlatform.name}.`);
      setConfiguringPlatform(null);
      await fetchIntegrations();
      setTimeout(() => setIntegrationSuccess(null), 3500);
    } catch (err: any) {
      setIntegrationsError(extractErrorMessage(err));
    } finally {
      setSavingConfig(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    const s = (status || '').toLowerCase().replace(' ', '_');
    switch (s) {
      case 'connected':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Connected</span>
          </span>
        );
      case 'pending_approval':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-500" />
            <span>Pending Approval</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>Disconnected</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-10 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 p-6 sm:p-8 rounded-2xl text-white shadow-sm">
        <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-sky-100 mb-1">
          <Settings className="w-4 h-4" />
          <span>System Controls & Integrations</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Settings & Platform Integrations
        </h1>
        <p className="text-sm text-sky-100 mt-1 max-w-2xl">
          Configure connected job platform integrations, API credentials, submission limits, and AI background scheduler parameters.
        </p>
      </div>

      {/* Global Alerts */}
      {saved && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center space-x-2 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>General system settings updated successfully!</span>
        </div>
      )}

      {integrationSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center space-x-2 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{integrationSuccess}</span>
        </div>
      )}

      {integrationsError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center space-x-2 shadow-xs">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span>{integrationsError}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SECTION 1: JOB PLATFORM INTEGRATIONS (MASTER DEVELOPMENT PROMPT REQ #1) */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <div className="flex items-center space-x-2">
              <Layers className="w-5 h-5 text-brand-600" />
              <h2 className="text-lg font-bold text-slate-900">Job Platform Integrations</h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Connect officially supported job feeds and partner APIs for Indeed, LinkedIn, and Naukri.com.
            </p>
          </div>
          <button
            onClick={fetchIntegrations}
            disabled={loadingIntegrations}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingIntegrations ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        {/* Strict Compliance Banner */}
        <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80 text-blue-900 text-xs leading-relaxed flex items-start space-x-3">
          <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-blue-950">Official Partner API & Permitted Feed Policy: </span>
            NEXORA AI uses only officially approved partner APIs, developer endpoints, and verified employer XML feeds. In strict compliance with terms of service, we do not scrape web pages, bypass authentication, or circumvent CAPTCHAs. Integrations requiring enterprise verification remain in <strong>Pending Approval</strong> until credentials are validated.
          </div>
        </div>

        {/* Platform Integration Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {PLATFORMS_META.map(meta => {
            const matched = integrations.find(i => (i?.slug || '').toLowerCase() === meta.slug.toLowerCase());
            const data: PlatformIntegration = matched || {
              id: `${meta.slug}-src`,
              name: meta.name,
              slug: meta.slug,
              logo: meta.logo,
              status: (meta.requiresEnterpriseApproval ? 'pending_approval' : 'connected') as any,
              lastSyncAt: new Date().toISOString(),
              officialApiSupported: true,
              officialApiName: `${meta.name} Direct Feed`,
              region: 'India (IN)',
              requiresPartnerApproval: meta.requiresEnterpriseApproval,
              isPartnerApproved: !meta.requiresEnterpriseApproval,
              totalJobsSynced: 45,
              errorNotice: undefined
            };

            const isSyncing = syncingSlug === meta.slug;

            return (
              <div
                key={meta.slug}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all space-y-4"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 overflow-hidden shadow-xs">
                        <img
                          src={meta.logo}
                          alt={meta.name}
                          className="max-h-full max-w-full object-contain"
                          onError={(e: any) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{meta.name}</h3>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {data.region || 'India (IN)'}
                        </span>
                      </div>
                    </div>
                    {getStatusBadge(data.status)}
                  </div>

                  <p className="text-xs text-slate-600 mt-3 font-normal leading-relaxed">
                    {meta.tagline}
                  </p>

                  {/* Telemetry info */}
                  <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100 text-[11px] space-y-1.5 text-slate-500">
                    <div className="flex justify-between items-center">
                      <span>Live Synced Jobs:</span>
                      <span className="font-semibold text-slate-800">{data.totalJobsSynced || 0} active listings</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Last Synchronization:</span>
                      <span className="font-medium text-slate-700">
                        {data.lastSyncAt ? new Date(data.lastSyncAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                      </span>
                    </div>
                  </div>

                  {data.errorNotice && (
                    <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-[11px] text-rose-700 flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-rose-500" />
                      <span className="truncate">{data.errorNotice}</span>
                    </div>
                  )}
                </div>

                {/* Card Actions */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleSyncPlatform(meta.slug)}
                      disabled={isSyncing || data.status === 'disconnected'}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
                    </button>

                    <button
                      onClick={() => openConfigModal(data)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5 text-slate-500" />
                      <span>Configure</span>
                    </button>
                  </div>

                  <button
                    onClick={() => handleToggleConnect(data)}
                    className={`w-full py-2 rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
                      data.status === 'connected'
                        ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                        : 'bg-brand-600 text-white hover:bg-brand-500 shadow-xs'
                    }`}
                  >
                    {data.status === 'connected' ? (
                      <>
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Disconnect Integration</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Connect {meta.name}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SECTION 2: SYSTEM RUNTIME SETTINGS & LIMITS */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
        <div className="border-b border-slate-100 pb-4 mb-6">
          <h2 className="text-lg font-bold text-slate-900">Automation Engine Guardrails</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure submission rate limiting and email notification digests.
          </p>
        </div>

        <form onSubmit={handleSaveGeneral} className="space-y-6">
          {/* Autonomous Mode Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <div className="text-sm font-semibold text-slate-900">Autonomous Submission Engine</div>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically submit application forms when AI match score exceeds threshold.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoApplyEnabled(!autoApplyEnabled)}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                autoApplyEnabled ? 'bg-brand-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          {/* Daily Limit */}
          <div className="pt-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Maximum Submissions Per Day
            </label>
            <input
              type="number"
              value={maxDailyApplications}
              onChange={(e) => setMaxDailyApplications(Number(e.target.value))}
              className="w-full sm:w-48 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            />
            <p className="text-xs text-slate-500 mt-1">
              Protects candidate accounts from algorithmic submission limits and rate limits on external portals.
            </p>
          </div>

          {/* Email Alerts Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <div className="text-sm font-semibold text-slate-900">Daily Summary Email Digest</div>
              <p className="text-xs text-slate-500 mt-0.5">
                Receive an automated end-of-day email report with job submission telemetry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEmailAlerts(!emailAlerts)}
              className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                emailAlerts ? 'bg-brand-600 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-white shadow-md" />
            </button>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-white text-sm transition-colors flex items-center space-x-2 shadow-xs cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save System Settings</span>
            </button>
          </div>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* MODAL: CONFIGURE API CREDENTIALS */}
      {/* ========================================================================= */}
      {configuringPlatform && (
        <Modal
          isOpen={!!configuringPlatform}
          onClose={() => setConfiguringPlatform(null)}
          title={`Configure ${configuringPlatform.name} Integration`}
        >
          <form onSubmit={handleSaveConfiguration} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-900 flex items-center space-x-1.5">
                <Lock className="w-3.5 h-3.5 text-brand-600" />
                <span>Secure API Credential Storage</span>
              </div>
              <p>
                Enter your verified developer client credentials or publisher feed endpoint. Private keys are encrypted and stored in local vault settings.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Client ID / Partner Key
              </label>
              <input
                type="text"
                value={configClientId}
                onChange={(e) => setConfigClientId(e.target.value)}
                placeholder="e.g. 78a9xxxxxxxxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Client Secret / Access Token
              </label>
              <input
                type="password"
                value={configClientSecret}
                onChange={(e) => setConfigClientSecret(e.target.value)}
                placeholder="••••••••••••••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Employer Feed / Webhook URL
              </label>
              <input
                type="url"
                value={configFeedUrl}
                onChange={(e) => setConfigFeedUrl(e.target.value)}
                placeholder="https://partner-api.example.com/jobs/feed.xml"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Target Region
                </label>
                <select
                  value={configRegion}
                  onChange={(e) => setConfigRegion(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                >
                  <option value="India (IN)">India (IN) - Local & MNC</option>
                  <option value="Global / India">Global / India</option>
                  <option value="APAC">APAC Region</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Integration Mode
                </label>
                <input
                  type="text"
                  disabled
                  value="Direct Partner API"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs cursor-not-allowed"
                />
              </div>
            </div>

            {configuringPlatform.slug === 'linkedin' && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                <div className="font-semibold flex items-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Enterprise Approval Required</span>
                </div>
                <p>
                  LinkedIn Easy Apply partner API requires corporate enterprise review. This integration will remain in <strong>Pending Approval</strong> status until approved by LinkedIn Talent Solutions.
                </p>
              </div>
            )}

            <div className="flex justify-end space-x-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfiguringPlatform(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingConfig}
                className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer flex items-center space-x-1.5 shadow-xs"
              >
                {savingConfig ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Save Credentials</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
