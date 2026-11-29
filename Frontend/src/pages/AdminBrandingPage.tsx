import React, { useState, useEffect, useRef } from 'react';
import {
  Palette,
  Upload,
  Globe,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  RotateCcw,
  Shield,
  Bot,
  Briefcase,
  GraduationCap,
  ExternalLink,
  Save,
  Laptop,
  Check
} from 'lucide-react';
import { useBranding } from '../context/BrandingContext';
import { brandingApi, defaultBranding } from '../api/brandingApi';
import type { BrandingSettings } from '../api/brandingApi';
import { showConfirmDialog } from '../utils/sweetAlert';

export const AdminBrandingPage: React.FC = () => {
  const { branding, updateBranding, resetBranding } = useBranding();

  const [form, setForm] = useState<BrandingSettings>({ ...branding });
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingFavicon, setIsUploadingFavicon] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const logoFileInputRef = useRef<HTMLInputElement>(null);
  const faviconFileInputRef = useRef<HTMLInputElement>(null);

  // Sync form when global branding updates
  useEffect(() => {
    setForm({ ...branding });
  }, [branding]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.siteName.trim()) {
      showToast('error', 'Website name cannot be empty.');
      return;
    }

    try {
      setIsSaving(true);
      const success = await updateBranding(form);
      if (success) {
        showToast('success', 'Website branding, logo & favicon updated successfully across the entire site!');
      } else {
        showToast('error', 'Failed to save branding settings.');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Error saving branding.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    const confirmed = await showConfirmDialog(
      'Restore Default Branding?',
      'This will revert your website name, logos, and color palette to system defaults.',
      'Yes, Reset',
      'Cancel'
    );
    if (!confirmed) {
      return;
    }

    try {
      setIsSaving(true);
      const success = await resetBranding();
      if (success) {
        setForm({ ...defaultBranding });
        showToast('success', 'Branding reset to default configuration.');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reset branding.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'favicon') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (type === 'logo') setIsUploadingLogo(true);
      else setIsUploadingFavicon(true);

      const url = await brandingApi.uploadAsset(file, type);
      if (type === 'logo') {
        setForm(prev => ({ ...prev, logoUrl: url }));
        showToast('success', 'Logo image uploaded successfully! Click Save Changes to apply.');
      } else {
        setForm(prev => ({ ...prev, faviconUrl: url }));
        showToast('success', 'Favicon uploaded successfully! Click Save Changes to apply.');
      }
    } catch (err: any) {
      showToast('error', err?.response?.data?.message || err?.message || 'File upload failed.');
    } finally {
      if (type === 'logo') setIsUploadingLogo(false);
      else setIsUploadingFavicon(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-8 max-w-6xl pb-12 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Palette className="w-7 h-7 text-purple-600" />
          <span>Website Name, Logo & Favicon</span>
        </h1>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={isSaving}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer disabled:opacity-50"
            title="Reset to default branding"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      {/* Toast Alert */}
      {toast && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between shadow-xs transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5 text-xs font-semibold">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Settings Inputs on Left, Real-Time Previews on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ========================================================================= */}
        {/* LEFT COLUMN: Controls & Inputs (7 Cols)                                    */}
        {/* ========================================================================= */}
        <form onSubmit={handleSave} className="lg:col-span-7 space-y-6">
          {/* Card 1: Platform Brand Identity */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Globe className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900">Brand Identity & Names</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Website Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.siteName}
                  onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                  placeholder="e.g. NEXORA AI"
                  required
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Replaces the primary platform name in the sidebar, top navbar, login screens, and page headings.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Platform Tagline / Subtitle
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder="e.g. INTELLIGENT CAREER ECOSYSTEM"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Displayed beneath the logo in navigation drawers, login cards, and meta headers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Short Monogram / Mobile Name
                  </label>
                  <input
                    type="text"
                    value={form.shortName}
                    onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                    placeholder="e.g. NEXORA"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Used on small mobile views and badges.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Admin Console Title
                  </label>
                  <input
                    type="text"
                    value={form.adminPanelTitle}
                    onChange={(e) => setForm({ ...form, adminPanelTitle: e.target.value })}
                    placeholder="e.g. Admin Console"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                  />
                  <p className="text-[10px] text-slate-400 mt-0.5">Title shown at the top of the admin panel.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Logo Management */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-purple-600" />
                <h2 className="text-base font-bold text-slate-900">Website Logo</h2>
              </div>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: '' })}
                  className="text-xs text-rose-600 hover:underline font-semibold"
                >
                  Clear Custom Logo
                </button>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Logo Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.logoUrl}
                    onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                    placeholder="https://example.com/logo.png or /uploads/branding/logo.png"
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => logoFileInputRef.current?.click()}
                    disabled={isUploadingLogo}
                    className="px-4 py-2.5 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                  </button>
                  <input
                    ref={logoFileInputRef}
                    type="file"
                    accept=".png,.jpg,.jpeg,.svg,.webp"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'logo')}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Upload transparent PNG, SVG, or WEBP logo (recommended size: 240x60px or square 120x120px). If left blank, the platform's default styled monogram badge is displayed.
                </p>
              </div>

              {/* Logo Preview Strip */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                  Active Logo Preview
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Light Preview */}
                  <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-center min-h-[70px]">
                    {form.logoUrl ? (
                      <img src={form.logoUrl} alt="Logo Preview" className="max-h-10 max-w-full object-contain" />
                    ) : (
                      <div className="flex items-center gap-2 text-slate-800 font-extrabold text-sm">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-cyan-500 text-white flex items-center justify-center">
                          <Bot className="w-4 h-4" />
                        </div>
                        <span>{form.siteName || 'NEXORA AI'}</span>
                      </div>
                    )}
                  </div>

                  {/* Dark Preview */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center min-h-[70px]">
                    {form.logoUrl ? (
                      <img src={form.logoUrl} alt="Logo Preview Dark" className="max-h-10 max-w-full object-contain" />
                    ) : (
                      <div className="flex items-center gap-2 text-white font-extrabold text-sm">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-xs">
                          <Shield className="w-4 h-4" />
                        </div>
                        <span>{form.siteName || 'NEXORA AI'}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: Favicon Management */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Laptop className="w-4 h-4 text-purple-600" />
                <h2 className="text-base font-bold text-slate-900">Browser Favicon</h2>
              </div>
              <span className="text-[11px] text-slate-400">Updates the browser tab icon</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Favicon URL or File
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.faviconUrl}
                    onChange={(e) => setForm({ ...form, faviconUrl: e.target.value })}
                    placeholder="/favicon.svg or https://example.com/favicon.ico"
                    className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => faviconFileInputRef.current?.click()}
                    disabled={isUploadingFavicon}
                    className="px-4 py-2.5 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingFavicon ? 'Uploading...' : 'Upload Favicon'}</span>
                  </button>
                  <input
                    ref={faviconFileInputRef}
                    type="file"
                    accept=".ico,.png,.svg"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, 'favicon')}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Accepts `.ico`, `.png`, or `.svg` (recommended 32x32 or 48x48 pixels).
                </p>
              </div>

              {/* Favicon Presets */}
              <div>
                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-2">
                  Quick Preset Favicons
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Default Robot SVG', url: '/favicon.svg' },
                    { label: 'Cyan Sparkle', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%2306b6d4"><path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z"/></svg>' },
                    { label: 'Indigo Shield', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%236366f1"><path d="M12 1L3 5V11C3 16.5 6.8 21.7 12 23C17.2 21.7 21 16.5 21 11V5L12 1Z"/></svg>' },
                    { label: 'Emerald Monogram', url: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%2310b981"><circle cx="12" cy="12" r="10"/><text x="12" y="16" font-size="12" font-weight="bold" fill="white" text-anchor="middle">N</text></svg>' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setForm({ ...form, faviconUrl: preset.url })}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                        form.faviconUrl === preset.url
                          ? 'bg-purple-50 border-purple-300 text-purple-700 shadow-2xs'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <img src={preset.url} alt="" className="w-3.5 h-3.5 object-contain" />
                      <span>{preset.label}</span>
                      {form.faviconUrl === preset.url && <Check className="w-3 h-3 text-purple-600" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Footer Copyright & Support */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Shield className="w-4 h-4 text-purple-600" />
              <h2 className="text-base font-bold text-slate-900">Footer, Copyright & Contact</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Footer Copyright Line
                </label>
                <input
                  type="text"
                  value={form.footerCopyright}
                  onChange={(e) => setForm({ ...form, footerCopyright: e.target.value })}
                  placeholder="e.g. NEXORA AI. All rights reserved to Subrata Roy."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Shown in the global footer at the bottom of candidate and authentication pages.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Support Email Address
                </label>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  placeholder="e.g. support@nexora-ai.com"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600 transition"
                />
              </div>
            </div>
          </div>

          {/* Bottom Sticky Action Bar */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={handleReset}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Reset Defaults
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save & Apply Everywhere</span>
            </button>
          </div>
        </form>

        {/* ========================================================================= */}
        {/* RIGHT COLUMN: Live Real-Time Previews (5 Cols)                             */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 space-y-6">
          {/* Preview 1: Browser Tab Simulation */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-purple-600" /> Live Browser Tab
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                Active DOM Preview
              </span>
            </div>

            {/* Browser Window Frame */}
            <div className="rounded-2xl border border-slate-300 bg-slate-100 overflow-hidden shadow-xs">
              {/* Chrome-like Tab Bar */}
              <div className="bg-slate-200 px-3 pt-2 pb-0 flex items-center gap-2">
                <div className="flex items-center gap-1.5 pb-1.5 px-1">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>

                {/* Tab */}
                <div className="bg-white rounded-t-xl px-3 py-1.5 text-xs font-semibold text-slate-800 flex items-center gap-2 border-t border-x border-slate-300 shadow-2xs max-w-[220px] truncate">
                  {form.faviconUrl ? (
                    <img src={form.faviconUrl} alt="Favicon" className="w-3.5 h-3.5 object-contain shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded bg-blue-600 text-white text-[8px] flex items-center justify-center font-bold">
                      N
                    </div>
                  )}
                  <span className="truncate">{form.siteName || 'NEXORA AI'} - {form.tagline || 'Career'}</span>
                </div>
              </div>

              {/* URL Address Bar */}
              <div className="bg-white p-2 border-b border-slate-200 flex items-center gap-2">
                <div className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] font-mono text-slate-500 truncate">
                  https://nexora.winpritam.dev/jobs
                </div>
              </div>

              {/* Tab Content Placeholder */}
              <div className="p-4 bg-slate-50 text-center text-xs text-slate-400 font-medium">
                Live page renders with dynamic title and favicon
              </div>
            </div>
          </div>

          {/* Preview 2: Candidate Sidebar Brand Card */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" /> Sidebar Header Preview
            </span>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs">
              <div className="flex items-center gap-3">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="h-10 max-w-[120px] object-contain shrink-0" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-cyan-500 text-white shadow-md shadow-brand-500/20 shrink-0">
                    <Bot className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-black text-slate-900 tracking-wide text-base truncate">
                    <span>{form.siteName || 'NEXORA AI'}</span>
                    <Sparkles className="h-3.5 w-3.5 text-brand-500 shrink-0" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate block">
                    {form.tagline || 'INTELLIGENT CAREER ECOSYSTEM'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Preview 3: Mobile Header & Global Footer */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs space-y-3">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <Globe className="w-3.5 h-3.5 text-purple-600" /> Global Footer Preview
            </span>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800">
                  © {new Date().getFullYear()} {form.siteName || 'NEXORA AI'}
                </span>
                <span className="text-slate-400 font-mono text-[11px]">{form.supportEmail}</span>
              </div>
              <p className="text-[11px] text-slate-500">{form.footerCopyright}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminBrandingPage;

