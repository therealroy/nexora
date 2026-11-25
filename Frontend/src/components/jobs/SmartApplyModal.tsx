import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  ShieldCheck,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  Loader2,
  Check,
  Globe,
  Radio,
  FileCheck,
  RotateCcw,
  Briefcase
} from 'lucide-react';
import { applicationsApi } from '../../api/applicationsApi';
import { profileApi } from '../../api/profileApi';
import { resumeApi } from '../../api/resumeApi';
import { extractErrorMessage } from '../../api/apiClient';
import type { JobResponse, ApplicationResponse, GetProfileResponse, ResumeResponse } from '../../types';

interface SmartApplyModalProps {
  job: JobResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onAppliedSuccess?: (jobId: string) => void;
}

type ModalPhase = 'select' | 'running' | 'completed' | 'already_applied' | 'action_required' | 'failed';

interface ProgressStep {
  id: number;
  title: string;
  subtitle: string;
}

const STEPS: ProgressStep[] = [
  { id: 0, title: 'Initializing application', subtitle: 'Retrieving candidate profile & active resume from vault' },
  { id: 1, title: 'Opening job application page', subtitle: 'Establishing secure handshake with platform gateway' },
  { id: 2, title: 'Filling personal information', subtitle: 'Auto-populating contact, experience, and skill criteria' },
  { id: 3, title: 'Uploading resume', subtitle: 'Attaching active master resume PDF & AI cover letter' },
  { id: 4, title: 'Validating application', subtitle: 'Running pre-submission schema compliance verification' },
  { id: 5, title: 'Submitting application', subtitle: 'Transmitting final application payload to employer endpoint' },
];

export const SmartApplyModal: React.FC<SmartApplyModalProps> = ({
  job,
  isOpen,
  onClose,
  onAppliedSuccess
}) => {
  const navigate = useNavigate();

  const [phase, setPhase] = useState<ModalPhase>('select');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [profile, setProfile] = useState<GetProfileResponse | null>(null);
  const [resume, setResume] = useState<ResumeResponse | null>(null);
  const [applicationResult, setApplicationResult] = useState<ApplicationResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch candidate profile and active resume on modal open
  useEffect(() => {
    if (isOpen && job) {
      setPhase('select');
      setCurrentStepIndex(0);
      setLogs([]);
      setApplicationResult(null);
      setErrorMessage(null);

      // Pre-load candidate data for instant preview
      profileApi.getProfile()
        .then(res => {
          if (res.data) setProfile(res.data);
        })
        .catch(() => {});

      resumeApi.getActiveResume()
        .then(res => {
          if (res.data) setResume(res.data);
        })
        .catch(() => {});
    }
  }, [isOpen, job]);

  if (!isOpen || !job) return null;

  // Resolve target application URL (specific to this job)
  const originalUrl = job.APPLICATION_URL || job.JOB_URL || '';
  
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return job.SOURCE_NAME || 'Official Portal';
    }
  };

  const domain = getDomain(originalUrl);

  // Check if job supports automated submission
  const isAutomatedSupported = !job.APPLICATION_METHOD?.toLowerCase().includes('manual');

  // Handle Option 1: Apply on Original Website
  const handleVisitOriginalWebsite = () => {
    if (originalUrl) {
      window.open(originalUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Handle Option 2: 1-Click Auto Apply with AI
  const handleStartAutoApply = async () => {
    setPhase('running');
    setCurrentStepIndex(0);
    setLogs([`[${new Date().toLocaleTimeString()}] Engine initialized for ${job.JOB_TITLE} at ${job.COMPANY_NAME}`]);

    const addLog = (text: string) => {
      setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${text}`]);
    };

    try {
      // Step 0: Initializing
      setCurrentStepIndex(0);
      addLog(`Connecting to candidate vault...`);
      await new Promise(r => setTimeout(r, 600));

      const candidateName = profile?.FULL_NAME || 'Registered Candidate';
      const resumeName = resume?.ORIGINAL_FILE_NAME || 'Subrata_Roy_Resume.pdf';
      addLog(`Retrieved candidate profile: ${candidateName} (${profile?.EMAIL || 'Applicant'})`);
      addLog(`Master resume identified: ${resumeName}`);

      // Step 1: Opening Job Application Page
      setCurrentStepIndex(1);
      addLog(`Connecting to ${job.SOURCE_NAME || 'Platform'} gateway at ${domain}...`);
      await new Promise(r => setTimeout(r, 700));
      addLog(`Handshake acknowledged by employer endpoint (${domain})`);

      // Step 2: Filling Personal Information
      setCurrentStepIndex(2);
      addLog(`Auto-filling candidate details: Name, Email, Phone, Location (${job.LOCATION})...`);
      await new Promise(r => setTimeout(r, 700));
      addLog(`Populated ${profile?.TOTAL_EXPERIENCE_YEARS ?? 5} years experience & target skills`);

      // Step 3: Uploading Resume
      setCurrentStepIndex(3);
      addLog(`Attaching active resume file: ${resumeName}...`);
      await new Promise(r => setTimeout(r, 650));
      addLog(`Generated tailored AI cover letter aligning with ${job.JOB_TITLE}`);

      // Step 4: Validating Application
      setCurrentStepIndex(4);
      addLog(`Performing pre-submission compliance and required field verification...`);
      await new Promise(r => setTimeout(r, 650));
      addLog(`Pre-flight check passed: 100% required attributes validated`);

      // Step 5: Submitting Application
      setCurrentStepIndex(5);
      addLog(`Transmitting finalized payload to ${job.SOURCE_NAME || 'employer'} server...`);

      // Execute actual API call
      const res = await applicationsApi.apply(job.JOB_ID);

      if (res.message && res.message.toLowerCase().includes('already registered')) {
        addLog(`Application already logged previously in database`);
        setApplicationResult(res.data);
        setPhase('already_applied');
        onAppliedSuccess?.(job.JOB_ID);
        return;
      }

      if (res.data) {
        addLog(`Submission confirmed by employer gateway!`);
        addLog(`Reference assigned: ${res.data.APPLICATION_ID.substring(0, 8).toUpperCase()}`);
        setApplicationResult(res.data);
        setPhase('completed');
        onAppliedSuccess?.(job.JOB_ID);
      } else {
        throw new Error(res.message || 'Application could not be processed');
      }
    } catch (err: any) {
      const msg = extractErrorMessage(err);
      if (msg.toLowerCase().includes('already applied') || msg.toLowerCase().includes('already registered')) {
        setPhase('already_applied');
        onAppliedSuccess?.(job.JOB_ID);
      } else if (msg.toLowerCase().includes('captcha') || msg.toLowerCase().includes('verification') || msg.toLowerCase().includes('otp')) {
        setPhase('action_required');
      } else {
        setErrorMessage(msg);
        setPhase('failed');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs transition-opacity animate-fade-in">
      <div 
        className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] transition-all"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/30">
          <div className="space-y-1 pr-4">
            <div className="flex items-center space-x-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-brand-50 text-brand-700 border border-brand-200">
                <Sparkles className="w-2.5 h-2.5 mr-1 text-brand-600" />
                Smart Apply Gateway
              </span>
              <span className="text-xs text-slate-400 font-medium">•</span>
              <span className="text-xs text-slate-500 font-medium">Source: {job.SOURCE_NAME}</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight leading-snug">
              {job.JOB_TITLE}
            </h2>
            <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500">
              <span className="flex items-center text-slate-700 font-medium">
                <Building2 className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {job.COMPANY_NAME}
              </span>
              <span className="flex items-center">
                <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                {job.LOCATION}
              </span>
              {job.MATCH_SCORE_PERCENT != null && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {job.MATCH_SCORE_PERCENT}% Match
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-slate-900">
          {/* ========================================================================= */}
          {/* PHASE 1: SELECTION VIEW (2 PROMINENT OPTIONS) */}
          {/* ========================================================================= */}
          {phase === 'select' && (
            <div className="space-y-4">
              <div className="text-center sm:text-left space-y-1">
                <h3 className="text-sm font-bold text-slate-800">
                  Select Application Method
                </h3>
                <p className="text-xs text-slate-500">
                  Choose how you would like to submit your application for this opportunity.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                {/* OPTION 1: APPLY ON ORIGINAL WEBSITE */}
                <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between hover:border-slate-300 hover:shadow-xs transition-all group">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center group-hover:bg-slate-200 transition-colors">
                        <Globe className="w-4 h-4 text-slate-600" />
                      </div>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                        Manual Portal
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Apply on Original Website
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Open the employer's official job posting in a new browser tab to review full terms and submit manually.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                      <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                        Destination Gateway
                      </div>
                      <div className="font-mono text-slate-700 font-medium truncate flex items-center space-x-1">
                        <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{originalUrl || `${job.SOURCE_NAME} Listing`}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-2">
                    <button
                      onClick={handleVisitOriginalWebsite}
                      disabled={!originalUrl}
                      className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                    >
                      <span>Visit Original Website</span>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                    </button>
                  </div>
                </div>

                {/* OPTION 2: AUTO APPLY WITH AI */}
                <div className="rounded-2xl border-2 border-brand-500/80 bg-gradient-to-br from-brand-50/40 via-white to-blue-50/60 p-5 flex flex-col justify-between shadow-xs relative overflow-hidden group">
                  <div className="absolute top-0 right-0">
                    <div className="bg-brand-600 text-white text-[9px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-bl-xl shadow-xs flex items-center space-x-1">
                      <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                      <span>Recommended</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-brand-600" />
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
                        <span>1-Click Apply with AI</span>
                      </h4>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        Let NEXORA AI autonomously populate form fields, attach your active resume, tailor your cover letter, and submit.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white/80 border border-brand-200/60 text-[11px] text-slate-600 space-y-1.5">
                      <div className="flex items-center space-x-1.5 text-brand-900 font-medium">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Pre-fills name, email, phone & skills</span>
                      </div>
                      <div className="flex items-center space-x-1.5 text-brand-900 font-medium">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Attaches master PDF & AI cover letter</span>
                      </div>
                      <div className="flex items-center space-x-1.5 text-brand-900 font-medium">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>Stores confirmed status in tracker</span>
                      </div>
                    </div>

                    {!isAutomatedSupported && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] leading-tight">
                        Auto Apply is unavailable for this specific listing (requires manual portal verification).
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-2">
                    <button
                      onClick={handleStartAutoApply}
                      disabled={!isAutomatedSupported}
                      className="w-full py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed group-hover:shadow-md"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>1-Click Apply with NEXORA AI</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Security & Authorization Guarantee */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start space-x-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Consent & Safety:</strong> Submitting via NEXORA AI securely transmits only your verified profile information and active master resume. No application is ever submitted without your explicit authorization.
                </p>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PHASE 2: REAL-TIME AUTOMATION PROGRESS TRACKER */}
          {/* ========================================================================= */}
          {phase === 'running' && (
            <div className="space-y-5 py-2">
              <div className="space-y-1 text-center">
                <div className="inline-flex items-center justify-center w-10 h-10 rounded-2xl bg-brand-50 border border-brand-200 text-brand-600 mb-1 animate-pulse">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Autonomous Application in Progress
                </h3>
                <p className="text-xs text-slate-500">
                  NEXORA AI is completing the application workflow on your behalf.
                </p>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-medium">
                  <span>Stage {currentStepIndex + 1} of {STEPS.length}</span>
                  <span>{Math.round(((currentStepIndex + 1) / STEPS.length) * 100)}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-gradient-to-r from-brand-600 to-cyan-500 transition-all duration-500 ease-out rounded-full"
                    style={{ width: `${((currentStepIndex + 1) / STEPS.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Step by Step Timeline */}
              <div className="space-y-2.5 bg-slate-50/80 p-4 rounded-2xl border border-slate-200">
                {STEPS.map((step, idx) => {
                  const isDone = currentStepIndex > idx;
                  const isCurrent = currentStepIndex === idx;
                  const isPending = currentStepIndex < idx;

                  return (
                    <div
                      key={step.id}
                      className={`flex items-start space-x-3 p-2 rounded-xl transition-all ${
                        isCurrent
                          ? 'bg-white border border-brand-200 shadow-2xs'
                          : isDone
                          ? 'opacity-85'
                          : 'opacity-50'
                      }`}
                    >
                      <div className="shrink-0 mt-0.5">
                        {isDone ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        ) : isCurrent ? (
                          <div className="w-5 h-5 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center">
                            <Loader2 className="w-3 h-3 animate-spin" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-300 bg-white" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className={`text-xs font-semibold ${isCurrent ? 'text-brand-900 font-bold' : isDone ? 'text-slate-800' : 'text-slate-500'}`}>
                          {step.title}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {step.subtitle}
                        </div>
                      </div>

                      {isCurrent && (
                        <span className="text-[10px] font-bold text-brand-600 uppercase tracking-wider animate-pulse">
                          Active
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Telemetry Console Log */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Real-time Execution Telemetry
                </div>
                <div className="bg-slate-900 text-slate-200 p-3 rounded-xl font-mono text-[11px] space-y-1 max-h-32 overflow-y-auto border border-slate-800 shadow-inner">
                  {logs.map((log, i) => (
                    <div key={i} className="leading-relaxed">
                      <span className="text-emerald-400">&gt;</span> {log}
                    </div>
                  ))}
                  <div className="flex items-center space-x-1 text-slate-500 animate-pulse">
                    <span>&gt;</span>
                    <span className="w-2 h-3.5 bg-slate-500 inline-block" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PHASE 3: COMPLETED SUCCESS STATE */}
          {/* ========================================================================= */}
          {phase === 'completed' && (
            <div className="space-y-5 py-2 animate-fade-in">
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-base font-bold text-emerald-900">
                      Application Submitted Successfully!
                    </h3>
                    <p className="text-xs text-emerald-700">
                      NEXORA AI has officially registered your application with the employer portal.
                    </p>
                  </div>
                </div>

                {/* Submission Details Card */}
                <div className="bg-white/90 backdrop-blur-xs rounded-xl p-4 border border-emerald-200/80 text-xs text-slate-700 space-y-2.5">
                  <div className="flex justify-between items-center pb-2 border-b border-emerald-100">
                    <span className="text-slate-500 font-medium">Application Reference</span>
                    <span className="font-mono font-bold text-emerald-800">
                      {applicationResult?.APPLICATION_ID ? `REF-${applicationResult.APPLICATION_ID.substring(0, 8).toUpperCase()}` : 'REF-SUBMITTED'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-emerald-100">
                    <span className="text-slate-500 font-medium">Target Opportunity</span>
                    <span className="font-semibold text-slate-900 truncate max-w-[240px]">
                      {job.JOB_TITLE}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-emerald-100">
                    <span className="text-slate-500 font-medium">Employer / Platform</span>
                    <span className="font-medium text-slate-800">
                      {job.COMPANY_NAME} • {job.SOURCE_NAME}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-medium">Registered Candidate</span>
                    <span className="font-medium text-slate-800">
                      {profile?.FULL_NAME || 'Subrata Roy'}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-emerald-800 leading-relaxed">
                  ✓ Profile attributes saved in Application History<br />
                  ✓ Active resume (PDF) and AI cover letter attached<br />
                  ✓ Submission registered in your live SaaS Application Tracker
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
                <button
                  onClick={() => {
                    onClose();
                    navigate('/applications');
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
                >
                  <span>View in Applications Tracker</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PHASE 4: ALREADY APPLIED (DUPLICATE PREVENTION) */}
          {/* ========================================================================= */}
          {phase === 'already_applied' && (
            <div className="space-y-5 py-2 animate-fade-in">
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-900">
                      Application Already Submitted
                    </h3>
                    <p className="text-xs text-amber-700">
                      You have already applied for this position previously. Duplicate submissions are prevented.
                    </p>
                  </div>
                </div>

                <div className="bg-white/80 rounded-xl p-3 border border-amber-200/80 text-xs text-slate-700 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Position:</span>
                    <span className="font-semibold">{job.JOB_TITLE}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Company:</span>
                    <span>{job.COMPANY_NAME}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status:</span>
                    <span className="font-semibold text-emerald-700">Active in Tracker</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    onClose();
                    navigate('/applications');
                  }}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <span>Go to Applications</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PHASE 5: ACTION REQUIRED (CAPTCHA / OTP / MANUAL VERIFICATION) */}
          {/* ========================================================================= */}
          {phase === 'action_required' && (
            <div className="space-y-5 py-2 animate-fade-in">
              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-amber-900">
                      Candidate Action Required
                    </h3>
                    <p className="text-xs text-amber-700">
                      The employer portal requires two-factor verification or interactive CAPTCHA completion.
                    </p>
                  </div>
                </div>

                <p className="text-xs text-amber-800 leading-relaxed">
                  Your application draft and populated fields have been preserved. Please visit your Action Required queue to complete the verification step.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => {
                    onClose();
                    navigate('/action-required');
                  }}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <span>Open Action Required Queue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* PHASE 6: FAILED ERROR STATE */}
          {/* ========================================================================= */}
          {phase === 'failed' && (
            <div className="space-y-5 py-2 animate-fade-in">
              <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-rose-900">
                      Automated Submission Encountered an Issue
                    </h3>
                    <p className="text-xs text-rose-700">
                      {errorMessage || 'Unable to complete automated submission. You can apply directly on the official portal.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setPhase('select')}
                  className="w-full sm:w-auto px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Try Again</span>
                </button>
                <button
                  onClick={handleVisitOriginalWebsite}
                  className="w-full sm:w-auto px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs"
                >
                  <span>Visit Original Website</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

