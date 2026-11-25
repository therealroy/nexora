import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Lock,
  Unlock,
  Play,
  FileText,
  HelpCircle,
  BookOpen,
  Code,
  Globe,
  Sparkles,
  CheckCircle2,
  Shield,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Award,
  Zap,
  CreditCard,
  X,
  AlertCircle
} from 'lucide-react';
import { jobPreparationApi } from '../../api/jobPreparationApi';
import { extractErrorMessage } from '../../api/apiClient';
import {
  type JobPreparationPackage,
  type PreparationVideo,
  type PreparationNote,
  type PreparationQuestion,
  type PaymentOrderResponse,
  normalizePreparationPackage
} from '../../types/jobPreparation';

interface JobPreparationHubProps {
  jobId: string;
  jobTitle?: string;
  companyName?: string;
}

export const JobPreparationHub: React.FC<JobPreparationHubProps> = ({
  jobId,
  jobTitle,
  companyName
}) => {
  const [pkg, setPkg] = useState<JobPreparationPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tabs state: 'overview' | 'videos' | 'notes' | 'questions' | 'topics' | 'assignments' | 'resources'
  const [activeTab, setActiveTab] = useState<
    'overview' | 'videos' | 'notes' | 'questions' | 'topics' | 'assignments' | 'resources'
  >('overview');

  // Interactive UI states
  const [activeVideo, setActiveVideo] = useState<PreparationVideo | null>(null);
  const [activeNote, setActiveNote] = useState<PreparationNote | null>(null);
  const [expandedQuestions, setExpandedQuestions] = useState<Record<string, boolean>>({});
  const [questionFilter, setQuestionFilter] = useState<string>('all');

  // Checkout & Payment Modal state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [orderData, setOrderData] = useState<PaymentOrderResponse | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');

  const fetchPackage = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await jobPreparationApi.getPackageForJob(jobId);
      const normalized = normalizePreparationPackage(res.data?.data);
      setPkg(normalized);
    } catch (err: any) {
      // If 404 or not found, keep pkg null silently
      console.warn('Job preparation package fetch notice:', err);
      setPkg(null);
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (jobId) {
      fetchPackage();
    }
  }, [jobId]);

  const toggleQuestion = (qId: string) => {
    setExpandedQuestions(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  // 1. Initiate Order Checkout
  const handleInitiateUnlock = async () => {
    if (!pkg) return;
    try {
      setPaymentLoading(true);
      setPaymentError(null);
      const res = await jobPreparationApi.createPaymentOrder(pkg.id, jobId);
      setOrderData(res.data.data);
      setIsCheckoutOpen(true);
    } catch (err: any) {
      setPaymentError(extractErrorMessage(err) || 'Please sign in to purchase preparation access.');
      setIsCheckoutOpen(true);
    } finally {
      setPaymentLoading(false);
    }
  };

  // 2. Complete Payment & Verify Access on Backend
  const handleConfirmPayment = async () => {
    if (!orderData || !pkg) return;
    try {
      setPaymentLoading(true);
      setPaymentError(null);

      // Verify payment with server order validation
      const verifyRes = await jobPreparationApi.verifyPayment({
        orderId: orderData.orderId,
        paymentSessionId: orderData.paymentSessionId,
        gateway: 'Cashfree'
      });

      if (verifyRes.data.data.accessGranted) {
        setPaymentSuccess(true);
        // Refresh package details with unlocked data
        setTimeout(async () => {
          await fetchPackage();
          setIsCheckoutOpen(false);
          setPaymentSuccess(false);
        }, 1500);
      } else {
        setPaymentError(verifyRes.data.data.message || 'Payment verification failed.');
      }
    } catch (err: any) {
      setPaymentError(extractErrorMessage(err) || 'Payment processing error.');
    } finally {
      setPaymentLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
        <div className="w-8 h-8 border-3 border-blue-600/20 border-t-blue-600 rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Loading Job Preparation Hub...</p>
      </div>
    );
  }

  if (!pkg) {
    return null; // If no preparation package configured for this job role yet
  }

  const isUnlocked = Boolean(pkg.isUnlocked);
  const questionsList = pkg.questions || [];
  const videosList = pkg.videos || [];
  const notesList = pkg.notes || [];
  const topicsList = pkg.topics || [];
  const assignmentsList = pkg.assignments || [];
  const resourcesList = pkg.resources || [];

  const filteredQuestions = questionsList.filter(q => {
    if (questionFilter === 'all') return true;
    return (q.category || '').toLowerCase() === questionFilter.toLowerCase();
  });

  // Extract YouTube ID if valid
  const getYouTubeEmbedUrl = (url: string) => {
    if (!url) return '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? `https://www.youtube.com/embed/${match[2]}?autoplay=1` : url;
  };

  return (
    <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 overflow-hidden">
      {/* ========================================================================= */}
      {/* 1. SECTION HEADING & VALUE PROPOSITION                                    */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-blue-600">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Job-Specific Preparation Hub</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Prepare for This Job
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-2xl">
            Get everything you need to prepare for this specific job role and improve your chances of success.
          </p>
        </div>

        {/* Access Status Badge */}
        <div className="self-start sm:self-auto shrink-0">
          {isUnlocked ? (
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-2xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Full Preparation Unlocked</span>
            </div>
          ) : (
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold shadow-2xs">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>Locked Package Preview</span>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. PREMIUM HERO BANNER (Pricing, Counters & One-Click Unlock CTA)         */}
      {/* ========================================================================= */}
      <div className={`rounded-2xl p-6 sm:p-7 border relative overflow-hidden transition-all ${
        isUnlocked
          ? 'bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-white border-emerald-200'
          : 'bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white border-slate-800 shadow-md'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isUnlocked
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
              }`}>
                {pkg.roleCategory}
              </span>
              <span className={`text-xs font-medium ${isUnlocked ? 'text-slate-500' : 'text-slate-300'}`}>
                Verified Syllabus for {jobTitle || 'Target Role'}
              </span>
            </div>

            <h3 className={`text-xl sm:text-2xl font-black tracking-tight ${isUnlocked ? 'text-slate-900' : 'text-white'}`}>
              {pkg.title}
            </h3>

            <p className={`text-xs sm:text-sm leading-relaxed ${isUnlocked ? 'text-slate-600' : 'text-slate-200'}`}>
              {pkg.summaryDescription}
            </p>

            {/* Quick Content Metrics Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg ${
                isUnlocked ? 'bg-white text-slate-700 border border-slate-200' : 'bg-white/10 text-white border border-white/10'
              }`}>
                <Play className="w-3.5 h-3.5 text-red-500" />
                <span>{pkg.videoCount} Video Tutorials</span>
              </span>

              <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg ${
                isUnlocked ? 'bg-white text-slate-700 border border-slate-200' : 'bg-white/10 text-white border border-white/10'
              }`}>
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span>{pkg.noteCount} Study Notes & PDFs</span>
              </span>

              <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg ${
                isUnlocked ? 'bg-white text-slate-700 border border-slate-200' : 'bg-white/10 text-white border border-white/10'
              }`}>
                <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
                <span>{pkg.questionCount} Interview Questions</span>
              </span>

              <span className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg ${
                isUnlocked ? 'bg-white text-slate-700 border border-slate-200' : 'bg-white/10 text-white border border-white/10'
              }`}>
                <Code className="w-3.5 h-3.5 text-emerald-400" />
                <span>{pkg.assignmentCount} Assignments</span>
              </span>
            </div>
          </div>

          {/* Pricing & CTA Card */}
          <div className={`p-5 rounded-2xl shrink-0 flex flex-col justify-between items-start lg:items-end space-y-4 w-full sm:w-auto ${
            isUnlocked
              ? 'bg-white border border-emerald-200 shadow-xs'
              : 'bg-white/10 backdrop-blur-md border border-white/20'
          }`}>
            <div>
              <div className={`text-[11px] font-bold uppercase tracking-wider ${isUnlocked ? 'text-emerald-700' : 'text-blue-300'}`}>
                {isUnlocked ? 'Purchased Status' : 'One-Time Package Access'}
              </div>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className={`text-3xl font-black ${isUnlocked ? 'text-slate-900' : 'text-white'}`}>
                  ₹{pkg.priceInInr}
                </span>
                {pkg.originalPriceInInr && (
                  <span className="text-xs line-through text-slate-400 font-mono">
                    ₹{pkg.originalPriceInInr}
                  </span>
                )}
                {!isUnlocked && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-white text-[10px] font-bold">
                    84% OFF
                  </span>
                )}
              </div>
              <div className={`text-[11px] mt-0.5 ${isUnlocked ? 'text-slate-500' : 'text-slate-300'}`}>
                Lifetime access • No recurring fee
              </div>
            </div>

            {isUnlocked ? (
              <div className="w-full text-center py-2 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                <span>Unlocked & Active</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleInitiateUnlock}
                disabled={paymentLoading}
                className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
              >
                {paymentLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Preparing Order...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                    <span>Unlock Full Preparation – ₹{pkg.priceInInr}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. EDTECH TAB NAVIGATION BAR                                              */}
      {/* ========================================================================= */}
      <div className="flex items-center space-x-1 border-b border-slate-200 overflow-x-auto pb-px">
        {[
          { id: 'overview', label: 'Overview', icon: BookOpen },
          { id: 'videos', label: `Video Tutorials (${pkg.videoCount})`, icon: Play },
          { id: 'notes', label: `Study Notes (${pkg.noteCount})`, icon: FileText },
          { id: 'questions', label: `Interview Questions (${pkg.questionCount})`, icon: HelpCircle },
          { id: 'topics', label: `Technical Topics (${pkg.topicCount})`, icon: Layers },
          { id: 'assignments', label: `Practice Assignments (${pkg.assignmentCount})`, icon: Code },
          { id: 'resources', label: `Resources (${pkg.resourceCount})`, icon: Globe }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'border-blue-600 text-blue-600 bg-blue-50/40 rounded-t-xl'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* 4. TAB PANELS CONTENT                                                     */}
      {/* ========================================================================= */}

      {/* TAB 1: OVERVIEW & SYLLABUS ROADMAP */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-6 space-y-4">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center space-x-2">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <span>Curated Syllabus & Preparation Roadmap</span>
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              {pkg.syllabusRoadmap || 'Follow this step-by-step preparation plan crafted specifically for candidate technical interviews, architecture design rounds, and recruiter screenings.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Play className="w-4 h-4" />
              </div>
              <h5 className="text-xs font-bold text-slate-900">Step 1: Video Masterclasses</h5>
              <p className="text-xs text-slate-500">
                Watch in-depth conceptual tutorials and live coding mock sessions.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <h5 className="text-xs font-bold text-slate-900">Step 2: Study Notes & Cheat Sheets</h5>
              <p className="text-xs text-slate-500">
                Review high-density technical notes and downloadable PDF guides.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h5 className="text-xs font-bold text-slate-900">Step 3: Interview Q&A Drills</h5>
              <p className="text-xs text-slate-500">
                Master real-world technical and behavioral interview questions with explanations.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: VIDEO TUTORIALS */}
      {activeTab === 'videos' && (
        <div className="space-y-4">
          {videosList.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-6 text-center">No video tutorials registered yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {videosList.map(video => {
                const canPlay = isUnlocked || video.isPreviewAllowed;
                return (
                  <div
                    key={video.id}
                    className={`rounded-2xl border p-4.5 flex flex-col justify-between space-y-3 shadow-2xs transition-all ${
                      canPlay
                        ? 'bg-white border-slate-200 hover:border-blue-400'
                        : 'bg-slate-50/80 border-slate-200/80 opacity-90'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-wider">
                          {video.category}
                        </span>
                        <div className="flex items-center space-x-1.5 text-xs text-slate-500 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{video.durationMinutes} mins</span>
                          {video.isPreviewAllowed && !isUnlocked && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Free Preview
                            </span>
                          )}
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {video.title}
                      </h4>

                      <p className="text-xs text-slate-500 line-clamp-2">
                        {video.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      {canPlay ? (
                        <button
                          type="button"
                          onClick={() => setActiveVideo(video)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" />
                          <span>Watch Video Tutorial</span>
                        </button>
                      ) : (
                        <div className="flex items-center space-x-2 text-xs font-semibold text-slate-400">
                          <Lock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Locked Tutorial • Purchase to stream</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STUDY NOTES & PDFS */}
      {activeTab === 'notes' && (
        <div className="space-y-4">
          {notesList.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-6 text-center">No study notes registered yet.</p>
          ) : (
            <div className="space-y-3">
              {notesList.map(note => {
                const canView = isUnlocked || note.isPreviewAllowed;
                return (
                  <div
                    key={note.id}
                    className={`rounded-2xl border p-4.5 space-y-3 shadow-2xs transition-all ${
                      canView
                        ? 'bg-white border-slate-200'
                        : 'bg-slate-50/70 border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
                            {note.topic}
                          </span>
                          {note.isPreviewAllowed && !isUnlocked && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              Preview Allowed
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mt-1">
                          {note.title}
                        </h4>
                      </div>

                      {canView ? (
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => setActiveNote(activeNote?.id === note.id ? null : note)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
                          >
                            {activeNote?.id === note.id ? 'Close Reader' : 'Read Note'}
                          </button>
                          {note.allowDownload && note.pdfFileUrl && (
                            <a
                              href={note.pdfFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center space-x-1 cursor-pointer transition-colors"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-400">
                          <Lock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Locked PDF & Notes</span>
                        </span>
                      )}
                    </div>

                    {/* Inline Content Reader when open */}
                    {activeNote?.id === note.id && canView && (
                      <div className="mt-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed font-mono">
                        {note.writtenContent}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: INTERVIEW QUESTIONS & ANSWERS */}
      {activeTab === 'questions' && (
        <div className="space-y-4">
          {/* Category Filter */}
          <div className="flex items-center space-x-2">
            {['all', 'technical', 'hr', 'system architecture'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setQuestionFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all cursor-pointer ${
                  questionFilter === cat
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredQuestions.map((q, idx) => {
              const isExpanded = !!expandedQuestions[q.id];
              const canViewAnswer = isUnlocked || q.isPreviewAllowed;
              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4.5 space-y-3 shadow-2xs"
                >
                  <div
                    onClick={() => toggleQuestion(q.id)}
                    className="flex items-start justify-between gap-4 cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                          Q{idx + 1} • {q.category}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          q.difficultyLevel === 'Hard'
                            ? 'bg-rose-50 text-rose-700'
                            : q.difficultyLevel === 'Easy'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          {q.difficultyLevel}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">
                        {q.questionText}
                      </h4>
                    </div>

                    <button
                      type="button"
                      className="p-1 rounded-lg text-slate-400 hover:text-slate-600 shrink-0"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pt-3 border-t border-slate-100">
                      {canViewAnswer ? (
                        <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-slate-800 leading-relaxed space-y-1.5">
                          <div className="font-bold text-blue-900 flex items-center space-x-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                            <span>Recommended Answer & Technical Explanation:</span>
                          </div>
                          <p className="whitespace-pre-line text-slate-700 font-sans">
                            {q.answerExplanation}
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                          <Lock className="w-5 h-5 text-amber-500 mx-auto" />
                          <div className="text-xs font-bold text-slate-700">Answer Explanation Locked</div>
                          <p className="text-xs text-slate-500 max-w-sm mx-auto">
                            Unlock full preparation access for ₹{pkg.priceInInr} to view in-depth model answers, recruiter expectations, and behavioral tips.
                          </p>
                          <button
                            type="button"
                            onClick={handleInitiateUnlock}
                            className="mt-1 px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer hover:bg-blue-700 shadow-2xs"
                          >
                            Unlock Answer
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: TECHNICAL TOPICS */}
      {activeTab === 'topics' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {topicsList.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-6 text-center col-span-2">No technical topics registered yet.</p>
          ) : (
            topicsList.map(topic => (
              <div key={topic.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
                <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-700 flex items-center justify-center font-bold text-xs">
                  <Layers className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">{topic.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{topic.description}</p>
                {topic.keyTakeaways && (
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-700">
                    <strong className="text-slate-900">Key Takeaway: </strong> {topic.keyTakeaways}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 6: PRACTICE ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {assignmentsList.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-6 text-center">No assignments registered yet.</p>
          ) : (
            assignmentsList.map(ass => (
              <div key={ass.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 uppercase">
                    Hands-On Project Challenge
                  </span>
                  <span className="text-xs text-slate-500 font-medium">Est. {ass.estimatedHours} Hours</span>
                </div>
                <h4 className="text-sm font-bold text-slate-900">{ass.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{ass.problemStatement}</p>
                {isUnlocked && ass.starterCodeOrHints && (
                  <div className="p-3 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono whitespace-pre-line">
                    {ass.starterCodeOrHints}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 7: EXTERNAL RESOURCES */}
      {activeTab === 'resources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {resourcesList.length === 0 ? (
            <p className="text-xs text-slate-500 italic py-6 text-center col-span-2">No external resources registered yet.</p>
          ) : (
            resourcesList.map(res => (
              <div key={res.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-3 shadow-2xs">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                    {res.resourceType}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900">{res.title}</h4>
                  <p className="text-xs text-slate-500">{res.description}</p>
                </div>

                <div>
                  {isUnlocked ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center space-x-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      <span>Visit Learning Resource</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400 flex items-center space-x-1">
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Resource URL Locked</span>
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. VIDEO PLAYER MODAL                                                     */}
      {/* ========================================================================= */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl space-y-4">
            <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100">
              <div className="min-w-0 pr-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                  {activeVideo.category}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate mt-1">
                  {activeVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 sm:px-6 pb-6">
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner">
                <iframe
                  src={getYouTubeEmbedUrl(activeVideo.videoUrl)}
                  title={activeVideo.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              {activeVideo.description && (
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  {activeVideo.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. ONE-CLICK PAYMENT & CHECKOUT MODAL (Cashfree PG Integration)           */}
      {/* ========================================================================= */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 relative">
            <button
              type="button"
              onClick={() => {
                setIsCheckoutOpen(false);
                setPaymentError(null);
              }}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {paymentSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">Payment Verified!</h3>
                <p className="text-xs text-slate-600 max-w-xs mx-auto">
                  Your preparation package has been permanently unlocked. All video tutorials, notes and answers are now available.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-blue-600">
                    <Shield className="w-4 h-4" />
                    <span>Cashfree Secure Payment Gateway</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">
                    Unlock Preparation Suite
                  </h3>
                  <p className="text-xs text-slate-500">
                    One-time payment for lifetime access to this job preparation package.
                  </p>
                </div>

                {paymentError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                    <div className="flex-1">{paymentError}</div>
                  </div>
                )}

                {/* Order Summary Box */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5">
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Package:</span>
                    <span className="font-bold text-slate-900 truncate max-w-[200px]">{pkg.title}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Target Job:</span>
                    <span className="font-semibold text-slate-800 truncate max-w-[200px]">{jobTitle || pkg.roleCategory}</span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Access Duration:</span>
                    <span className="font-bold text-emerald-600">Lifetime Access</span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                    <span className="text-xs font-bold text-slate-700">Total Payable:</span>
                    <span className="text-2xl font-black text-slate-900">₹{pkg.priceInInr}</span>
                  </div>
                </div>

                {/* Simulated Payment Methods */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Select Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'upi', label: 'UPI / QR', icon: Zap },
                      { id: 'card', label: 'Cards', icon: CreditCard },
                      { id: 'netbanking', label: 'NetBanking', icon: Globe }
                    ].map(method => {
                      const Icon = method.icon;
                      const isSel = paymentMethod === method.id;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setPaymentMethod(method.id as any)}
                          className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-all cursor-pointer flex flex-col items-center space-y-1 ${
                            isSel
                              ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs ring-1 ring-blue-500'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className={`w-4 h-4 ${isSel ? 'text-blue-600' : 'text-slate-400'}`} />
                          <span>{method.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Security Guarantee Note */}
                <div className="text-[11px] text-slate-400 flex items-center justify-center space-x-1.5 pt-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-500" />
                  <span>256-bit encrypted transaction • Instant digital access</span>
                </div>

                {/* Pay Action Button */}
                <button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={paymentLoading}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {paymentLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Verifying Payment with Gateway...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Pay ₹{pkg.priceInInr} & Unlock Instantly</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

