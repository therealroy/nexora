import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building,
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Send,
  History,
  HelpCircle,
  MessageSquare,
  ExternalLink,
  FileCheck,
  FileText,
  Mail,
  UserCheck,
  Briefcase,
  AlertCircle,
  Download
} from 'lucide-react';
import { applicationsApi } from '../api/applicationsApi';
import { resumeApi } from '../api/resumeApi';
import type {
  ApplicationResponse,
  ApplicationHistoryResponse,
  ApplicationAnswerResponse,
  ApplicationSubmittedField,
  ApplicationEmailConfirmation
} from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ApplicationDetailsPage: React.FC = () => {
  const { applicationId } = useParams<{ applicationId: string }>();

  const [application, setApplication] = useState<ApplicationResponse | null>(null);
  const [history, setHistory] = useState<ApplicationHistoryResponse[]>([]);
  const [answers, setAnswers] = useState<ApplicationAnswerResponse[]>([]);
  const [submittedFields, setSubmittedFields] = useState<ApplicationSubmittedField[]>([]);
  const [emailConfirmation, setEmailConfirmation] = useState<ApplicationEmailConfirmation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Note state
  const [newNote, setNewNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const openDocument = async (fileName: string) => {
    try {
      const blob = await resumeApi.downloadFile(fileName);

      // Check if server returned an HTML error page or JSON instead of file
      if (blob.type && (blob.type.includes('text/html') || blob.type.includes('application/json'))) {
        const text = await blob.text();
        alert('Unable to load document: ' + (text.length < 200 ? text : 'File not available on server'));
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

      // Delay URL revocation so Chrome PDF viewer sub-process has time to fetch the stream
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 60000);
    } catch (err: any) {
      alert('Error opening document: ' + (err?.message || 'Unknown error'));
    }
  };

  const fetchDetails = async () => {
    if (!applicationId) return;
    try {
      setLoading(true);
      setError(null);
      const [appRes, historyRes, answersRes, fieldsRes, emailRes] = await Promise.all([
        applicationsApi.getById(applicationId),
        applicationsApi.getHistory(applicationId).catch(() => ({ data: [] })),
        applicationsApi.getAnswers(applicationId).catch(() => ({ data: [] })),
        applicationsApi.getSubmittedFields(applicationId).catch(() => ({ data: [] })),
        applicationsApi.getConfirmationEmail(applicationId).catch(() => ({ data: null }))
      ]);

      setApplication(appRes.data);
      setHistory(historyRes.data || []);
      setAnswers(answersRes.data || []);
      setSubmittedFields(fieldsRes.data || []);
      setEmailConfirmation(emailRes.data || null);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch complete application telemetry details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [applicationId]);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicationId || !newNote.trim()) return;
    try {
      setAddingNote(true);
      await applicationsApi.addNote({ APPLICATION_ID: applicationId, NOTE: newNote });
      setNewNote('');
      fetchDetails();
    } catch (err: any) {
      alert('Failed to save note: ' + (err?.message || 'Unknown error'));
    } finally {
      setAddingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <div className="w-8 h-8 border-4 border-brand-500/20 border-t-brand-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !application) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="text-rose-600 text-sm font-medium">{error || 'Application record not found.'}</div>
        <Link to="/applications" className="text-xs text-brand-600 hover:underline font-semibold">
          Return to Tracker
        </Link>
      </div>
    );
  }

  const isFailed = application.STATUS === 5 || !!application.FAILURE_REASON;
  const customQuestions = submittedFields.filter(f => f.IS_CUSTOM_QUESTION);
  const standardFields = submittedFields.filter(f => !f.IS_CUSTOM_QUESTION);

  return (
    <div className="space-y-6">
      <Link
        to="/applications"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Application Tracker</span>
      </Link>

      {/* 1. APPLICATION DETAILS HEADER CARD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-md bg-brand-50 text-xs font-mono text-brand-700 border border-brand-200 font-bold">
                {application.SOURCE || application.SOURCE_NAME || 'Platform'}
              </span>
              <span className="text-xs text-slate-400 font-medium">
                Method: {application.APPLICATION_METHOD || 'Automatic Engine'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2 tracking-tight">
              {application.JOB_TITLE}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-2 font-semibold">
              <span className="flex items-center"><Building className="w-4 h-4 mr-1 text-slate-400" />{application.COMPANY_NAME}</span>
              <span className="flex items-center"><MapPin className="w-4 h-4 mr-1 text-slate-400" />{application.LOCATION}</span>
              <span className="flex items-center">
                <Clock className="w-4 h-4 mr-1 text-slate-400" />
                Applied: {new Date(application.APPLIED_DATE || application.APPLIED_AT || application.CREATED_AT).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto flex-wrap gap-2 pt-2 sm:pt-0">
            <div className="flex items-center space-x-2">
              <StatusBadge status={application.STATUS} />
              <ScoreBadge score={application.MATCH_SCORE} />
            </div>

            {/* OPEN JOB BUTTON */}
            {application.JOB_URL ? (
              <a
                href={application.JOB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-500 hover:from-brand-500 hover:to-cyan-400 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition-all cursor-pointer shrink-0"
              >
                <span>Open Job</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <span className="text-xs text-slate-400 italic">Job link unavailable</span>
            )}
          </div>
        </div>

        {application.NOTES && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
            <span className="font-semibold text-slate-500 uppercase tracking-wider block mb-1">Notes:</span>
            {application.NOTES}
          </div>
        )}
      </div>

      {/* ERROR / FAILURE CARD (IF FAILED) */}
      {isFailed && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 shadow-xs space-y-2">
          <div className="flex items-center space-x-2 text-rose-800 font-bold text-base">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span>Application Submission Failure</span>
          </div>
          <div className="text-xs text-rose-900 font-medium space-y-1 pl-7">
            <p><strong>Failure Reason:</strong> {application.FAILURE_REASON || 'Form submission challenge detected.'}</p>
            {application.FAILED_STEP && <p><strong>Failed Step:</strong> {application.FAILED_STEP}</p>}
            <p className="text-slate-500 text-[11px]">Timestamp: {new Date(application.CREATED_AT).toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* 2. DOCUMENTS & SUBMITTED INFORMATION GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* DOCUMENTS CARD */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <FileText className="w-5 h-5 text-brand-600" />
            <span>Documents Used</span>
          </h3>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Resume Document</div>
                <div className="text-xs font-bold text-slate-900 flex items-center space-x-2 mt-0.5">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>{application.RESUME_NAME || 'Subrata_developer.pdf'}</span>
                </div>
              </div>

              <button
                onClick={() => openDocument(application.RESUME_NAME || 'Subrata_developer.pdf')}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Open Document</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cover Letter</div>
                <div className="text-xs font-bold text-slate-900 flex items-center space-x-2 mt-0.5">
                  <FileText className="w-4 h-4 text-cyan-600" />
                  <span>{application.COVER_LETTER_NAME || 'Subrata_Roy_CoverLetter.pdf'}</span>
                </div>
              </div>

              <button
                onClick={() => openDocument(application.COVER_LETTER_NAME || 'Subrata_Roy_CoverLetter.pdf')}
                className="px-3 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-700 text-xs font-bold transition-colors flex items-center space-x-1 cursor-pointer shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Open Document</span>
              </button>
            </div>
          </div>
        </div>

        {/* SUBMITTED INFORMATION CARD (2 COLS) */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <UserCheck className="w-5 h-5 text-brand-600" />
            <span>Submitted Form Telemetry & Payload</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {standardFields.length > 0 ? (
              standardFields.map((field, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{field.FIELD_NAME}</div>
                  <div className="text-xs font-semibold text-slate-900 mt-0.5">{field.FIELD_VALUE}</div>
                </div>
              ))
            ) : (
              <div className="col-span-2 text-xs text-slate-400 py-2">
                Standard payload submitted using master user profile.
              </div>
            )}
          </div>

          {/* Custom Questions & Answers */}
          {customQuestions.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Custom Questions & Answers</h4>
              {customQuestions.map((q, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-brand-700">Q: {q.FIELD_NAME}</div>
                  <div className="font-medium text-slate-900 bg-white p-2 rounded-lg border border-slate-200">
                    A: {q.FIELD_VALUE}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. EMAIL CONFIRMATION & TIMELINE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EMAIL CONFIRMATION CARD */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <Mail className="w-5 h-5 text-brand-600" />
            <span>Email Confirmation Telemetry</span>
          </h3>

          {emailConfirmation ? (
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-emerald-900">
                <span className="flex items-center"><CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" />Received & Linked</span>
                <span>{new Date(emailConfirmation.RECEIVED_AT).toLocaleString()}</span>
              </div>
              <div className="text-slate-700"><strong>From:</strong> {emailConfirmation.FROM_EMAIL}</div>
              <div className="text-slate-900 font-semibold"><strong>Subject:</strong> {emailConfirmation.SUBJECT}</div>
              {emailConfirmation.MESSAGE_ID && <div className="text-slate-500 text-[10px]">Message ID: {emailConfirmation.MESSAGE_ID}</div>}
              <div className="mt-2 p-3 rounded-lg bg-white border border-emerald-200 text-slate-800 italic font-medium">
                "{emailConfirmation.BODY_SNIPPET}"
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-1">
              <div className="font-bold text-slate-700">Status: Email Pending</div>
              <p>Waiting for employer confirmation email from {application.COMPANY_NAME}. Email matcher service scans in background.</p>
            </div>
          )}
        </div>

        {/* STAGE TIMELINE CARD */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2 border-b border-slate-100 pb-3">
            <History className="w-5 h-5 text-brand-600" />
            <span>Application Timeline</span>
          </h3>

          <div className="space-y-4 pt-1">
            {history.length > 0 ? (
              history.map((item, idx) => (
                <div key={idx} className="flex items-start space-x-3 pb-3 border-b border-slate-100 last:border-0">
                  <div className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-1.5 flex-shrink-0" />
                  <div className="text-xs space-y-1">
                    <div className="flex items-center space-x-2 font-semibold text-slate-900">
                      <span>{item.EVENT_TYPE || `Status Transition (Stage ${item.STATUS_FROM} → Stage ${item.STATUS_TO})`}</span>
                    </div>
                    {item.MESSAGE && <p className="text-slate-600 font-medium">{item.MESSAGE}</p>}
                    <span className="text-slate-400 text-[10px] block">
                      {new Date(item.TIMESTAMP).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-xs text-slate-400 py-4">
                Application registered on {new Date(application.APPLIED_DATE || application.CREATED_AT).toLocaleDateString()}.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CUSTOM NOTE SECTION */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center space-x-2">
          <MessageSquare className="w-4 h-4 text-brand-600" />
          <span>Add Custom Application Note</span>
        </h3>

        <form onSubmit={handleAddNote} className="flex gap-3">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="e.g. Recruiter scheduled follow-up interview on Friday..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50 font-medium"
          />
          <button
            type="submit"
            disabled={addingNote || !newNote.trim()}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-white text-xs transition-colors flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
          >
            {addingNote ? (
              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Save Note</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
