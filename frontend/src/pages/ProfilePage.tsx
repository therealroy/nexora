import React, { useState, useEffect, useRef } from 'react';
import {
  UserCheck,
  FileText,
  Upload,
  Sparkles,
  Save,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  Globe,
  Clock,
  DollarSign,
  Download,
  Edit3,
  Gauge,
  Award,
  TrendingUp,
  BarChart3,
  Zap,
  Check,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  Camera,
  Trash2,
  FilePlus,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { profileApi } from '../api/profileApi';
import { resumeApi } from '../api/resumeApi';
import { useAuth } from '../auth/AuthContext';
import { ResumeBuilderModal } from '../components/profile/ResumeBuilderModal';
import type { GetProfileResponse, ResumeResponse, AtsScoreResponse } from '../types';

export const ProfilePage: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [showResumeBuilder, setShowResumeBuilder] = useState(false);
  const [profile, setProfile] = useState<GetProfileResponse | null>(null);
  const [activeResume, setActiveResume] = useState<ResumeResponse | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const resumeFileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingResumeText, setSavingResumeText] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // AI ATS Score state
  const [atsScore, setAtsScore] = useState<AtsScoreResponse | null>(null);
  const [calculatingAts, setCalculatingAts] = useState(false);
  const [showAtsReport, setShowAtsReport] = useState(false);

  // Dynamic text editor collapsible state
  const [showTextEditor, setShowTextEditor] = useState(true);

  const openDocument = async (fileName: string) => {
    try {
      const blob = await resumeApi.downloadFile(fileName);

      // Check if server returned an HTML error page or JSON instead of file
      if (blob.type && (blob.type.includes('text/html') || blob.type.includes('application/json'))) {
        const text = await blob.text();
        setMessage({
          text: 'Unable to load document: ' + (text.length < 200 ? text : 'File not available on server'),
          type: 'error'
        });
        return;
      }

      const isPdf = fileName.toLowerCase().endsWith('.pdf');
      const pdfBlob = isPdf ? new Blob([blob], { type: 'application/pdf' }) : blob;
      const url = window.URL.createObjectURL(pdfBlob);

      if (isPdf) {
        const newWindow = window.open(url, '_blank');
        if (!newWindow) {
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 60000);
    } catch (err: any) {
      setMessage({ text: 'Error opening document: ' + (err?.message || 'Unknown error'), type: 'error' });
    }
  };

  const handleCalculateAts = async () => {
    try {
      setCalculatingAts(true);
      setMessage(null);
      const textToAnalyze = resumeText.trim() || activeResume?.RAW_TEXT;
      const res = await resumeApi.calculateAtsScore(textToAnalyze);
      if (res && res.data) {
        setAtsScore(res.data);
        setShowAtsReport(true);
      }
    } catch (err: any) {
      setMessage({ text: 'Failed to calculate ATS score: ' + (err?.message || 'Unknown error'), type: 'error' });
    } finally {
      setCalculatingAts(false);
    }
  };

  // Profile Form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [experienceYears, setExperienceYears] = useState<number>(0);
  const [noticePeriodDays, setNoticePeriodDays] = useState<number>(30);
  const [expectedSalary, setExpectedSalary] = useState<number>(0);
  const [workAuth, setWorkAuth] = useState('Authorized');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const [profRes, resumeRes] = await Promise.all([
        profileApi.getProfile(),
        resumeApi.getActiveResume().catch(() => null)
      ]);

      if (profRes) {
        const p = (profRes as any).data?.data || (profRes as any).data || profRes;
        if (p && (p.FULL_NAME !== undefined || p.EMAIL !== undefined)) {
          setProfile(p);
          const nameVal = p.FULL_NAME || '';
          const isValidName = /^[a-zA-Z\s\.\-']+$/.test(nameVal);
          const fallbackName = p.EMAIL ? p.EMAIL.split('@')[0].replace(/\./g, ' ') : 'Subrata Roy';
          setFullName(isValidName ? nameVal : fallbackName);
          setPhone(p.PHONE || '');
          setLocation(p.CURRENT_LOCATION || '');
          setExperienceYears(p.TOTAL_EXPERIENCE_YEARS || 0);
          setNoticePeriodDays(p.NOTICE_PERIOD_DAYS !== undefined ? p.NOTICE_PERIOD_DAYS : 30);
          setExpectedSalary(p.EXPECTED_SALARY || 0);
          setWorkAuth(p.WORK_AUTHORIZATION || 'Authorized');
          setLinkedInUrl(p.LINKEDIN_URL || '');
          setGithubUrl(p.GITHUB_URL || '');
          setPortfolioUrl(p.PORTFOLIO_URL || '');
          if (p.PROFILE_PICTURE_URL) {
            setProfilePhoto(p.PROFILE_PICTURE_URL);
            updateUser({ picture: p.PROFILE_PICTURE_URL });
          } else if (user?.picture) {
            setProfilePhoto(user.picture);
          }
        }
      }

      if (resumeRes) {
        const r = (resumeRes as any).data?.data || (resumeRes as any).data || resumeRes;
        if (r && (r.RESUME_ID || r.ORIGINAL_FILE_NAME)) {
          setActiveResume(r);
          setResumeText(r.RAW_TEXT || '');
        } else {
          setActiveResume(null);
        }
      }
    } catch (err: any) {
      console.error('Failed to load profile data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'Please select a valid image file (JPG, PNG, WEBP).', type: 'error' });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage({ text: 'Image size exceeds 5MB limit.', type: 'error' });
      return;
    }

    try {
      setUploadingPhoto(true);
      setMessage(null);
      const res = await profileApi.uploadPhoto(file);
      const newUrl = res?.data?.photoUrl;
      if (newUrl) {
        setProfilePhoto(newUrl);
        updateUser({ picture: newUrl });
        setMessage({ text: 'Profile headshot photo uploaded & updated successfully!', type: 'success' });
      }
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.message || err?.message || 'Failed to upload photo.', type: 'error' });
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const handleRemovePhoto = async () => {
    try {
      setUploadingPhoto(true);
      setMessage(null);
      await profileApi.deletePhoto();
      setProfilePhoto(null);
      updateUser({ picture: undefined });
      setMessage({ text: 'Profile photo removed. Reverted to default avatar.', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.message || err?.message || 'Failed to remove photo.', type: 'error' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      setSaving(true);
      await profileApi.updateProfile({
        FULL_NAME: fullName,
        PHONE: phone,
        CURRENT_LOCATION: location,
        TOTAL_EXPERIENCE_YEARS: experienceYears,
        NOTICE_PERIOD_DAYS: noticePeriodDays,
        EXPECTED_SALARY: expectedSalary,
        WORK_AUTHORIZATION: workAuth,
        LINKEDIN_URL: linkedInUrl,
        GITHUB_URL: githubUrl,
        PORTFOLIO_URL: portfolioUrl,
        PROFILE_PICTURE_URL: profilePhoto || undefined
      });
      setMessage({ text: 'Profile information updated successfully!', type: 'success' });
      await fetchProfileData();
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.message || 'Failed to update profile.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveResumeText = async () => {
    setMessage(null);
    try {
      setSavingResumeText(true);
      const res = await resumeApi.updateActiveResumeText(resumeText);
      if (res?.data) {
        setActiveResume(res.data);
        if (res.data.RAW_TEXT) setResumeText(res.data.RAW_TEXT);
      }
      setMessage({ text: 'Resume text & extracted profile fields updated successfully!', type: 'success' });
      await fetchProfileData();
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.message || 'Failed to update resume text.', type: 'error' });
    } finally {
      setSavingResumeText(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMessage(null);
    try {
      setUploading(true);
      const res = await resumeApi.uploadResume(file);
      const data = (res as any)?.data?.data || (res as any)?.data;
      if (data?.RAW_TEXT) {
        setResumeText(data.RAW_TEXT);
      }
      setMessage({ text: 'Resume uploaded and details auto-extracted successfully!', type: 'success' });
      await fetchProfileData();
    } catch (err: any) {
      setMessage({ text: err?.response?.data?.message || 'Failed to upload resume.', type: 'error' });
    } finally {
      setUploading(false);
      if (resumeFileInputRef.current) resumeFileInputRef.current.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-8 h-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Alert / Feedback Notification */}
      {message && (
        <div
          className={`p-4 rounded-2xl flex items-center space-x-3 text-sm font-medium shadow-xs transition-all animate-in fade-in ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TOP SECTION: RESUME MASTER FILE & SUITE (Compact Modern Design)          */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3.5">
        {/* Master File Card Header - Compact */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-2xs flex-shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Resume Master File</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-mono font-semibold">
                  Interactive Side View
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Live preview, AI resume studio & dynamic profile content editor.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 self-start sm:self-auto">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-[11px] font-semibold">
              v{activeResume?.VERSION_NUMBER || 1} Active
            </span>
          </div>
        </div>

        {/* 3 Core Action Cards in a Compact Responsive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
          {/* Card 1: Uploaded Resume File (Blue/Brand Accent) */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-br from-sky-50/70 via-blue-50/30 to-white border border-sky-100 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-sky-300 transition-all">
            <div className="flex items-start space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-sky-600 text-white shadow-2xs flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                  Uploaded Resume File
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 truncate mt-0.5" title={activeResume?.ORIGINAL_FILE_NAME || 'Subrata_Roy_Resume.docx'}>
                  {activeResume?.ORIGINAL_FILE_NAME || 'Subrata_Roy_Resume.docx'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  v{activeResume?.VERSION_NUMBER || 1} • {activeResume?.FILE_SIZE ? (activeResume.FILE_SIZE / 1024).toFixed(1) : '25.7'} KB
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-0.5">
              <button
                type="button"
                onClick={() => openDocument(activeResume?.ORIGINAL_FILE_NAME || 'Subrata_Roy_Resume.docx')}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Open</span>
              </button>

              <button
                type="button"
                onClick={() => resumeFileInputRef.current?.click()}
                disabled={uploading}
                className="py-1.5 px-2.5 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-700 text-xs font-semibold transition-colors flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
                title="Upload replacement resume file"
              >
                {uploading ? (
                  <div className="w-3 h-3 border-2 border-sky-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Upload className="w-3 h-3" />
                    <span>Upload</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Card 2: AI Resume Builder (Green/Emerald Accent) */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-br from-emerald-50/70 via-teal-50/30 to-white border border-emerald-100 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-emerald-300 transition-all">
            <div className="flex items-start space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white shadow-2xs flex items-center justify-center flex-shrink-0">
                <FilePlus className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                  AI Resume Builder
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 truncate">
                  Create or customize resume
                </div>
                <div className="text-[10px] text-emerald-700 mt-0.5 truncate">
                  ATS-optimized studio & presets
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowResumeBuilder(true)}
              className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center justify-center space-x-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-emerald-200" />
              <span>Build New</span>
            </button>
          </div>

          {/* Card 3: Resume ATS Analyzer (Purple Accent) */}
          <div className="p-3 sm:p-3.5 rounded-xl bg-gradient-to-br from-purple-50/70 via-indigo-50/30 to-white border border-purple-100 shadow-2xs flex flex-col justify-between space-y-2.5 hover:border-purple-300 transition-all">
            <div className="flex items-start space-x-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-purple-600 text-white shadow-2xs flex items-center justify-center flex-shrink-0">
                <Gauge className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-800">
                  Resume ATS Analyzer
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5 truncate">
                  {atsScore ? `ATS Score: ${atsScore.OVERALL_SCORE}/100` : 'AI compatibility analysis'}
                </div>
                <div className="text-[10px] text-purple-700 mt-0.5 truncate">
                  {atsScore ? atsScore.RATING : 'Keyword density & format check'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (atsScore) {
                  setShowAtsReport(prev => !prev);
                } else {
                  handleCalculateAts();
                }
              }}
              disabled={calculatingAts}
              className="w-full py-1.5 px-2.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-2xs transition-colors flex items-center justify-center space-x-1 cursor-pointer disabled:opacity-50"
            >
              {calculatingAts ? (
                <>
                  <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Calculating...</span>
                </>
              ) : (
                <>
                  <Gauge className="w-3 h-3 text-purple-200" />
                  <span>{atsScore ? (showAtsReport ? 'Hide Report' : 'View Report') : 'Calculate'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hidden Resume File Input for Card 1 */}
        <input
          type="file"
          ref={resumeFileInputRef}
          accept=".pdf,.docx,.doc,.txt,.md"
          onChange={handleFileUpload}
          className="hidden"
          disabled={uploading}
        />
      </div>

      {/* AI ATS Score Evaluation Card (Expands when calculated) */}
      {showAtsReport && atsScore && (
        <div className="bg-white border-2 border-purple-200 rounded-3xl p-6 sm:p-8 shadow-lg shadow-purple-500/5 space-y-6 transition-all animate-in fade-in slide-in-from-top-2">
          {/* Header of ATS card */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-start sm:items-center space-x-4">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex flex-col items-center justify-center shadow-md shadow-purple-500/20">
                  <span className="text-2xl font-black">{atsScore.OVERALL_SCORE}</span>
                  <span className="text-[9px] uppercase tracking-wider font-semibold opacity-80">/ 100</span>
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-xl font-bold text-slate-900">AI ATS Compatibility Index</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                    atsScore.OVERALL_SCORE >= 85
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : atsScore.OVERALL_SCORE >= 70
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    {atsScore.RATING}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 max-w-xl">
                  {atsScore.SUMMARY}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowAtsReport(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors self-start sm:self-auto"
              title="Close ATS Report"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 4 Dimension Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Keywords Match */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Keywords Match</span>
                <span className="text-sm font-extrabold text-purple-700">{atsScore.KEYWORDS_MATCH?.SCORE ?? 90}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-purple-600 rounded-full transition-all duration-500"
                  style={{ width: `${atsScore.KEYWORDS_MATCH?.SCORE ?? 90}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {atsScore.KEYWORDS_MATCH?.DESCRIPTION || 'Core tech terms matched cleanly.'}
              </p>
            </div>

            {/* Format & Structure */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Format Structure</span>
                <span className="text-sm font-extrabold text-indigo-700">{atsScore.FORMAT_STRUCTURE?.SCORE ?? 88}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                  style={{ width: `${atsScore.FORMAT_STRUCTURE?.SCORE ?? 88}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {atsScore.FORMAT_STRUCTURE?.DESCRIPTION || 'Standard heading hierarchies compliant.'}
              </p>
            </div>

            {/* Impact & Metrics */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Impact Metrics</span>
                <span className="text-sm font-extrabold text-emerald-700">{atsScore.IMPACT_METRICS?.SCORE ?? 80}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                  style={{ width: `${atsScore.IMPACT_METRICS?.SCORE ?? 80}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {atsScore.IMPACT_METRICS?.DESCRIPTION || 'Measurable engineering achievements.'}
              </p>
            </div>

            {/* Readability */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Readability</span>
                <span className="text-sm font-extrabold text-blue-700">{atsScore.READABILITY?.SCORE ?? 92}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${atsScore.READABILITY?.SCORE ?? 92}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {atsScore.READABILITY?.DESCRIPTION || 'Clear parser tokenization without glyphs.'}
              </p>
            </div>
          </div>

          {/* Detected Keywords Chips & Improvement Tips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Detected ATS Keywords ({atsScore.DETECTED_KEYWORDS?.length || 0})
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {atsScore.DETECTED_KEYWORDS?.map((kw, i) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/80 text-[11px] font-medium"
                  >
                    ✓ {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-2">
                Actionable Optimization Tips
              </h4>
              <ul className="space-y-1.5">
                {atsScore.IMPROVEMENT_TIPS?.map((tip, i) => (
                  <li key={i} className="text-xs text-slate-600 flex items-start space-x-2">
                    <span className="text-indigo-600 font-bold">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MAIN TWO-COLUMN GRID: Left Profile Info, Right Dynamic Resume Content     */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Personal & Experience Form (2 Columns) */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 tracking-tight">Personal & Experience Info</h3>
            <p className="text-xs text-slate-500">Auto-extracted from your resume or manually editable below.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-semibold">
            Live Profile
          </span>
        </div>

        {/* User Photo Upload & Edit Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-50 via-sky-50/30 to-slate-50 border border-slate-200/90 flex flex-col sm:flex-row items-center gap-5">
          <div className="relative group shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-white shadow-md bg-gradient-to-tr from-brand-600 via-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl relative">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={fullName || 'Profile Headshot'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-3xl font-extrabold uppercase tracking-wider">
                  {(fullName || user?.fullName || user?.email || 'U').charAt(0)}
                </span>
              )}
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>

            {/* Floating Camera Button on the Avatar */}
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="absolute -bottom-1.5 -right-1.5 p-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white shadow-md transition-colors border-2 border-white cursor-pointer"
              title="Change Photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h4 className="text-sm font-bold text-slate-800">Candidate Profile Photo</h4>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700">
                {profilePhoto ? 'Custom Headshot Active' : 'Default Initials Avatar'}
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-md leading-relaxed">
              Upload or edit your professional headshot. Your photo automatically synchronizes across your profile, sidebar avatar, and candidate portal.
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <input
                type="file"
                ref={photoInputRef}
                onChange={handlePhotoSelect}
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold border border-slate-200 shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5 text-brand-600" />
                <span>{profilePhoto ? 'Change Photo' : 'Upload Headshot'}</span>
              </button>

              {profilePhoto && (
                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  disabled={uploadingPhoto}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold border border-rose-200 shadow-xs flex items-center gap-1.5 cursor-pointer transition-colors"
                  title="Remove custom photo and revert to initials"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}

              <span className="text-[11px] text-slate-400 self-center">
                Supports JPG, PNG, WEBP (Max 5MB)
              </span>
            </div>
          </div>
        </div>

        {/* Profile Information Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +91 9876543210"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Current Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Kolkata, India"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Work Authorization
              </label>
              <input
                type="text"
                value={workAuth}
                onChange={(e) => setWorkAuth(e.target.value)}
                placeholder="Authorized, Citizen, Visa, etc."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Experience (Years)
              </label>
              <input
                type="number"
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Notice Period (Days)
              </label>
              <input
                type="number"
                value={noticePeriodDays}
                onChange={(e) => setNoticePeriodDays(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Expected Salary ($)
              </label>
              <input
                type="number"
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 font-medium transition-all"
              />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100 pb-2">
              Online Portfolios
            </h4>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                LinkedIn Profile URL
              </label>
              <input
                type="url"
                value={linkedInUrl}
                onChange={(e) => setLinkedInUrl(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 transition-all font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                GitHub Profile URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 transition-all font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Personal Portfolio Website URL
              </label>
              <input
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://yourportfolio.dev"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/50 transition-all font-mono text-xs"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="py-3 px-6 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-sm shadow-md shadow-brand-500/20 active:scale-98 transition-all flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT COLUMN: DYNAMIC RESUME CONTENT & SKILLS (Placed as before in page)   */}
      {/* ========================================================================= */}
      <div className="lg:col-span-1 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
        <div className="space-y-4 flex-1 flex flex-col">
          <div className="border-b border-slate-100 pb-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center space-x-1.5">
              <Edit3 className="w-4 h-4 text-brand-600" />
              <span>Dynamic Resume Content & Skills</span>
            </label>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              Auto-extracted from your resume. Editable text dynamically informs AI job applications.
            </p>
          </div>

          <textarea
            rows={14}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Parsed resume text and skills appear here. You can edit this dynamically to update profile information..."
            className="w-full flex-1 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800 text-xs font-mono focus:outline-none focus:bg-white focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all resize-y min-h-[300px] leading-relaxed"
          />

          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
            <span className="flex items-center space-x-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>{resumeText.length} characters parsed</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleSaveResumeText}
            disabled={savingResumeText || !resumeText.trim()}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {savingResumeText ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving Content...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Resume Content</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>

      {/* AI Resume Builder Studio Modal */}
      <ResumeBuilderModal
        isOpen={showResumeBuilder}
        onClose={() => setShowResumeBuilder(false)}
        onSuccess={() => {
          setMessage({ text: 'Master resume successfully created and activated!', type: 'success' });
          fetchProfileData();
        }}
        initialProfile={{
          FULL_NAME: fullName,
          EMAIL: profile?.EMAIL,
          PHONE: phone,
          CURRENT_LOCATION: location,
          TOTAL_EXPERIENCE_YEARS: experienceYears,
          LINKEDIN_URL: linkedInUrl,
          GITHUB_URL: githubUrl,
          PORTFOLIO_URL: portfolioUrl,
          RAW_TEXT: resumeText
        }}
      />
    </div>
  );
};
