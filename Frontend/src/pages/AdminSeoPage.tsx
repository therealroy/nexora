import React, { useState, useEffect } from 'react';
import {
  Search,
  Globe,
  Share2,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Save,
  RefreshCw,
  ExternalLink,
  Code,
  ShieldCheck,
  Eye,
  Plus,
  Trash2,
  Layers,
  Sparkles,
  Smartphone,
  Monitor,
  Copy,
  Check
} from 'lucide-react';
import { seoApi } from '../api/seoApi';
import {
  type SeoSettings,
  type SeoAuditResult,
  type PageMetaOverride,
  normalizeSeoSettings,
  normalizeSeoAudit
} from '../types/seo';

type SeoTab = 'meta' | 'social' | 'verification' | 'sitemap' | 'schema' | 'overrides';

export const AdminSeoPage: React.FC = () => {
  const [settings, setSettings] = useState<SeoSettings>(normalizeSeoSettings(null));
  const [audit, setAudit] = useState<SeoAuditResult>(normalizeSeoAudit(null));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regeneratingSitemap, setRegeneratingSitemap] = useState(false);
  const [activeTab, setActiveTab] = useState<SeoTab>('meta');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedRobots, setCopiedRobots] = useState(false);

  // New Override modal state
  const [isAddOverrideOpen, setIsAddOverrideOpen] = useState(false);
  const [newOverride, setNewOverride] = useState<PageMetaOverride>({
    routePath: '',
    pageTitle: '',
    metaDescription: '',
    keywords: '',
    canonicalUrl: ''
  });

  // SERP device preview toggle
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [settingsRes, auditRes] = await Promise.all([
        seoApi.getSeoSettings(),
        seoApi.getSeoAudit()
      ]);
      setSettings(normalizeSeoSettings(settingsRes.data?.data));
      setAudit(normalizeSeoAudit(auditRes.data?.data));
    } catch (err: any) {
      console.error('Failed to load SEO data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      await seoApi.updateSeoSettings(settings);
      setSaveSuccess(true);
      // Re-run audit after saving
      const auditRes = await seoApi.getSeoAudit();
      setAudit(normalizeSeoAudit(auditRes.data?.data));
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save SEO settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateSitemap = async () => {
    try {
      setRegeneratingSitemap(true);
      const res = await seoApi.regenerateSitemap();
      alert(`Sitemap regenerated successfully! Size: ${(res.data.sitemapBytes / 1024).toFixed(1)} KB`);
      const auditRes = await seoApi.getSeoAudit();
      setAudit(normalizeSeoAudit(auditRes.data?.data));
    } catch (err: any) {
      alert('Failed to regenerate sitemap.');
    } finally {
      setRegeneratingSitemap(false);
    }
  };

  const handleAddOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOverride.routePath) return;
    setSettings(prev => ({
      ...prev,
      pageOverrides: [...prev.pageOverrides, newOverride]
    }));
    setNewOverride({
      routePath: '',
      pageTitle: '',
      metaDescription: '',
      keywords: '',
      canonicalUrl: ''
    });
    setIsAddOverrideOpen(false);
  };

  const handleDeleteOverride = (routePath: string) => {
    setSettings(prev => ({
      ...prev,
      pageOverrides: prev.pageOverrides.filter(o => o.routePath !== routePath)
    }));
  };

  // Quick Robots.txt Presets
  const applyRobotsPreset = (preset: 'standard' | 'allowAll' | 'disallowAll') => {
    const base = (settings.canonicalBaseUrl || '').replace(/\/+$/, '');
    if (preset === 'standard') {
      setSettings(prev => ({
        ...prev,
        robotsTxtContent: `User-agent: *\nAllow: /\nAllow: /jobs\nAllow: /jobs/*\nAllow: /login\nAllow: /register\n\nDisallow: /admin\nDisallow: /admin/*\nDisallow: /api/*\n\nSitemap: ${base}/sitemap.xml`
      }));
    } else if (preset === 'allowAll') {
      setSettings(prev => ({
        ...prev,
        robotsTxtContent: `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml`
      }));
    } else if (preset === 'disallowAll') {
      setSettings(prev => ({
        ...prev,
        robotsTxtContent: `User-agent: *\nDisallow: /`
      }));
    }
  };

  // Live JSON-LD JobPosting Schema Mock
  const sampleJobPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: 'Lead Cloud Solutions Architect (Azure & AI)',
    description: settings.metaDescription,
    identifier: {
      '@type': 'PropertyValue',
      name: 'NEXORA AI',
      value: '1aea7603-305e-4062-ba82-b4ae8c7fb498'
    },
    datePosted: new Date().toISOString(),
    validThrough: new Date(Date.now() + 30 * 86400000).toISOString(),
    employmentType: 'FULL_TIME',
    hiringOrganization: {
      '@type': 'Organization',
      name: settings.organizationName,
      sameAs: settings.canonicalBaseUrl,
      logo: settings.organizationLogo
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Bangalore / Hyderabad',
        addressRegion: 'KA',
        addressCountry: 'IN'
      }
    },
    baseSalary: {
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: {
        '@type': 'QuantitativeValue',
        minValue: 2400000,
        maxValue: 3500000,
        unitText: 'YEAR'
      }
    }
  };

  return (
    <div className="space-y-6 max-w-7xl pb-16">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Search className="w-7 h-7 text-purple-600" />
          <span>SEO & Search Engine Management</span>
        </h1>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchData}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition shadow-2xs cursor-pointer"
            title="Refresh SEO telemetry"
          >
            <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-sm transition disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save All Changes'}</span>
          </button>
        </div>
      </div>

      {/* 2. SEO Health Scorecard Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Score Card */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex items-center gap-4">
          <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
            <svg className="w-16 h-16 transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                className="text-slate-100"
                fill="transparent"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                stroke="currentColor"
                strokeWidth="5"
                strokeDasharray={163.36}
                strokeDashoffset={163.36 - (163.36 * audit.overallScore) / 100}
                strokeLinecap="round"
                className={audit.overallScore >= 90 ? 'text-emerald-500' : audit.overallScore >= 70 ? 'text-amber-500' : 'text-rose-500'}
                fill="transparent"
              />
            </svg>
            <span className="absolute text-base font-extrabold text-slate-900">
              {audit.overallScore}%
            </span>
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">SEO Health Score</span>
            <h3 className="text-lg font-bold text-slate-900">
              {audit.overallScore >= 90 ? 'Excellent' : audit.overallScore >= 75 ? 'Good' : 'Needs Attention'}
            </h3>
            <p className="text-xs text-slate-500">Google SERP Ready</p>
          </div>
        </div>

        {/* Total Indexed URLs */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Discoverable URLs</span>
            <Globe className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {audit.totalIndexedUrls}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>In XML Sitemap</span>
            </span>
            <a
              href="https://nexora.winpritam.dev/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-blue-600 hover:underline inline-flex items-center gap-0.5 font-medium"
            >
              <span>View</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>

        {/* Google Jobs Schema */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Structured Data</span>
            <Sparkles className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 mt-2">
            JobPosting & Org
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {settings.enableJobPostingSchema ? 'Active for Google Jobs search' : 'Disabled'}
          </p>
        </div>

        {/* Verification Status */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Search Console</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-lg font-bold text-slate-900 mt-2">
            {settings.googleSiteVerification ? 'Verified' : 'Unverified'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {settings.googleSiteVerification ? 'Google Meta Token Bound' : 'Add Google Verification'}
          </p>
        </div>
      </div>

      {/* 3. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: 'meta' as SeoTab, label: 'Meta Tags & SERP Preview', icon: Eye },
          { id: 'social' as SeoTab, label: 'Social & Open Graph', icon: Share2 },
          { id: 'verification' as SeoTab, label: 'Webmaster & Analytics', icon: ShieldCheck },
          { id: 'sitemap' as SeoTab, label: 'XML Sitemap & Robots.txt', icon: FileCode },
          { id: 'schema' as SeoTab, label: 'Schema.org Structured Data', icon: Code },
          { id: 'overrides' as SeoTab, label: 'Route Meta Overrides', icon: Layers }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold border-b-2 transition whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 4. Tab 1: Meta Tags & Live SERP Preview */}
      {activeTab === 'meta' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Settings */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Global Meta Directives</h3>
            <p className="text-xs text-slate-500">
              These tags form the foundation of your website's search engine identity and rankings.
            </p>

            <form onSubmit={handleSave} className="space-y-4 pt-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Site Primary Title *
                  </label>
                  <span className={`text-[11px] font-bold ${
                    settings.siteTitle.length >= 50 && settings.siteTitle.length <= 60
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                  }`}>
                    {settings.siteTitle.length} / 60 chars
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={settings.siteTitle}
                  onChange={e => setSettings({ ...settings, siteTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Page Title Template
                </label>
                <input
                  type="text"
                  value={settings.titleTemplate}
                  onChange={e => setSettings({ ...settings, titleTemplate: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">Use <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">%title%</code> as variable replacement.</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Meta Description *
                  </label>
                  <span className={`text-[11px] font-bold ${
                    settings.metaDescription.length >= 120 && settings.metaDescription.length <= 160
                      ? 'text-emerald-600'
                      : 'text-slate-400'
                  }`}>
                    {settings.metaDescription.length} / 160 chars
                  </span>
                </div>
                <textarea
                  rows={3}
                  required
                  value={settings.metaDescription}
                  onChange={e => setSettings({ ...settings, metaDescription: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Primary Keywords (Comma Separated)
                </label>
                <input
                  type="text"
                  value={settings.metaKeywords}
                  onChange={e => setSettings({ ...settings, metaKeywords: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Canonical Base URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={settings.canonicalBaseUrl}
                    onChange={e => setSettings({ ...settings, canonicalBaseUrl: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Robots Directives
                  </label>
                  <select
                    value={settings.robotsDirective}
                    onChange={e => setSettings({ ...settings, robotsDirective: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="index, follow">index, follow (Standard Recommended)</option>
                    <option value="noindex, follow">noindex, follow</option>
                    <option value="index, nofollow">index, nofollow</option>
                    <option value="noindex, nofollow">noindex, nofollow (Block Indexing)</option>
                  </select>
                </div>
              </div>
            </form>
          </div>

          {/* Live Google SERP Snippet Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <h4 className="text-sm font-bold text-slate-900">Google Search Result Preview</h4>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  <button
                    onClick={() => setSerpDevice('desktop')}
                    className={`p-1.5 rounded-md text-xs transition ${
                      serpDevice === 'desktop' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
                    }`}
                    title="Desktop Preview"
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setSerpDevice('mobile')}
                    className={`p-1.5 rounded-md text-xs transition ${
                      serpDevice === 'mobile' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
                    }`}
                    title="Mobile Preview"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* SERP Card simulating Google Search */}
              <div className={`p-4 rounded-xl border border-slate-200 bg-white ${serpDevice === 'mobile' ? 'max-w-xs mx-auto shadow-md' : ''}`}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-700">
                    N
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-800 font-medium">NEXORA AI</span>
                    <span className="text-[10px] text-slate-400 truncate max-w-[220px]">
                      {settings.canonicalBaseUrl || 'https://nexora.winpritam.dev'}
                    </span>
                  </div>
                </div>

                <h4 className="text-base text-[#1a0dab] font-medium hover:underline cursor-pointer line-clamp-1">
                  {settings.siteTitle || 'NEXORA AI - Intelligent Career Ecosystem'}
                </h4>

                <p className="text-xs text-[#4d5156] mt-1.5 line-clamp-2 leading-relaxed">
                  {settings.metaDescription || 'Automate your job search and resume applications across multiple platforms.'}
                </p>

                <div className="mt-3 flex items-center gap-3 text-[11px] text-[#1a0dab]">
                  <span className="hover:underline cursor-pointer">Discover Jobs</span>
                  <span>•</span>
                  <span className="hover:underline cursor-pointer">Preparation Hub</span>
                  <span>•</span>
                  <span className="hover:underline cursor-pointer">Automation</span>
                </div>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs text-slate-500 space-y-1.5">
                <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Google Snippet Scoring</span>
                </div>
                <p>
                  Title length: {settings.siteTitle.length} chars (Target: 50-60).<br />
                  Description length: {settings.metaDescription.length} chars (Target: 120-160).
                </p>
              </div>
            </div>

            {/* Audit Checklist Box */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Audit Checklist</h4>
              <div className="space-y-2">
                {audit.checks.slice(0, 4).map((c, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-xs">
                    {c.status === 'Pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : c.status === 'Warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-bold text-slate-800">{c.title}: </span>
                      <span className="text-slate-500">{c.message}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Social Media & Open Graph */}
      {activeTab === 'social' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Open Graph & Twitter Cards</h3>
            <p className="text-xs text-slate-500">
              Customize how your platform appears when links are shared on LinkedIn, WhatsApp, Slack, Facebook, and Twitter.
            </p>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Open Graph Title (og:title)
                </label>
                <input
                  type="text"
                  value={settings.ogTitle}
                  onChange={e => setSettings({ ...settings, ogTitle: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Open Graph Description (og:description)
                </label>
                <textarea
                  rows={2}
                  value={settings.ogDescription}
                  onChange={e => setSettings({ ...settings, ogDescription: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Social Banner Image URL (og:image) *
                </label>
                <input
                  type="url"
                  value={settings.ogImage}
                  onChange={e => setSettings({ ...settings, ogImage: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">Recommended size: 1200 x 630 pixels (PNG or JPG).</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Twitter Card Format
                  </label>
                  <select
                    value={settings.twitterCard}
                    onChange={e => setSettings({ ...settings, twitterCard: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="summary_large_image">summary_large_image (Large Banner)</option>
                    <option value="summary">summary (Small Thumbnail)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Twitter Site Handle
                  </label>
                  <input
                    type="text"
                    value={settings.twitterSite}
                    onChange={e => setSettings({ ...settings, twitterSite: e.target.value })}
                    placeholder="@NexoraAI"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Social Card Visual Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                <Share2 className="w-4 h-4 text-blue-600" />
                <h4 className="text-sm font-bold text-slate-900">LinkedIn / Social Feed Preview</h4>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden shadow-sm bg-white">
                <div className="h-44 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 flex items-center justify-center text-white p-4 text-center relative overflow-hidden">
                  {settings.ogImage && settings.ogImage.startsWith('http') ? (
                    <img
                      src={settings.ogImage}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={e => {
                        (e.target as any).style.display = 'none';
                      }}
                    />
                  ) : null}
                  <div className="absolute inset-0 bg-slate-900/30 flex flex-col items-center justify-center p-4">
                    <span className="font-extrabold text-lg text-white drop-shadow-md">NEXORA AI</span>
                    <span className="text-xs text-white/90 drop-shadow-sm mt-1">Intelligent Career Ecosystem</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {new URL(settings.canonicalBaseUrl || 'https://nexora.winpritam.dev').hostname}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 line-clamp-1 mt-0.5">
                    {settings.ogTitle || settings.siteTitle}
                  </h4>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                    {settings.ogDescription || settings.metaDescription}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-800">
                Preview renders with dynamic Open Graph tags automatically emitted into index headers.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. Tab 3: Search Engine Verification & Analytics */}
      {activeTab === 'verification' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 max-w-4xl">
          <div>
            <h3 className="text-base font-bold text-slate-900">Search Engine Verification & Analytics Tags</h3>
            <p className="text-xs text-slate-500 mt-1">
              Connect Google Search Console and Bing Webmaster Tools to submit your sitemap and monitor crawling telemetry.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Google Search Console Token
              </label>
              <input
                type="text"
                value={settings.googleSiteVerification}
                onChange={e => setSettings({ ...settings, googleSiteVerification: e.target.value })}
                placeholder="google_site_verification_token..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Outputs: <code className="text-slate-600">&lt;meta name="google-site-verification" content="..." /&gt;</code>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Bing Webmaster Verification (msvalidate.01)
              </label>
              <input
                type="text"
                value={settings.bingSiteVerification}
                onChange={e => setSettings({ ...settings, bingSiteVerification: e.target.value })}
                placeholder="msvalidate.01 token..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Outputs: <code className="text-slate-600">&lt;meta name="msvalidate.01" content="..." /&gt;</code>
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Google Analytics 4 Measurement ID
              </label>
              <input
                type="text"
                value={settings.googleAnalyticsId}
                onChange={e => setSettings({ ...settings, googleAnalyticsId: e.target.value })}
                placeholder="G-XXXXXXXXXX"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Google Tag Manager Container ID
              </label>
              <input
                type="text"
                value={settings.googleTagManagerId}
                onChange={e => setSettings({ ...settings, googleTagManagerId: e.target.value })}
                placeholder="GTM-XXXXXXX"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* 7. Tab 4: XML Sitemap & Robots.txt */}
      {activeTab === 'sitemap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sitemap Settings */}
          <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">XML Sitemap Generator</h3>
                <p className="text-xs text-slate-500">Live at <code className="text-blue-600 font-bold">/sitemap.xml</code></p>
              </div>
              <a
                href="https://nexora.winpritam.dev/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
              >
                <span>Live Sitemap</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="space-y-4 pt-2">
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableSitemap}
                  onChange={e => setSettings({ ...settings, enableSitemap: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Enable Dynamic XML Sitemap</span>
                  <span className="text-[11px] text-slate-500">Serves automated sitemaps following sitemaps.org 0.9 schema standard.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includeJobsInSitemap}
                  onChange={e => setSettings({ ...settings, includeJobsInSitemap: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Include Live Job Postings (/jobs/:id)</span>
                  <span className="text-[11px] text-slate-500">Dynamically aggregates newly discovered job postings into search crawl feed.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.includePreparationsInSitemap}
                  onChange={e => setSettings({ ...settings, includePreparationsInSitemap: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Include Job Preparation Packages</span>
                  <span className="text-[11px] text-slate-500">Indexes role-specific interview preparation kits for search engines.</span>
                </div>
              </label>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Crawl Frequency
                  </label>
                  <select
                    value={settings.sitemapChangeFrequency}
                    onChange={e => setSettings({ ...settings, sitemapChangeFrequency: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="hourly">hourly</option>
                    <option value="daily">daily (Recommended)</option>
                    <option value="weekly">weekly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Default Priority
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={1.0}
                    step={0.1}
                    value={settings.sitemapDefaultPriority}
                    onChange={e => setSettings({ ...settings, sitemapDefaultPriority: parseFloat(e.target.value) || 0.8 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleRegenerateSitemap}
                disabled={regeneratingSitemap}
                className="w-full mt-2 py-2.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${regeneratingSitemap ? 'animate-spin' : ''}`} />
                <span>{regeneratingSitemap ? 'Regenerating XML...' : 'Force Regenerate Sitemap XML'}</span>
              </button>
            </div>
          </div>

          {/* Robots.txt Editor */}
          <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Robots.txt Configuration</h3>
                <p className="text-xs text-slate-500">Live at <code className="text-blue-600 font-bold">/robots.txt</code></p>
              </div>
              <a
                href="https://nexora.winpritam.dev/robots.txt"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
              >
                <span>Live Robots</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Quick Presets */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] font-bold text-slate-400">Presets:</span>
              <button
                type="button"
                onClick={() => applyRobotsPreset('standard')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Standard (Protect Admin)
              </button>
              <button
                type="button"
                onClick={() => applyRobotsPreset('allowAll')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
              >
                Allow All
              </button>
            </div>

            <div>
              <textarea
                rows={10}
                value={settings.robotsTxtContent}
                onChange={e => setSettings({ ...settings, robotsTxtContent: e.target.value })}
                className="w-full p-4 bg-slate-900 text-emerald-400 font-mono text-xs rounded-xl border border-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500 leading-relaxed"
              />
            </div>
          </div>
        </div>
      )}

      {/* 8. Tab 5: Schema.org Structured Data */}
      {activeTab === 'schema' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-slate-900">Schema.org Rich Snippets Configuration</h3>
            <p className="text-xs text-slate-500">
              Provide search engines with explicit clues about the meaning of your job postings and organization.
            </p>

            <div className="space-y-4 pt-2">
              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableJobPostingSchema}
                  onChange={e => setSettings({ ...settings, enableJobPostingSchema: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Google for Jobs (JobPosting Schema)</span>
                  <span className="text-[11px] text-slate-500">Renders JSON-LD JobPosting metadata so jobs appear directly in Google Jobs search widget.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableOrganizationSchema}
                  onChange={e => setSettings({ ...settings, enableOrganizationSchema: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Organization & Knowledge Graph Schema</span>
                  <span className="text-[11px] text-slate-500">Establishes company entity branding and authority in Google Knowledge Panels.</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.enableFaqSchema}
                  onChange={e => setSettings({ ...settings, enableFaqSchema: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-900 block">FAQPage Schema for Preparation Hub</span>
                  <span className="text-[11px] text-slate-500">Injects expandable interview Q&A accordions directly into search result cards.</span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Organization Legal Name
                </label>
                <input
                  type="text"
                  value={settings.organizationName}
                  onChange={e => setSettings({ ...settings, organizationName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Organization Logo URL
                </label>
                <input
                  type="url"
                  value={settings.organizationLogo}
                  onChange={e => setSettings({ ...settings, organizationLogo: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          {/* Live JSON-LD Preview */}
          <div className="lg:col-span-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-purple-600" />
                <h4 className="text-sm font-bold text-slate-900">Live JSON-LD Snippet Preview</h4>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-bold">
                application/ld+json
              </span>
            </div>

            <pre className="p-4 bg-slate-900 text-blue-300 font-mono text-[11px] rounded-xl overflow-x-auto max-h-[460px] leading-relaxed border border-slate-800">
              {JSON.stringify(sampleJobPostingJsonLd, null, 2)}
            </pre>

            <div className="p-3 bg-purple-50 rounded-xl border border-purple-100 text-xs text-purple-800 flex items-center justify-between">
              <span>Test snippets with Google's Rich Results Tool</span>
              <a
                href="https://search.google.com/test/rich-results"
                target="_blank"
                rel="noreferrer"
                className="font-bold underline inline-flex items-center gap-1"
              >
                <span>Google Tester</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 9. Tab 6: Route Meta Overrides */}
      {activeTab === 'overrides' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Page-Specific Meta Overrides</h3>
              <p className="text-xs text-slate-500">
                Override default titles, descriptions, and keyword targets for critical landing routes.
              </p>
            </div>
            <button
              onClick={() => setIsAddOverrideOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Route Override</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Route Path</th>
                  <th className="px-5 py-3">Target Page Title</th>
                  <th className="px-5 py-3">Meta Description</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {settings.pageOverrides.map((o, index) => (
                  <tr key={index} className="hover:bg-slate-50/70 transition">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600 whitespace-nowrap">
                      {o.routePath}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold text-slate-900 max-w-xs truncate">
                      {o.pageTitle}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-sm line-clamp-1">
                      {o.metaDescription}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleDeleteOverride(o.routePath)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Delete override"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add Override Modal */}
          {isAddOverrideOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
                <h4 className="font-bold text-slate-900 text-base">Add Route Meta Override</h4>
                <form onSubmit={handleAddOverride} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Route Path *</label>
                    <input
                      type="text"
                      required
                      placeholder="/pricing or /jobs/remote"
                      value={newOverride.routePath}
                      onChange={e => setNewOverride({ ...newOverride, routePath: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Page Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="Custom Page Title"
                      value={newOverride.pageTitle}
                      onChange={e => setNewOverride({ ...newOverride, pageTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Meta Description *</label>
                    <textarea
                      rows={2}
                      required
                      placeholder="Target meta description for this URL"
                      value={newOverride.metaDescription}
                      onChange={e => setNewOverride({ ...newOverride, metaDescription: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddOverrideOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                    >
                      Add Override
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
