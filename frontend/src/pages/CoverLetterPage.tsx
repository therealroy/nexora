import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Send,
  Mail,
  Copy,
  Check,
  Download,
  Trash2,
  Copy as DuplicateIcon,
  Search,
  Filter,
  RefreshCw,
  Plus,
  Briefcase,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  ChevronRight,
  ExternalLink,
  Sliders,
  Eye,
  Edit3,
  Undo2,
  Redo2,
  Wand2,
  Share2,
  UserCheck,
  MessageSquare,
  Building2,
  Layers,
  FileSignature
} from 'lucide-react';
import { coverLetterApi } from '../api/coverLetterApi';
import type {
  CoverLetterDocument,
  CoverLetterDashboardSummary,
  GenerateCoverLetterRequest,
  AiTextEditRequest,
  GenerateRecruiterMessageRequest,
  RecruiterMessageResult,
  GenerateApplicationEmailRequest,
  ApplicationEmailResult,
  JobListingOption,
  ResumeOption
} from '../api/coverLetterApi';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';
import {
  showSuccessAlert,
  showErrorAlert,
  showDeleteConfirm,
  showToast
} from '../utils/sweetAlert';

export const CoverLetterPage: React.FC = () => {
  const { user } = useAuth();
  const { branding } = useBranding();
  const [searchParams] = useSearchParams();

  // Navigation tabs (Clean options bar - no large hero banner)
  type ActiveTab = 'dashboard' | 'create' | 'editor' | 'recruiter' | 'email' | 'saved';
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['dashboard', 'create', 'editor', 'recruiter', 'email', 'saved'].includes(tabParam)) {
      return tabParam as ActiveTab;
    }
    return 'dashboard';
  });

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['dashboard', 'create', 'editor', 'recruiter', 'email', 'saved'].includes(tabParam)) {
      setActiveTab(tabParam as ActiveTab);
    }
  }, [searchParams]);

  // Global loading and error states
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 1. Dashboard summary & documents
  const [summary, setSummary] = useState<CoverLetterDashboardSummary | null>(null);
  const [documents, setDocuments] = useState<CoverLetterDocument[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [docTypeFilter, setDocTypeFilter] = useState<string>('all');

  // 2. Options for generation (Jobs & Resumes from platform)
  const [jobOptions, setJobOptions] = useState<JobListingOption[]>([]);
  const [resumeOptions, setResumeOptions] = useState<ResumeOption[]>([]);

  // 3. Generation Form state
  const [genForm, setGenForm] = useState<GenerateCoverLetterRequest>({
    generationMethod: 'JobDescription',
    jobId: undefined,
    resumeId: undefined,
    jobTitle: 'Senior Full Stack Engineer',
    companyName: 'Google',
    jobDescription:
      'We are looking for a Senior Full Stack Engineer with expertise in modern web frameworks, React, TypeScript, scalable backends (.NET/Java/Python), microservices, and cloud infrastructure. You will design, build, and maintain mission-critical web applications, optimize latency, and collaborate across global engineering teams.',
    hiringManagerName: '',
    companyWebsite: 'https://careers.google.com',
    jobLocation: 'Bengaluru / Hybrid',
    writingTone: 'Confident',
    documentLength: 'Standard',
    experienceLevel: 'MidLevel',
    selectedTemplate: 'Modern',
    focusArea: 'WorkExperience'
  });

  // 4. Active Document in Editor & Preview
  const [activeDoc, setActiveDoc] = useState<CoverLetterDocument | null>(null);
  const [editedTitle, setEditedTitle] = useState<string>('');
  const [editedContent, setEditedContent] = useState<string>('');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('Modern');
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // 5. Recruiter Message Generator state
  const [recruiterForm, setRecruiterForm] = useState<GenerateRecruiterMessageRequest>({
    recruiterName: 'Sarah Jenkins',
    companyName: 'Microsoft',
    jobTitle: 'Software Engineer II',
    messagePurpose: 'LinkedInConnection',
    preferredTone: 'Confident',
    messageLength: 'Standard'
  });
  const [recruiterResult, setRecruiterResult] = useState<RecruiterMessageResult | null>(null);

  // 6. Application Email Generator state
  const [emailForm, setEmailForm] = useState<GenerateApplicationEmailRequest>({
    recipientName: 'Hiring Team',
    companyName: 'Amazon',
    jobTitle: 'Backend Development Engineer',
    emailType: 'JobApplication',
    preferredTone: 'Professional',
    includeAttachmentMention: true
  });
  const [emailResult, setEmailResult] = useState<ApplicationEmailResult | null>(null);

  // Load initial data
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [summaryRes, docsRes, jobsRes, resumesRes] = await Promise.all([
        coverLetterApi.getDashboardSummary(),
        coverLetterApi.getDocuments(),
        coverLetterApi.getJobOptions(),
        coverLetterApi.getResumeOptions()
      ]);

      setSummary(summaryRes);
      setDocuments(docsRes);
      setJobOptions(jobsRes);
      setResumeOptions(resumesRes);

      // Default active document if none selected
      if (!activeDoc && docsRes.length > 0) {
        selectDocumentForEditor(docsRes[0]);
      }
    } catch (err: any) {
      console.error('Failed to load cover letter data:', err);
      setError(err?.response?.data?.message || err.message || 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectDocumentForEditor = (doc: CoverLetterDocument) => {
    setActiveDoc(doc);
    setEditedTitle(doc.title);
    setEditedContent(doc.content);
    setSelectedTemplate(doc.selectedTemplate || 'Modern');
    setHistoryStack([doc.content]);
    setHistoryIndex(0);
  };

  // Push to undo stack
  const updateContentWithHistory = (newContent: string) => {
    setEditedContent(newContent);
    const newStack = historyStack.slice(0, historyIndex + 1);
    newStack.push(newContent);
    setHistoryStack(newStack);
    setHistoryIndex(newStack.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIdx = historyIndex - 1;
      setHistoryIndex(newIdx);
      setEditedContent(historyStack[newIdx]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < historyStack.length - 1) {
      const newIdx = historyIndex + 1;
      setHistoryIndex(newIdx);
      setEditedContent(historyStack[newIdx]);
    }
  };

  // Generate Cover Letter
  const handleGenerateCoverLetter = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setActionLoading(true);
      setError(null);

      const created = await coverLetterApi.generateCoverLetter(genForm);
      selectDocumentForEditor(created);
      setActiveTab('editor');
      await loadData();
      showToast('Cover letter generated successfully!');
    } catch (err: any) {
      showErrorAlert('Generation Failed', err.message || 'Unknown error');
    } finally {
      setActionLoading(false);
    }
  };

  // AI Quick Text Actions
  const handleAiAction = async (actionType: string, targetTone?: string) => {
    if (!editedContent) return;
    try {
      setActionLoading(true);
      const req: AiTextEditRequest = {
        content: editedContent,
        actionType,
        targetTone
      };
      const res = await coverLetterApi.aiEditContent(req);
      updateContentWithHistory(res.updatedContent);
      showToast('AI edit applied successfully!');
    } catch (err: any) {
      showErrorAlert('AI Edit Failed', err.message || 'Unknown error');
    } finally {
      setActionLoading(false);
    }
  };

  // Save changes to current document
  const handleSaveDocument = async () => {
    if (!activeDoc) return;
    try {
      setActionLoading(true);
      const updated = await coverLetterApi.updateDocument(
        activeDoc.id,
        editedTitle,
        editedContent,
        selectedTemplate
      );
      setActiveDoc(updated);
      await loadData();
      showSuccessAlert('Document Saved', 'Your cover letter has been updated successfully.');
    } catch (err: any) {
      showErrorAlert('Save Failed', err.message || 'Unknown error');
    } finally {
      setActionLoading(false);
    }
  };

  // Delete document
  const handleDeleteDocument = async (id: string) => {
    const confirmed = await showDeleteConfirm('this cover letter document');
    if (!confirmed) return;
    try {
      await coverLetterApi.deleteDocument(id);
      if (activeDoc?.id === id) {
        setActiveDoc(null);
      }
      await loadData();
      showToast('Document deleted successfully');
    } catch (err: any) {
      showErrorAlert('Delete Failed', err.message || 'Unknown error');
    }
  };

  // Duplicate document
  const handleDuplicateDocument = async (id: string) => {
    try {
      const clone = await coverLetterApi.duplicateDocument(id);
      await loadData();
      selectDocumentForEditor(clone);
      setActiveTab('editor');
      showToast('Document duplicated successfully');
    } catch (err: any) {
      showErrorAlert('Duplicate Failed', err.message || 'Unknown error');
    }
  };

  // Recruiter Message Generate
  const handleGenerateRecruiterMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setActionLoading(true);
      const res = await coverLetterApi.generateRecruiterMessage(recruiterForm);
      setRecruiterResult(res);
      await loadData();
      showToast('Recruiter message generated!');
    } catch (err: any) {
      showErrorAlert('Generation Failed', err.message || 'Unknown error');
    } finally {
      setActionLoading(false);
    }
  };

  // Application Email Generate
  const handleGenerateApplicationEmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setActionLoading(true);
      const res = await coverLetterApi.generateApplicationEmail(emailForm);
      setEmailResult(res);
      await loadData();
      showToast('Application email generated!');
    } catch (err: any) {
      showErrorAlert('Generation Failed', err.message || 'Unknown error');
    } finally {
      setActionLoading(false);
    }
  };

  // Copy helper
  const handleCopyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    showToast('Copied to clipboard!');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // Print / PDF download
  const handlePrintDocument = async () => {
    if (activeDoc) {
      await coverLetterApi.incrementDownload(activeDoc.id);
    }
    window.print();
  };

  // Download plain text file
  const handleDownloadTxt = async () => {
    if (!activeDoc) return;
    await coverLetterApi.incrementDownload(activeDoc.id);
    const element = document.createElement('a');
    const file = new Blob([editedContent], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${editedTitle.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    document.body.appendChild(element);
    element.click();
    element.remove();
  };

  // Filtered documents list for history
  const filteredDocuments = useMemo(() => {
    return documents.filter((d) => {
      const matchSearch =
        !searchQuery ||
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.jobTitle.toLowerCase().includes(searchQuery.toLowerCase());

      const matchType = docTypeFilter === 'all' || d.documentType === docTypeFilter;
      return matchSearch && matchType;
    });
  }, [documents, searchQuery, docTypeFilter]);

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Options & Navigation Bar (Clean SaaS design, no heavy hero banner) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 print:hidden">
        {/* Tab Navigation Options */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <FileText className="w-4 h-4" />
            Cover Letter Dashboard
          </button>
          <button
            onClick={() => setActiveTab('create')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'create'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-500" />
            Generate Cover Letter
          </button>
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'editor'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Edit3 className="w-4 h-4" />
            AI Writing Editor & ATS Preview
          </button>
          <button
            onClick={() => {
              setActiveTab('recruiter');
              if (!recruiterResult) handleGenerateRecruiterMessage();
            }}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'recruiter'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Send className="w-4 h-4" />
            Recruiter Message Generator
          </button>
          <button
            onClick={() => {
              setActiveTab('email');
              if (!emailResult) handleGenerateApplicationEmail();
            }}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'email'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Mail className="w-4 h-4" />
            Application Email Generator
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-blue-600 text-white shadow-xs font-bold'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/60'
            }`}
          >
            <Layers className="w-4 h-4" />
            Saved Documents ({documents.length})
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('create')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create New
          </button>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 transition-all cursor-pointer disabled:opacity-50"
            title="Refresh documents"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-sm font-medium">{error}</p>
          </div>
          <button
            onClick={loadData}
            className="text-xs font-semibold text-red-800 underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* TAB 1: COVER LETTER DASHBOARD OVERVIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Generated */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-blue-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Generated
                </span>
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <FileText className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-slate-900">
                  {summary?.totalGenerated ?? 0}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Across cover letters, emails & messages
                </p>
              </div>
            </div>

            {/* Saved Documents */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Saved Cover Letters
                </span>
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <FileCheck className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-slate-900">
                  {summary?.totalSaved ?? 0}
                </h3>
                <p className="text-[11px] text-emerald-600 font-semibold mt-1">
                  Ready for job applications
                </p>
              </div>
            </div>

            {/* Downloaded Documents */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-cyan-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Downloaded Documents
                </span>
                <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-100">
                  <Download className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-2xl font-black text-slate-900">
                  {summary?.totalDownloaded ?? 0}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Exported as PDF & text
                </p>
              </div>
            </div>

            {/* Last Generated */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-indigo-300 transition-all">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Last Activity
                </span>
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <h3 className="text-base font-bold text-slate-900 truncate">
                  {summary?.lastGeneratedDate
                    ? new Date(summary.lastGeneratedDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })
                    : 'Today'}
                </h3>
                <p className="text-[11px] text-indigo-600 font-semibold mt-1">
                  Active career telemetry
                </p>
              </div>
            </div>
          </div>

          {/* Quick Create CTA & Method Shortcuts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Recent Documents */}
            <div className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-blue-600" />
                    Recently Generated Documents
                  </h3>
                  <p className="text-xs text-slate-500">
                    Open in editor, change ATS templates, or copy with one click.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('saved')}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                >
                  View All ({documents.length}) <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {documents.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="font-semibold text-slate-700 text-sm">No cover letters generated yet</p>
                  <p className="mt-1">Click "Create New" above to generate your first document.</p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {documents.slice(0, 4).map((doc) => (
                    <div
                      key={doc.id}
                      className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-300 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-700 font-bold text-[10px]">
                            {doc.documentType}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(doc.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 mt-2 line-clamp-1">{doc.title}</h4>
                        <p className="text-xs text-slate-600 font-medium">
                          {doc.jobTitle} • {doc.companyName}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-2 line-clamp-2">
                          {doc.content.replace(/\n+/g, ' ')}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold">
                        <button
                          onClick={() => {
                            selectDocumentForEditor(doc);
                            setActiveTab('editor');
                          }}
                          className="text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit & Preview
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDuplicateDocument(doc.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                            title="Duplicate"
                          >
                            <DuplicateIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteDocument(doc.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Col: Generation Methods Shortcuts */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white p-6 shadow-md flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-cyan-300 text-xs font-semibold mb-3 border border-white/10">
                  <Sparkles className="w-3.5 h-3.5" /> 3 AI GENERATION PATHWAYS
                </div>
                <h3 className="text-xl font-extrabold leading-snug">
                  Precision Matching With Zero Hallucinations
                </h3>
                <p className="text-xs text-blue-200/90 mt-2 leading-relaxed">
                  Generate tailored letters that reference only your verified skills, experiences, and projects.
                </p>

                <div className="mt-5 space-y-2.5 text-xs text-blue-100">
                  <div
                    onClick={() => {
                      setGenForm({ ...genForm, generationMethod: 'JobDescription' });
                      setActiveTab('create');
                    }}
                    className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <strong className="block text-white">Method A: From Job Description</strong>
                      <span className="text-[11px] text-blue-200">Paste JD requirements to match keywords</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
                  </div>

                  <div
                    onClick={() => {
                      setGenForm({ ...genForm, generationMethod: 'JobListing' });
                      setActiveTab('create');
                    }}
                    className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <strong className="block text-white">Method B: From NEXORA Job Listing</strong>
                      <span className="text-[11px] text-blue-200">Pick from live discovered jobs in 1 click</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
                  </div>

                  <div
                    onClick={() => {
                      setGenForm({ ...genForm, generationMethod: 'Resume' });
                      setActiveTab('create');
                    }}
                    className="p-3 rounded-xl bg-white/10 hover:bg-white/20 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <strong className="block text-white">Method C: From Active Resume</strong>
                      <span className="text-[11px] text-blue-200">Highlights production achievements & projects</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-cyan-300 shrink-0" />
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveTab('create')}
                className="mt-6 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950 font-bold text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                Start New Generation <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MULTI-METHOD GENERATION FORM */}
      {activeTab === 'create' && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-blue-600" />
                AI Cover Letter Generation Studio
              </h2>
              <p className="text-xs text-slate-500">
                Select your preferred generation source, customize tone and length, and synthesize your application.
              </p>
            </div>

            {/* Generation Method Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setGenForm({ ...genForm, generationMethod: 'JobDescription' })}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  genForm.generationMethod === 'JobDescription'
                    ? 'bg-white text-blue-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Option A: Job Description
              </button>
              <button
                type="button"
                onClick={() => setGenForm({ ...genForm, generationMethod: 'JobListing' })}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  genForm.generationMethod === 'JobListing'
                    ? 'bg-white text-blue-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Option B: Platform Job Listing
              </button>
              <button
                type="button"
                onClick={() => setGenForm({ ...genForm, generationMethod: 'Resume' })}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  genForm.generationMethod === 'Resume'
                    ? 'bg-white text-blue-700 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Option C: From Resume
              </button>
            </div>
          </div>

          <form onSubmit={handleGenerateCoverLetter} className="space-y-4 text-xs">
            {/* Conditional Method Inputs */}
            {genForm.generationMethod === 'JobListing' && (
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/80 space-y-2">
                <label className="font-bold text-blue-900 block">Select Job From NEXORA Database</label>
                <select
                  value={genForm.jobId || ''}
                  onChange={(e) => {
                    const selId = e.target.value;
                    const matched = jobOptions.find((j) => j.id === selId);
                    setGenForm({
                      ...genForm,
                      jobId: selId || undefined,
                      jobTitle: matched?.jobTitle || genForm.jobTitle,
                      companyName: matched?.companyName || genForm.companyName,
                      jobLocation: matched?.location || genForm.jobLocation
                    });
                  }}
                  className="w-full px-3 py-2.5 bg-white border border-blue-200 rounded-xl focus:outline-hidden font-medium"
                >
                  <option value="">-- Choose a live active job listing --</option>
                  {jobOptions.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.jobTitle} at {job.companyName} ({job.location || 'Remote'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {genForm.generationMethod === 'Resume' && (
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                <label className="font-bold text-emerald-900 block">Select Candidate Resume Source</label>
                <select
                  value={genForm.resumeId || ''}
                  onChange={(e) => setGenForm({ ...genForm, resumeId: e.target.value || undefined })}
                  className="w-full px-3 py-2.5 bg-white border border-emerald-200 rounded-xl focus:outline-hidden font-medium"
                >
                  {resumeOptions.map((res) => (
                    <option key={res.id} value={res.id}>
                      {res.fileName} (v{res.versionNumber}) {res.isActive ? '• Active Profile' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Standard Target Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Job Title</label>
                <input
                  type="text"
                  required
                  value={genForm.jobTitle}
                  onChange={(e) => setGenForm({ ...genForm, jobTitle: e.target.value })}
                  placeholder="e.g. Senior Backend Engineer"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Company Name</label>
                <input
                  type="text"
                  required
                  value={genForm.companyName}
                  onChange={(e) => setGenForm({ ...genForm, companyName: e.target.value })}
                  placeholder="e.g. Google, Microsoft, Swiggy"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Hiring Manager Name (Optional)</label>
                <input
                  type="text"
                  value={genForm.hiringManagerName || ''}
                  onChange={(e) => setGenForm({ ...genForm, hiringManagerName: e.target.value })}
                  placeholder="e.g. Sarah Jenkins or leave blank"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Company Website (Optional)</label>
                <input
                  type="text"
                  value={genForm.companyWebsite || ''}
                  onChange={(e) => setGenForm({ ...genForm, companyWebsite: e.target.value })}
                  placeholder="e.g. https://company.com"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Job Location (Optional)</label>
                <input
                  type="text"
                  value={genForm.jobLocation || ''}
                  onChange={(e) => setGenForm({ ...genForm, jobLocation: e.target.value })}
                  placeholder="e.g. Bengaluru / Hybrid / Remote"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>
            </div>

            {/* Full Job Description textarea */}
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Job Description & Key Requirements
              </label>
              <textarea
                rows={4}
                value={genForm.jobDescription || ''}
                onChange={(e) => setGenForm({ ...genForm, jobDescription: e.target.value })}
                placeholder="Paste the target job description or requirements here..."
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden leading-relaxed"
              />
            </div>

            {/* Customization Options Bar */}
            <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Tone */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Writing Tone</label>
                <select
                  value={genForm.writingTone}
                  onChange={(e) => setGenForm({ ...genForm, writingTone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"
                >
                  <option value="Confident">Confident</option>
                  <option value="Professional">Professional</option>
                  <option value="Formal">Formal</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Enthusiastic">Enthusiastic</option>
                  <option value="Concise">Concise</option>
                </select>
              </div>

              {/* Length */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Length</label>
                <select
                  value={genForm.documentLength}
                  onChange={(e) => setGenForm({ ...genForm, documentLength: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"
                >
                  <option value="Short">Short (150–200 words)</option>
                  <option value="Standard">Standard (250–350 words)</option>
                  <option value="Detailed">Detailed (350–500 words)</option>
                </select>
              </div>

              {/* Experience Level */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Experience Level</label>
                <select
                  value={genForm.experienceLevel}
                  onChange={(e) => setGenForm({ ...genForm, experienceLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"
                >
                  <option value="Fresher">Fresher / Graduate</option>
                  <option value="EntryLevel">Entry Level (1–3 Years)</option>
                  <option value="MidLevel">Mid-Level (3–7 Years)</option>
                  <option value="SeniorLevel">Senior Level (7+ Years)</option>
                </select>
              </div>

              {/* Focus Area */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Highlight Focus</label>
                <select
                  value={genForm.focusArea}
                  onChange={(e) => setGenForm({ ...genForm, focusArea: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700"
                >
                  <option value="WorkExperience">Work Experience & Leadership</option>
                  <option value="TechnicalSkills">Technical Skills & Tooling</option>
                  <option value="Projects">Projects & Shipped Code</option>
                  <option value="Achievements">Measurable Achievements & Metrics</option>
                  <option value="CareerTransition">Career Transition & Adaptability</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={actionLoading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
              {actionLoading ? 'Synthesizing Personalized Cover Letter...' : 'Generate Personalized Cover Letter'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: INTERACTIVE AI WRITING EDITOR & ATS PREVIEW */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Live AI Text Editor Workspace */}
          <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div>
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-blue-600" />
                  Interactive AI Writing Workspace
                </h3>
                <p className="text-xs text-slate-400">
                  Live edit text, trigger instant AI polish actions, or undo/redo revisions.
                </p>
              </div>

              {/* Undo / Redo */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyIndex <= 0}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  title="Undo revision"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={historyIndex >= historyStack.length - 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  title="Redo revision"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Document Title input */}
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                Document Title
              </label>
              <input
                type="text"
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
              />
            </div>

            {/* AI Action Quick Pills */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                ⚡ Instant AI Writing Actions:
              </span>
              <div className="flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => handleAiAction('ImproveGrammar')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition-all cursor-pointer disabled:opacity-50"
                >
                  Fix Grammar & Flow
                </button>
                <button
                  type="button"
                  onClick={() => handleAiAction('MakeMoreProfessional')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-medium transition-all cursor-pointer disabled:opacity-50"
                >
                  Executive Tone
                </button>
                <button
                  type="button"
                  onClick={() => handleAiAction('Shorten')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 font-medium transition-all cursor-pointer disabled:opacity-50"
                >
                  Shorten Fluff
                </button>
                <button
                  type="button"
                  onClick={() => handleAiAction('Expand')}
                  disabled={actionLoading}
                  className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition-all cursor-pointer disabled:opacity-50"
                >
                  Expand Engineering Impact
                </button>
              </div>
            </div>

            {/* Live Text Area */}
            <div>
              <textarea
                rows={16}
                value={editedContent}
                onChange={(e) => updateContentWithHistory(e.target.value)}
                className="w-full p-4 text-xs text-slate-800 bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-hidden font-mono leading-relaxed resize-y"
              />
              <div className="flex justify-between text-[11px] text-slate-400 mt-1 font-mono">
                <span>Words: {editedContent.trim().split(/\s+/).filter(Boolean).length}</span>
                <span>Characters: {editedContent.length}</span>
              </div>
            </div>

            {/* Save Changes Button */}
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleSaveDocument}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Save Document Changes
              </button>
            </div>
          </div>

          {/* Right Column: ATS Document Preview & Template Selector */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                <div>
                  <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-emerald-600" />
                    ATS-Friendly Document Preview
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Styled for ATS parsing & executive hiring reviews
                  </p>
                </div>

                {/* Template Selector */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                  {(['Modern', 'Professional', 'Minimal', 'Corporate'] as const).map((tmpl) => (
                    <button
                      key={tmpl}
                      type="button"
                      onClick={() => setSelectedTemplate(tmpl)}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        selectedTemplate === tmpl ? 'bg-white text-blue-700 shadow-xs font-bold' : 'text-slate-600'
                      }`}
                    >
                      {tmpl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Document Render Sheet */}
              <div
                id="printable-cover-letter"
                className={`p-6 sm:p-8 rounded-xl border min-h-[480px] text-xs text-slate-800 leading-relaxed font-sans shadow-xs bg-white transition-all ${
                  selectedTemplate === 'Modern'
                    ? 'border-blue-200/80 border-t-4 border-t-blue-600'
                    : selectedTemplate === 'Corporate'
                    ? 'border-indigo-200 border-l-4 border-l-indigo-700'
                    : selectedTemplate === 'Minimal'
                    ? 'border-slate-200 font-mono'
                    : 'border-slate-300'
                }`}
              >
                {/* Letter Header */}
                <div className="pb-4 mb-4 border-b border-slate-100 flex justify-between items-start">
                  <div>
                    <h2 className="text-base font-black text-slate-900 tracking-tight">
                      {user?.fullName || user?.email?.split('@')[0] || 'Subrata Roy'}
                    </h2>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {activeDoc?.jobTitle || 'Senior Software Engineer'}
                    </p>
                  </div>
                  <div className="text-right text-[10px] text-slate-400 font-mono">
                    <p>{activeDoc?.companyName || 'Target Organization'}</p>
                    <p>{new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                  </div>
                </div>

                {/* Content body */}
                <div className="whitespace-pre-wrap space-y-3">
                  {editedContent || 'Your personalized cover letter content will appear here...'}
                </div>
              </div>

              {/* Document Actions: Export PDF, Download TXT, Copy */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyText(editedContent, 'editorDoc')}
                  className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'editorDoc' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied Text
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" /> Copy Plain Text
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" /> Download .TXT
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintDocument}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print / Export PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: RECRUITER MESSAGE GENERATOR */}
      {activeTab === 'recruiter' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 text-[11px] font-bold mb-2">
                <Send className="w-3.5 h-3.5 text-cyan-600" /> RECRUITER OUTREACH
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                AI Recruiter Message Generator
              </h2>
              <p className="text-xs text-slate-500">
                Craft high-converting LinkedIn InMails, connection invites, follow-ups, and referral pitches.
              </p>
            </div>

            <form onSubmit={handleGenerateRecruiterMessage} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Message Purpose / Channel</label>
                <select
                  value={recruiterForm.messagePurpose}
                  onChange={(e) => setRecruiterForm({ ...recruiterForm, messagePurpose: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden font-medium"
                >
                  <option value="LinkedInConnection">LinkedIn Connection Request (&lt;300 chars)</option>
                  <option value="LinkedInJobApplication">LinkedIn Job Application InMail</option>
                  <option value="RecruiterFollowUp">Recruiter Follow-up After Application</option>
                  <option value="ReferralRequest">Employee Referral Request</option>
                  <option value="InterviewFollowUp">Post-Interview Thank You & Next Steps</option>
                  <option value="JobInquiry">General Engineering Job Inquiry</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Recruiter / Contact Name</label>
                  <input
                    type="text"
                    value={recruiterForm.recruiterName || ''}
                    onChange={(e) => setRecruiterForm({ ...recruiterForm, recruiterName: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={recruiterForm.companyName}
                    onChange={(e) => setRecruiterForm({ ...recruiterForm, companyName: e.target.value })}
                    placeholder="e.g. Microsoft"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Target Job Title</label>
                <input
                  type="text"
                  required
                  value={recruiterForm.jobTitle}
                  onChange={(e) => setRecruiterForm({ ...recruiterForm, jobTitle: e.target.value })}
                  placeholder="e.g. Full Stack Developer"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Writing Tone</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Confident', 'Professional', 'Polite', 'Assertive'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setRecruiterForm({ ...recruiterForm, preferredTone: t })}
                      className={`py-1.5 px-2 rounded-lg font-medium text-[11px] transition-all cursor-pointer ${
                        recruiterForm.preferredTone === t
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                {actionLoading ? 'Synthesizing Message...' : 'Generate Recruiter Message'}
              </button>
            </form>
          </div>

          {/* Results Display */}
          <div className="lg:col-span-7 space-y-4">
            {recruiterResult ? (
              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-bold text-base text-slate-900">
                      Generated {recruiterResult.purpose} Draft
                    </h3>
                    <p className="text-xs text-slate-400">
                      Tone: {recruiterResult.tone} • Characters: {recruiterResult.characterCount}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-cyan-50 text-cyan-700 text-xs font-semibold">
                    LinkedIn Optimized
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono whitespace-pre-wrap leading-relaxed">
                  {recruiterResult.messageContent}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText(recruiterResult.messageContent, 'recruiterMsg')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'recruiterMsg' ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied to Clipboard
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Message
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[350px] rounded-2xl bg-white border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center text-slate-400 shadow-xs">
                <Send className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 text-base">Generate Outreach Message</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Select your message objective on the left and NEXORA AI will draft a high-response outreach message.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: APPLICATION EMAIL GENERATOR */}
      {activeTab === 'email' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold mb-2">
                <Mail className="w-3.5 h-3.5 text-indigo-600" /> EMAIL TEMPLATES
              </div>
              <h2 className="text-lg font-bold text-slate-900">
                AI Application Email Generator
              </h2>
              <p className="text-xs text-slate-500">
                Compose executive job application emails, thank-you notes, and follow-ups.
              </p>
            </div>

            <form onSubmit={handleGenerateApplicationEmail} className="space-y-3.5 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Email Category</label>
                <select
                  value={emailForm.emailType}
                  onChange={(e) => setEmailForm({ ...emailForm, emailType: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden font-medium"
                >
                  <option value="JobApplication">Direct Job Application with Resume</option>
                  <option value="ResumeSubmission">Cold Resume Submission</option>
                  <option value="InternshipApplication">Internship Application</option>
                  <option value="RecruiterFollowUp">Application Status Follow-up</option>
                  <option value="InterviewThankYou">Post-Interview Thank You Note</option>
                  <option value="ReferralApplication">Referred Candidate Application</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Recipient Name</label>
                  <input
                    type="text"
                    value={emailForm.recipientName || ''}
                    onChange={(e) => setEmailForm({ ...emailForm, recipientName: e.target.value })}
                    placeholder="e.g. Hiring Manager"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={emailForm.companyName}
                    onChange={(e) => setEmailForm({ ...emailForm, companyName: e.target.value })}
                    placeholder="e.g. Amazon"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Job Title</label>
                <input
                  type="text"
                  required
                  value={emailForm.jobTitle}
                  onChange={(e) => setEmailForm({ ...emailForm, jobTitle: e.target.value })}
                  placeholder="e.g. Senior Software Engineer"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={emailForm.includeAttachmentMention}
                  onChange={(e) => setEmailForm({ ...emailForm, includeAttachmentMention: e.target.checked })}
                  className="rounded-sm text-blue-600 focus:ring-blue-500"
                />
                <span className="text-slate-700 font-medium">Mention attached resume in body</span>
              </label>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                {actionLoading ? 'Drafting Application Email...' : 'Generate Application Email'}
              </button>
            </form>
          </div>

          {/* Results Display */}
          <div className="lg:col-span-7 space-y-4">
            {emailResult ? (
              <div className="rounded-2xl bg-white border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Subject Line:
                    </span>
                    <h3 className="font-bold text-sm text-slate-900 mt-0.5">
                      {emailResult.subjectLine}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(emailResult.subjectLine, 'subject')}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'subject' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy Subject
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-mono whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                  {emailResult.emailBody}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText(emailResult.emailBody, 'emailBody')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedKey === 'emailBody' ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied Full Email
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Email Body
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[350px] rounded-2xl bg-white border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center text-slate-400 shadow-xs">
                <Mail className="w-12 h-12 text-slate-300 mb-3" />
                <h3 className="font-bold text-slate-700 text-base">Generate Job Application Email</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Select your email type on the left to synthesize professional greetings, attachment mentions, and sign-offs.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SAVED DOCUMENTS & MANAGEMENT HISTORY */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          {/* Search and Filters */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by job title or company name..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={docTypeFilter}
                onChange={(e) => setDocTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer"
              >
                <option value="all">All Document Types</option>
                <option value="CoverLetter">Cover Letters</option>
                <option value="RecruiterMessage">Recruiter Messages</option>
                <option value="ApplicationEmail">Application Emails</option>
              </select>
            </div>
          </div>

          {/* Documents Table */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-4">Document Title</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Target Company & Role</th>
                    <th className="py-3 px-4">Tone & Template</th>
                    <th className="py-3 px-4">Created Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {filteredDocuments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400">
                        No saved documents found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredDocuments.map((doc) => (
                      <tr key={doc.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900">{doc.title}</p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {doc.downloadsCount} downloads
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {doc.documentType}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">{doc.jobTitle}</p>
                          <p className="text-[11px] text-slate-400">{doc.companyName}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {doc.writingTone} • {doc.selectedTemplate}
                        </td>
                        <td className="py-3 px-4 text-slate-400 font-mono text-[11px]">
                          {new Date(doc.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                selectDocumentForEditor(doc);
                                setActiveTab('editor');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs transition-all cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDuplicateDocument(doc.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Duplicate document"
                            >
                              <DuplicateIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              title="Delete document"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
