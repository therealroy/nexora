import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building,
  MapPin,
  DollarSign,
  Briefcase,
  Clock,
  Sparkles,
  ExternalLink,
  Send,
  CheckCircle2
} from 'lucide-react';
import { jobsApi } from '../api/jobsApi';
import { extractErrorMessage } from '../api/apiClient';
import type { JobResponse } from '../types';
import { ScoreBadge } from '../components/common/ScoreBadge';
import { SmartApplyModal } from '../components/jobs/SmartApplyModal';
import { JobPreparationHub } from '../components/jobs/JobPreparationHub';

class SafeJobPreparationHub extends React.Component<
  { jobId: string; jobTitle?: string; companyName?: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.error('JobPreparationHub error caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return <JobPreparationHub {...this.props} />;
  }
}

export const JobDetailsPage: React.FC = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<JobResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [isSmartApplyOpen, setIsSmartApplyOpen] = useState(false);

  useEffect(() => {
    if (!jobId) return;
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const res = await jobsApi.getById(jobId);
        setJob(res.data);
        if (res.data?.APPLICATION_STATUS === 2) {
          setApplied(true);
        }
      } catch (err: any) {
        setError(extractErrorMessage(err) || 'Failed to load job details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [jobId]);

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <div className="w-8 h-8 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
        <div className="text-rose-600 text-sm font-medium">{error || 'Job not found.'}</div>
        <Link to="/jobs" className="text-xs text-brand-600 hover:underline font-semibold">
          Return to Jobs Index
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Link
        to="/jobs"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Opportunities</span>
      </Link>

      {/* Main Details Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-start space-x-4">
            {/* Company Logo / Avatar */}
            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-2 flex-shrink-0 shadow-xs overflow-hidden mt-1">
              {job.COMPANY_LOGO ? (
                <img
                  src={job.COMPANY_LOGO}
                  alt={job.COMPANY_NAME}
                  className="max-h-full max-w-full object-contain"
                  onError={(e: any) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = `<span class="font-bold text-brand-600 text-xl">${job.COMPANY_NAME ? job.COMPANY_NAME.charAt(0) : 'J'}</span>`;
                  }}
                />
              ) : (
                <span className="font-bold text-brand-600 text-xl">
                  {job.COMPANY_NAME ? job.COMPANY_NAME.charAt(0) : 'J'}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <span className="px-3 py-1 rounded-md bg-slate-100 text-xs font-mono text-brand-700 border border-slate-200 font-semibold">
                  {job.SOURCE_NAME}
                </span>
                {job.COMPANY_DOMAIN && (
                  <span className="text-xs text-slate-400 font-mono">
                    {job.COMPANY_DOMAIN.replace(/^https?:\/\//, '')}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-2">{job.JOB_TITLE}</h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2 font-medium">
                <span className="flex items-center"><Building className="w-4 h-4 mr-1 text-slate-400" />{job.COMPANY_NAME}</span>
                <span className="flex items-center"><MapPin className="w-4 h-4 mr-1 text-slate-400" />{job.LOCATION}</span>
                <span className="flex items-center"><Clock className="w-4 h-4 mr-1 text-slate-400" />Posted {new Date(job.POSTED_DATE).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start w-full sm:w-auto gap-3 pt-2 sm:pt-0">
            {job.MATCH_SCORE_PERCENT !== undefined && (
              <ScoreBadge score={job.MATCH_SCORE_PERCENT} size="lg" />
            )}

            {applied ? (
              <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center space-x-1.5 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                <span>Application Submitted</span>
              </div>
            ) : (
              <button
                onClick={() => setIsSmartApplyOpen(true)}
                className="px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-500 hover:from-brand-500 font-semibold text-white text-sm flex items-center space-x-2 shadow-md shadow-brand-500/20 transition-all cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Apply Now</span>
              </button>
            )}
          </div>
        </div>

        {/* Requirements & Description */}
        <div className="space-y-6 text-sm text-slate-700">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Job Description</h3>
            <p className="whitespace-pre-line leading-relaxed text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200">
              {job.DESCRIPTION || 'No description text provided for this job.'}
            </p>
          </div>

          {job.REQUIRED_SKILLS && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.REQUIRED_SKILLS.split(',').map((skill, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono text-brand-700 font-semibold">
                    {skill.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.JOB_URL && (
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-400">External Job Listing Reference</span>
              <a
                href={job.JOB_URL}
                target="_blank"
                rel="noreferrer"
                className="text-brand-600 hover:underline flex items-center space-x-1 font-semibold"
              >
                <span>Open Original Post</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* JOB-SPECIFIC PREPARATION HUB (One-Time Purchase Access)                   */}
      {/* ========================================================================= */}
      <SafeJobPreparationHub
        jobId={job.JOB_ID}
        jobTitle={job.JOB_TITLE}
        companyName={job.COMPANY_NAME}
      />

      {/* Smart Apply Popup Modal */}
      <SmartApplyModal
        job={job}
        isOpen={isSmartApplyOpen}
        onClose={() => setIsSmartApplyOpen(false)}
        onAppliedSuccess={() => setApplied(true)}
      />
    </div>
  );
};
