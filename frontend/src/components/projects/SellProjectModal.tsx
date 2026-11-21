import React, { useState, useEffect } from 'react';
import {
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  FolderKanban,
  Code2,
  DollarSign,
  FileCode,
  FileText,
  Database,
  Image as ImageIcon,
  ExternalLink,
  HelpCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { GithubIcon } from '../common/Icons';
import { projectsApi } from '../../api/projectsApi';
import type { ProjectCategory, ProjectProduct, SubmitProjectPayload } from '../../types/projects';
import { showSuccessAlert, showErrorAlert } from '../../utils/sweetAlert';

interface SellProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categories: ProjectCategory[];
  editingProject?: ProjectProduct | null;
}

export const SellProjectModal: React.FC<SellProjectModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  categories,
  editingProject,
}) => {
  const [step, setStep] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingZip, setUploadingZip] = useState<boolean>(false);
  const [uploadingThumbnail, setUploadingThumbnail] = useState<boolean>(false);
  const [uploadingDoc, setUploadingDoc] = useState<boolean>(false);
  const [uploadingScreenshot, setUploadingScreenshot] = useState<boolean>(false);

  // Form State
  const [title, setTitle] = useState<string>('');
  const [shortDescription, setShortDescription] = useState<string>('');
  const [overviewDescription, setOverviewDescription] = useState<string>('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [technologies, setTechnologies] = useState<string>('');
  const [featuresList, setFeaturesList] = useState<string>('');
  const [systemRequirements, setSystemRequirements] = useState<string>('');
  const [deliverablesIncluded, setDeliverablesIncluded] = useState<string>('');
  const [difficultyLevel, setDifficultyLevel] = useState<string>('Intermediate');

  // Links & Media
  const [demoVideoUrl, setDemoVideoUrl] = useState<string>('');
  const [livePreviewUrl, setLivePreviewUrl] = useState<string>('');
  const [githubUrl, setGithubUrl] = useState<string>('');
  const [thumbnailUrl, setThumbnailUrl] = useState<string>('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [newScreenshotUrl, setNewScreenshotUrl] = useState<string>('');

  // Pricing & License
  const [priceInInr, setPriceInInr] = useState<number>(499);
  const [originalPriceInInr, setOriginalPriceInInr] = useState<number>(999);
  const [licenseType, setLicenseType] = useState<string>('Standard License');
  const [customLicenseDetails, setCustomLicenseDetails] = useState<string>('');

  // Files
  const [zipFileUrl, setZipFileUrl] = useState<string>('');
  const [documentationUrl, setDocumentationUrl] = useState<string>('');
  const [installationGuide, setInstallationGuide] = useState<string>('');
  const [databaseFileUrl, setDatabaseFileUrl] = useState<string>('');

  useEffect(() => {
    if (editingProject) {
      setTitle(editingProject.title);
      setShortDescription(editingProject.shortDescription || editingProject.subtitle);
      setOverviewDescription(editingProject.overviewDescription);
      setCategoryId(editingProject.categoryId);
      setTechnologies(editingProject.technologies);
      setFeaturesList(editingProject.featuresList);
      setSystemRequirements(editingProject.systemRequirements);
      setDeliverablesIncluded(editingProject.deliverablesIncluded);
      setDifficultyLevel(editingProject.difficultyLevel || 'Intermediate');
      setDemoVideoUrl(editingProject.demoVideoUrl || '');
      setLivePreviewUrl(editingProject.livePreviewUrl || '');
      setGithubUrl(editingProject.githubUrl || '');
      setThumbnailUrl(editingProject.thumbnailUrl);
      setScreenshots(editingProject.screenshots || []);
      setPriceInInr(editingProject.priceInInr);
      setOriginalPriceInInr(editingProject.originalPriceInInr || editingProject.priceInInr);
      setLicenseType(editingProject.licenseType || 'Standard License');
      setCustomLicenseDetails(editingProject.customLicenseDetails || '');
      setZipFileUrl(editingProject.zipFileUrl || '');
      setDocumentationUrl(editingProject.documentationUrl || '');
      setInstallationGuide(editingProject.installationGuide || '');
      setDatabaseFileUrl(editingProject.databaseFileUrl || '');
    } else {
      resetForm();
    }
  }, [editingProject, isOpen, categories]);

  const resetForm = () => {
    setStep(1);
    setTitle('');
    setShortDescription('');
    setOverviewDescription('');
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setTechnologies('');
    setFeaturesList('');
    setSystemRequirements('Node.js >= 18.0, Modern Browser (Chrome, Firefox, Safari)');
    setDeliverablesIncluded('Full Source Code (ZIP), Setup Documentation, Readme Guide');
    setDifficultyLevel('Intermediate');
    setDemoVideoUrl('');
    setLivePreviewUrl('');
    setGithubUrl('');
    setThumbnailUrl('https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80');
    setScreenshots([]);
    setPriceInInr(499);
    setOriginalPriceInInr(999);
    setLicenseType('Standard License');
    setCustomLicenseDetails('');
    setZipFileUrl('');
    setDocumentationUrl('');
    setInstallationGuide('');
    setDatabaseFileUrl('');
  };

  if (!isOpen) return null;

  const discountPercent = originalPriceInInr > priceInInr
    ? Math.round((1 - priceInInr / originalPriceInInr) * 100)
    : 0;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'zip' | 'thumb' | 'doc' | 'screen') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (target === 'zip') setUploadingZip(true);
      if (target === 'thumb') setUploadingThumbnail(true);
      if (target === 'doc') setUploadingDoc(true);
      if (target === 'screen') setUploadingScreenshot(true);

      const res = await projectsApi.uploadFile(file);
      if (res?.url) {
        if (target === 'zip') setZipFileUrl(res.url);
        if (target === 'thumb') setThumbnailUrl(res.url);
        if (target === 'doc') setDocumentationUrl(res.url);
        if (target === 'screen') setScreenshots(prev => [...prev, res.url]);
      }
    } catch (err: any) {
      showErrorAlert(err.message || 'File upload failed. Please try a valid file.');
    } finally {
      setUploadingZip(false);
      setUploadingThumbnail(false);
      setUploadingDoc(false);
      setUploadingScreenshot(false);
    }
  };

  const handleAddScreenshotUrl = () => {
    if (newScreenshotUrl.trim() && !screenshots.includes(newScreenshotUrl.trim())) {
      setScreenshots(prev => [...prev, newScreenshotUrl.trim()]);
      setNewScreenshotUrl('');
    }
  };

  const handleRemoveScreenshot = (index: number) => {
    setScreenshots(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !shortDescription.trim() || !overviewDescription.trim()) {
      showErrorAlert('Please provide project title, short description, and overview.');
      return;
    }
    if (!categoryId) {
      showErrorAlert('Please select a valid project category.');
      return;
    }
    if (priceInInr < 0) {
      showErrorAlert('Price cannot be negative.');
      return;
    }

    const payload: SubmitProjectPayload = {
      title: title.trim(),
      shortDescription: shortDescription.trim(),
      overviewDescription: overviewDescription.trim(),
      categoryId,
      technologies: technologies.trim() || 'React, Node.js',
      featuresList: featuresList.trim() || 'Authentication, Responsive UI, Clean Architecture',
      systemRequirements,
      deliverablesIncluded,
      difficultyLevel,
      demoVideoUrl,
      livePreviewUrl,
      githubUrl,
      priceInInr,
      originalPriceInInr: originalPriceInInr > priceInInr ? originalPriceInInr : undefined,
      licenseType,
      customLicenseDetails,
      thumbnailUrl: thumbnailUrl.trim() || 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80',
      screenshots,
      zipFileUrl,
      documentationUrl,
      installationGuide,
      databaseFileUrl,
    };

    try {
      setSubmitting(true);
      if (editingProject) {
        await projectsApi.resubmitProject(editingProject.id, payload);
        await showSuccessAlert('Project Resubmitted!', 'Your modified project was submitted to the admin team for review.');
      } else {
        await projectsApi.submitProject(payload);
        await showSuccessAlert('Project Submitted!', 'Your project is now in "Pending Review". The admin team will review and publish it.');
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      showErrorAlert(err.message || 'Submission failed. Please check your fields and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-xs">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {editingProject ? '✏️ Edit & Resubmit Project' : '🚀 Sell Your Project on NEXORA AI'}
              </h2>
              <p className="text-xs text-blue-100">
                Monetize your code with thousands of verified developers &amp; students.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white/80 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Feedback Banner if editing */}
        {editingProject?.adminFeedback && (
          <div className="mx-6 mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold">Admin Feedback / Requested Changes:</p>
              <p className="mt-1 text-slate-700">{editingProject.adminFeedback}</p>
            </div>
          </div>
        )}

        {/* Step Progress Indicators */}
        <div className="px-6 pt-5 pb-3 border-b border-slate-100 flex items-center justify-between">
          {[
            { num: 1, label: 'Overview' },
            { num: 2, label: 'Tech & Features' },
            { num: 3, label: 'Pricing & License' },
            { num: 4, label: 'Files & Media' },
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2 text-xs font-bold transition-colors ${
                step === s.num
                  ? 'text-blue-600'
                  : step > s.num
                  ? 'text-emerald-600'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  step === s.num
                    ? 'bg-blue-600 text-white'
                    : step > s.num
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 max-h-[62vh] overflow-y-auto space-y-5">
            {/* STEP 1: Basic Information */}
            {step === 1 && (
              <div className="space-y-4 animate-in fade-in">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Project Name / Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. AI-Powered Healthcare Diagnostics Portal"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Short Catchy Description <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="e.g. Complete full-stack React & FastAPI portal with automated patient triage and Stripe payments."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Displayed on the marketplace card preview.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Project Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Difficulty Level
                    </label>
                    <select
                      value={difficultyLevel}
                      onChange={(e) => setDifficultyLevel(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    >
                      <option value="Beginner">Beginner (College / Starter)</option>
                      <option value="Intermediate">Intermediate (Production Ready)</option>
                      <option value="Advanced">Advanced (Enterprise / AI Scale)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Detailed Project Overview <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={overviewDescription}
                    onChange={(e) => setOverviewDescription(e.target.value)}
                    placeholder="Provide a comprehensive explanation of what problem the project solves, its architecture, backend design, and key benefits..."
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Tech Stack & Features */}
            {step === 2 && (
              <div className="space-y-4 animate-in fade-in">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Technology Stack <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={technologies}
                    onChange={(e) => setTechnologies(e.target.value)}
                    placeholder="e.g. React 19, TypeScript, ASP.NET Core 10, Tailwind CSS, PostgreSQL, Docker"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Separate technologies with commas.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Key Features List <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={featuresList}
                    onChange={(e) => setFeaturesList(e.target.value)}
                    placeholder="Enter each feature on a new line:
• Real-time WebSocket notifications
• Multi-tenant role-based access control
• Automated PDF report generation"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Live Preview URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={livePreviewUrl}
                      onChange={(e) => setLivePreviewUrl(e.target.value)}
                      placeholder="https://my-demo-app.vercel.app"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      GitHub Repository URL (Optional)
                    </label>
                    <input
                      type="url"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      placeholder="https://github.com/username/project-repo"
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Demo Video or Walkthrough URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={demoVideoUrl}
                    onChange={(e) => setDemoVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... or Loom walkthrough"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    System Requirements &amp; Pre-requisites
                  </label>
                  <input
                    type="text"
                    value={systemRequirements}
                    onChange={(e) => setSystemRequirements(e.target.value)}
                    placeholder="e.g. Node.js >= 18, Python 3.11+, 4GB RAM minimum"
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>
              </div>
            )}

            {/* STEP 3: Pricing & License */}
            {step === 3 && (
              <div className="space-y-4 animate-in fade-in">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Selling Price (INR ₹) <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="10"
                        required
                        value={priceInInr}
                        onChange={(e) => setPriceInInr(Number(e.target.value))}
                        className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">Set to 0 if offering as a Free Open-Source project.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Original Price (Optional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="10"
                        value={originalPriceInInr}
                        onChange={(e) => setOriginalPriceInInr(Number(e.target.value))}
                        className="w-full pl-8 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                      />
                    </div>
                    {discountPercent > 0 && (
                      <span className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Calculated Discount: {discountPercent}% OFF
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-blue-900">Marketplace Commission &amp; Net Earnings</p>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      Platform fee: 10% • Your net earnings per sale: <strong className="text-emerald-700">₹{Math.max(0, Math.round(priceInInr * 0.9))}</strong>
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-white rounded-lg text-xs font-bold text-blue-700 shadow-2xs">
                    90% Payout
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    License Type
                  </label>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  >
                    <option value="Standard License">Standard Single-End License (Personal / Academic)</option>
                    <option value="Commercial License">Commercial License (Unlimited Commercial Deployments)</option>
                    <option value="Extended Developer License">Extended Developer License (Resell &amp; Modify)</option>
                    <option value="Custom License">Custom Terms</option>
                  </select>
                </div>

                {licenseType === 'Custom License' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Custom License Details
                    </label>
                    <textarea
                      rows={2}
                      value={customLicenseDetails}
                      onChange={(e) => setCustomLicenseDetails(e.target.value)}
                      placeholder="Specify your redistribution, copyright, or attribution rules..."
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: Files & Media */}
            {step === 4 && (
              <div className="space-y-5 animate-in fade-in">
                {/* Thumbnail Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Cover / Thumbnail Image <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={thumbnailUrl}
                      onChange={(e) => setThumbnailUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/... or upload image"
                      className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                    <label className="px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingThumbnail ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'thumb')}
                      />
                    </label>
                  </div>
                  {thumbnailUrl && (
                    <div className="mt-2 w-36 h-20 rounded-xl border border-slate-200 overflow-hidden bg-slate-100">
                      <img src={thumbnailUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                {/* Multiple Screenshots */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Project Screenshots Gallery
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={newScreenshotUrl}
                      onChange={(e) => setNewScreenshotUrl(e.target.value)}
                      placeholder="Paste image URL..."
                      className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                    <button
                      type="button"
                      onClick={handleAddScreenshotUrl}
                      className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
                    >
                      Add URL
                    </button>
                    <label className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingScreenshot ? 'Uploading...' : 'Upload Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'screen')}
                      />
                    </label>
                  </div>

                  {screenshots.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {screenshots.map((s, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-100">
                          <img src={s} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemoveScreenshot(idx)}
                            className="absolute top-1 right-1 p-1 bg-rose-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition shadow-xs"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* ZIP Archive Deliverable */}
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                  <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-blue-600" />
                    <span>Project Source Code (ZIP File)</span>
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Buyers will only get access to download this file AFTER verified payment.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={zipFileUrl}
                      onChange={(e) => setZipFileUrl(e.target.value)}
                      placeholder="/uploads/marketplace/my-source.zip or Cloud link"
                      className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                    />
                    <label className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition shrink-0 shadow-xs">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingZip ? 'Uploading ZIP...' : 'Upload ZIP'}</span>
                      <input
                        type="file"
                        accept=".zip,.rar,.tar,.gz"
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, 'zip')}
                      />
                    </label>
                  </div>
                </div>

                {/* Documentation PDF & Installation Guide */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <span>Project Report / Doc (PDF)</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={documentationUrl}
                        onChange={(e) => setDocumentationUrl(e.target.value)}
                        placeholder="Documentation PDF link..."
                        className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                      />
                      <label className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold cursor-pointer hover:bg-emerald-100 shrink-0">
                        <span>{uploadingDoc ? '...' : 'PDF'}</span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'doc')}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Database className="w-4 h-4 text-amber-600" />
                      <span>Database File (Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={databaseFileUrl}
                      onChange={(e) => setDatabaseFileUrl(e.target.value)}
                      placeholder=".sql / .db dump link..."
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900"
                    />
                  </div>
                </div>

                {/* Installation Guide Text */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Step-by-Step Installation &amp; Setup Guide
                  </label>
                  <textarea
                    rows={3}
                    value={installationGuide}
                    onChange={(e) => setInstallationGuide(e.target.value)}
                    placeholder="Provide clear setup instructions:
1. Run `npm install` or `pip install -r requirements.txt`
2. Configure `.env` with your API keys
3. Execute `dotnet run` or `npm run dev` to launch"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Controls */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(prev => prev - 1)}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
            )}

            <div className="flex items-center gap-2">
              {step < 4 ? (
                <button
                  type="button"
                  onClick={() => setStep(prev => prev + 1)}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition shadow-md disabled:opacity-50"
                >
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>{submitting ? 'Submitting Project...' : editingProject ? 'Save & Resubmit' : 'Submit Project For Review'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
