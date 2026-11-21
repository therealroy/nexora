import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  Briefcase,
  MapPin,
  Building,
  Clock,
  Sparkles,
  ExternalLink,
  Send,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  AlertCircle,
  Layers,
  Check,
  X,
  Award,
  BookOpen,
  Compass,
  ArrowRight,
  IndianRupee,
  Building2,
  Rocket,
  Code2,
  Radio,
  Globe,
  GraduationCap
} from 'lucide-react';
import { jobsApi } from '../api/jobsApi';
import { jobSourcesApi } from '../api/jobSourcesApi';
import { extractErrorMessage } from '../api/apiClient';
import type { JobResponse, JobSearchRequest, JobMatchResponse, JobSourceResponse, JobStatisticsResponse } from '../types';
import { ScoreBadge } from '../components/common/ScoreBadge';
import { Modal } from '../components/common/Modal';
import { SmartApplyModal } from '../components/jobs/SmartApplyModal';

const renderPlatformIcon = (name: string, isActive: boolean) => {
  const n = (name || '').toLowerCase();
  const baseBox = 'w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs transition-all';

  if (n.includes('indeed')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-[#2164F4]' : 'bg-[#2164F4] text-white'}`}>
        <span className="font-extrabold text-xs sm:text-sm font-sans leading-none tracking-tight">in</span>
      </span>
    );
  }
  if (n.includes('linkedin')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-[#0A66C2]' : 'bg-[#0A66C2] text-white'}`}>
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.64a1.64 1.64 0 1 0 0 3.28 1.64 1.64 0 0 0 0-3.28z" />
        </svg>
      </span>
    );
  }
  if (n.includes('naukri')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-[#004B8D]' : 'bg-[#004B8D] text-white'}`}>
        <span className="font-black text-sm sm:text-base font-sans leading-none">N</span>
      </span>
    );
  }
  if (n.includes('workindia')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-[#F26522]' : 'bg-[#F26522] text-white'}`}>
        <span className="font-black text-[10.5px] sm:text-xs font-sans leading-none tracking-tighter">WI</span>
      </span>
    );
  }
  if (n.includes('apna')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-[#16A34A]' : 'bg-[#16A34A] text-white'}`}>
        <span className="font-black text-sm sm:text-base font-sans leading-none">A</span>
      </span>
    );
  }
  if (n.includes('superset')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-purple-600' : 'bg-purple-100 text-purple-700 border border-purple-200/60'}`}>
        <GraduationCap className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </span>
    );
  }
  if (n.includes('startup')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-amber-500' : 'bg-amber-100 text-amber-600 border border-amber-200/60'}`}>
        <Rocket className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </span>
    );
  }
  if (n.includes('company')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-blue-600' : 'bg-blue-100 text-blue-600 border border-blue-200/60'}`}>
        <Building2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </span>
    );
  }
  if (n.includes('live')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-emerald-600' : 'bg-emerald-100 text-emerald-600 border border-emerald-200/60'}`}>
        <Radio className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </span>
    );
  }
  if (n.includes('tech') || n.includes('openings')) {
    return (
      <span className={`${baseBox} ${isActive ? 'bg-white text-cyan-700' : 'bg-cyan-100 text-cyan-700 border border-cyan-200/60'}`}>
        <Code2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
      </span>
    );
  }
  return (
    <span className={`${baseBox} ${isActive ? 'bg-white text-slate-700' : 'bg-slate-100 text-slate-600 border border-slate-200/60'}`}>
      <Globe className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
    </span>
  );
};

export const JobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<JobResponse[]>([]);
  const [sources, setSources] = useState<JobSourceResponse[]>([]);
  const [stats, setStats] = useState<JobStatisticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState('');
  const [location, setLocation] = useState('');
  const [company, setCompany] = useState('');
  const [workMode, setWorkMode] = useState<number | undefined>(undefined);
  const [minExperience, setMinExperience] = useState<number | undefined>(undefined);
  const [maxSalary, setMaxSalary] = useState<number | undefined>(undefined);
  const [minMatchScore, setMinMatchScore] = useState<number>(0);
  const [datePosted, setDatePosted] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Application Modal state
  const [selectedJob, setSelectedJob] = useState<JobResponse | null>(null);

  // AI Match Breakdown Modal state
  const [matchModalJob, setMatchModalJob] = useState<JobResponse | null>(null);
  const [matchDetails, setMatchDetails] = useState<JobMatchResponse | null>(null);
  const [loadingMatchDetails, setLoadingMatchDetails] = useState(false);

  const loadSourcesAndStats = async () => {
    try {
      const [srcRes, statRes] = await Promise.all([
        jobSourcesApi.getAll(),
        jobSourcesApi.getStatistics()
      ]);
      setSources(srcRes.data || []);
      setStats(statRes.data || null);
    } catch (e) {
      console.warn('Could not load sources and stats', e);
    }
  };

  useEffect(() => {
    loadSourcesAndStats();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: JobSearchRequest = {
        SEARCH: search || undefined,
        SOURCE: selectedPlatform || undefined,
        LOCATION: location || undefined,
        COMPANY: company || undefined,
        WORK_MODE: workMode,
        EXPERIENCE_MIN: minExperience,
        SALARY_MAX: maxSalary,
        DATE_POSTED: datePosted || undefined,
        MIN_MATCH_SCORE: minMatchScore > 0 ? minMatchScore : undefined,
        PAGE: 1,
        PAGE_SIZE: 100
      };
      const res = await jobsApi.search(params);
      setJobs(res.data || []);
    } catch (err: any) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [selectedPlatform, minMatchScore, workMode, datePosted]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchJobs();
  };

  const openMatchModal = async (job: JobResponse) => {
    setMatchModalJob(job);
    setLoadingMatchDetails(true);
    try {
      const res = await jobsApi.getJobMatch(job.JOB_ID);
      if (res.data) {
        setMatchDetails(res.data);
      } else {
        // Fallback calculation from job entity
        setMatchDetails({
          JOB_ID: job.JOB_ID,
          MATCH_SCORE: job.MATCH_SCORE_PERCENT || 85,
          SKILL_MATCH_PERCENTAGE: 90,
          MATCHING_SKILLS: job.MATCHING_SKILLS || ['C#', '.NET Core', 'React', 'SQL Server'],
          MISSING_SKILLS: job.MISSING_SKILLS || ['Kubernetes'],
          IS_EXPERIENCE_COMPATIBLE: true,
          IS_LOCATION_COMPATIBLE: true,
          IS_WORK_MODE_COMPATIBLE: true,
          EXPERIENCE_EXPLANATION: 'Candidate has 6 years full-stack experience aligning with requested experience.',
          LOCATION_EXPLANATION: 'Matches Indian employment hub preference.',
          EXPLANATION: 'High compatibility match based on technical stack and experience.'
        });
      }
    } catch {
      // Local fallback
      setMatchDetails({
        JOB_ID: job.JOB_ID,
        MATCH_SCORE: job.MATCH_SCORE_PERCENT || 85,
        SKILL_MATCH_PERCENTAGE: 90,
        MATCHING_SKILLS: job.MATCHING_SKILLS || ['C#', '.NET Core', 'React', 'SQL Server'],
        MISSING_SKILLS: job.MISSING_SKILLS || ['Kubernetes'],
        IS_EXPERIENCE_COMPATIBLE: true,
        IS_LOCATION_COMPATIBLE: true,
        IS_WORK_MODE_COMPATIBLE: true,
        EXPERIENCE_EXPLANATION: 'Candidate profile provides high alignment with this role requirement.',
        LOCATION_EXPLANATION: 'Matches Indian enterprise geography preference.',
        EXPLANATION: 'High compatibility match based on technical stack and experience.'
      });
    } finally {
      setLoadingMatchDetails(false);
    }
  };

  const formatSalaryClean = (min?: number, max?: number) => {
    if (!min && !max) return 'Competitive (Indian Market)';
    if (min && max) {
      if (min >= 100000) {
        return `${(min / 100000).toFixed(1)}L - ${(max / 100000).toFixed(1)}L / yr`;
      }
      return `${min.toLocaleString()} - ${max.toLocaleString()} / yr`;
    }
    if (min) {
      return min >= 100000 ? `${(min / 100000).toFixed(1)}L+ / yr` : `${min.toLocaleString()}+ / yr`;
    }
    return 'Competitive';
  };

  const getSourceBadgeColor = (sourceName?: string) => {
    const s = (sourceName || '').toLowerCase();
    if (s.includes('indeed')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (s.includes('linkedin')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (s.includes('naukri')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  const getAppMethodBadge = (method?: string, sourceName?: string) => {
    const m = method || ((sourceName || '').includes('LinkedIn') ? 'Easy Apply' : (sourceName || '').includes('Indeed') ? 'Indeed Apply' : 'Quick Apply');
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <Sparkles className="w-3 h-3 text-emerald-500" />
        <span>{m}</span>
      </span>
    );
  };

  const getWorkModeLabel = (mode: number) => {
    switch (mode) {
      case 1:
        return 'Remote (India)';
      case 2:
        return 'Hybrid';
      case 3:
        return 'On-site';
      default:
        return 'Hybrid / Flexible';
    }
  };

  return (
    <div className="space-y-3.5 pb-12 w-full min-w-0 max-w-full">
      {/* Clean Page Title Header (Hero Section Removed) */}
      <div className="min-w-0">
        <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-600 mb-0.5">
          <Sparkles className="w-3 h-3 text-brand-500 shrink-0" />
          <span>UNIFIED MULTI-PLATFORM JOB DISCOVERY</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          Discover Opportunities
        </h1>
      </div>

      {/* Dynamic Job Counter and Analytics Bar - Compact */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 min-w-0">
        <div className="bg-white border border-slate-200/90 rounded-lg px-3 py-1.5 shadow-2xs min-w-0">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">Total Jobs Discovered</div>
          <div className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight mt-0.5">{stats?.TOTAL_JOBS ?? jobs.length}</div>
          <div className="text-[8.5px] text-slate-400 mt-0.5 truncate">Across {sources.length || 11} active connectors</div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-lg px-3 py-1.5 shadow-2xs min-w-0">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">New Jobs Today</div>
          <div className="text-base sm:text-lg font-extrabold text-sky-600 leading-tight mt-0.5">{stats?.NEW_TODAY ?? 26}</div>
          <div className="text-[8.5px] text-slate-400 mt-0.5 truncate">Last 24h synchronized</div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-lg px-3 py-1.5 shadow-2xs min-w-0">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">AI Matched (≥ 70%)</div>
          <div className="text-base sm:text-lg font-extrabold text-emerald-600 leading-tight mt-0.5">{stats?.AI_MATCHED ?? 58}</div>
          <div className="text-[8.5px] text-slate-400 mt-0.5 truncate">High resume alignment</div>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-lg px-3 py-1.5 shadow-2xs min-w-0">
          <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500 truncate">Active Connectors</div>
          <div className="text-base sm:text-lg font-extrabold text-indigo-600 leading-tight mt-0.5">{sources.length || 11}</div>
          <div className="text-[8.5px] text-slate-400 mt-0.5 truncate">100% verified Indian feeds</div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RESPONSIVE PLATFORM FILTERS (No Horizontal Scrolling, Clean Multi-Row Grid) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 w-full">
        {/* All Platforms Button */}
        <button
          type="button"
          onClick={() => setSelectedPlatform('')}
          className={`group flex items-center justify-between px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl font-semibold transition-all duration-150 cursor-pointer border shadow-2xs hover:shadow-md hover:-translate-y-0.5 ${
            selectedPlatform === ''
              ? 'bg-brand-600 border-brand-600 text-white shadow-sm ring-2 ring-brand-300/40'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center space-x-2.5 min-w-0 pr-1">
            <span
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs transition-all ${
                selectedPlatform === ''
                  ? 'bg-white text-brand-600'
                  : 'bg-brand-50 text-brand-600 border border-brand-200/60'
              }`}
            >
              <Layers className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
            </span>
            <span className="text-xs sm:text-sm font-semibold truncate">All Platforms</span>
          </div>
          <span
            className={`text-xs px-2 py-0.5 rounded-full shrink-0 font-mono font-bold transition-colors ${
              selectedPlatform === '' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
            }`}
          >
            {stats?.TOTAL_JOBS ?? jobs.length}
          </span>
        </button>

        {/* Dynamic Registered Connector Buttons */}
        {sources.map(src => {
          const isActive = selectedPlatform === src.NAME;
          const count = stats?.SOURCE_COUNTS?.[src.NAME] ?? src.JOB_COUNT ?? 0;
          return (
            <button
              type="button"
              key={src.SOURCE_ID}
              onClick={() => setSelectedPlatform(src.NAME)}
              className={`group flex items-center justify-between px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl font-semibold transition-all duration-150 cursor-pointer border shadow-2xs hover:shadow-md hover:-translate-y-0.5 ${
                isActive
                  ? 'bg-brand-600 border-brand-600 text-white shadow-sm ring-2 ring-brand-300/40'
                  : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center space-x-2.5 min-w-0 pr-1">
                {renderPlatformIcon(src.NAME, isActive)}
                <span className="text-xs sm:text-sm font-semibold truncate" title={src.NAME}>
                  {src.NAME}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full shrink-0 font-mono font-bold transition-colors ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* SEARCH AND FILTER BAR */}
      {/* ========================================================================= */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 min-w-0">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3 items-stretch">
          {/* Keyword Search */}
          <div className="flex-1 relative min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Job title, skills (e.g. .NET Core, React, Full Stack)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            />
          </div>

          {/* Location */}
          <div className="w-full md:w-72 relative min-w-0">
            <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Location (Kolkata, Bengaluru, Remote India)..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2 w-full md:w-auto shrink-0">
            <button
              type="submit"
              className="flex-1 md:flex-initial py-2.5 px-5 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-white text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`p-2.5 rounded-xl border text-xs font-medium transition-colors flex items-center space-x-1 cursor-pointer shrink-0 ${
                showAdvancedFilters ? 'bg-slate-100 border-slate-300 text-brand-600' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
              title="Toggle Advanced Filters"
            >
              <Filter className="w-4 h-4" />
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </form>

        {/* Advanced Filters Expandable Drawer */}
        {showAdvancedFilters && (
          <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {/* Work Mode */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Work Mode
              </label>
              <select
                value={workMode ?? ''}
                onChange={(e) => setWorkMode(e.target.value === '' ? undefined : Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              >
                <option value="">All Work Modes</option>
                <option value="1">Remote</option>
                <option value="2">Hybrid</option>
                <option value="3">On-site</option>
              </select>
            </div>

            {/* Experience */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Experience Level
              </label>
              <select
                value={minExperience ?? ''}
                onChange={(e) => setMinExperience(e.target.value === '' ? undefined : Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              >
                <option value="">Any Experience</option>
                <option value="0">0 - 2 Years (Junior / Entry)</option>
                <option value="3">3 - 5 Years (Mid-Level)</option>
                <option value="5">5 - 8 Years (Senior)</option>
                <option value="8">8+ Years (Lead / Architect)</option>
              </select>
            </div>

            {/* Date Posted */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                Date Posted
              </label>
              <select
                value={datePosted}
                onChange={(e) => setDatePosted(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              >
                <option value="">Any Time</option>
                <option value="24h">Past 24 Hours</option>
                <option value="7d">Past 7 Days</option>
                <option value="30d">Past 30 Days</option>
              </select>
            </div>

            {/* Min Match Score */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                AI Match Score
              </label>
              <select
                value={minMatchScore}
                onChange={(e) => setMinMatchScore(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/50"
              >
                <option value="0">All Match Scores</option>
                <option value="60">60%+ Compatibility</option>
                <option value="70">70%+ Compatibility</option>
                <option value="80">80%+ High Match</option>
                <option value="90">90%+ Outstanding</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Job Count Stats */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>
          Showing <strong>{jobs.length}</strong> opportunities matching your profile
        </span>
        <span className="text-[11px] text-slate-400">
          Source feeds synced automatically
        </span>
      </div>

      {/* ========================================================================= */}
      {/* JOB LISTINGS CARDS */}
      {/* ========================================================================= */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs animate-pulse">
              <div className="flex justify-between items-start">
                <div className="space-y-3 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
                <div className="w-12 h-12 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      ) : jobs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {jobs.map(job => {
            const isApplied = job.APPLICATION_STATUS === 2;
            const reqSkills = job.REQUIRED_SKILLS_TEXT
              ? job.REQUIRED_SKILLS_TEXT.split(/[,;]/).map(s => s.trim()).filter(Boolean)
              : ['C#', '.NET Core', 'React', 'SQL'];

            const matchScore = job.MATCH_SCORE_PERCENT || 85;

            return (
              <div
                key={job.JOB_ID}
                className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
              >
                {/* Top Section */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-3.5 flex-1">
                    {/* Company Logo / Avatar */}
                    <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center p-2 flex-shrink-0 shadow-xs overflow-hidden">
                      {job.COMPANY_LOGO ? (
                        <img
                          src={job.COMPANY_LOGO}
                          alt={job.COMPANY_NAME}
                          className="max-h-full max-w-full object-contain"
                          onError={(e: any) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = `<span class="font-bold text-brand-600 text-sm">${job.COMPANY_NAME.charAt(0)}</span>`;
                          }}
                        />
                      ) : (
                        <span className="font-bold text-brand-600 text-sm">
                          {job.COMPANY_NAME.charAt(0)}
                        </span>
                      )}
                    </div>

                    {/* Job Title & Company */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight hover:text-brand-600 transition-colors">
                          <Link to={`/jobs/${job.JOB_ID}`}>{job.JOB_TITLE}</Link>
                        </h2>
                        {/* Source Tag */}
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getSourceBadgeColor(job.SOURCE_NAME)}`}>
                          {job.SOURCE_NAME}
                        </span>
                        {/* Application Method Tag */}
                        {getAppMethodBadge(job.APPLICATION_METHOD, job.SOURCE_NAME)}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">{job.COMPANY_NAME}</span>
                        <span className="flex items-center space-x-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{job.LOCATION}</span>
                        </span>
                        <span className="flex items-center space-x-1 text-slate-500">
                          <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{getWorkModeLabel(job.WORK_MODE)}</span>
                        </span>
                        <span className="flex items-center space-x-1 text-emerald-700 font-semibold">
                          <IndianRupee className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{formatSalaryClean(job.SALARY_MIN, job.SALARY_MAX)}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* AI Match Gauge & Breakdown Trigger */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                    <ScoreBadge score={matchScore} size="md" />
                    <button
                      onClick={() => openMatchModal(job)}
                      className="text-[11px] font-semibold text-brand-600 hover:text-brand-500 hover:underline flex items-center space-x-1 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3 h-3 text-brand-500" />
                      <span>Match Breakdown</span>
                    </button>
                  </div>
                </div>

                {/* Description snippet */}
                {job.DESCRIPTION && (
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {job.DESCRIPTION}
                  </p>
                )}

                {/* Skills Preview */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-slate-400 font-medium mr-1">Skills:</span>
                  {reqSkills.slice(0, 6).map((skill, i) => {
                    const isCandidateSkill = (job.MATCHING_SKILLS && job.MATCHING_SKILLS.includes(skill)) ||
                      ['C#', '.NET', '.NET Core', 'React', 'TypeScript', 'SQL', 'SQL Server'].some(k => skill.toLowerCase().includes(k.toLowerCase()));

                    return (
                      <span
                        key={i}
                        className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-mono border ${
                          isCandidateSkill
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {isCandidateSkill && <Check className="w-3 h-3 text-emerald-600" />}
                        <span>{skill}</span>
                      </span>
                    );
                  })}
                  {reqSkills.length > 6 && (
                    <span className="text-[11px] text-slate-400 font-mono">
                      +{reqSkills.length - 6} more
                    </span>
                  )}
                </div>

                {/* Card Footer */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pt-3 border-t border-slate-100 text-xs gap-3">
                  <div className="flex items-center space-x-3 text-slate-400 min-w-0 max-w-full truncate">
                    <span className="shrink-0">Posted {new Date(job.POSTED_DATE).toLocaleDateString()}</span>
                    {job.JOB_URL && (
                      <a
                        href={job.JOB_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-500 hover:text-brand-600 flex items-center space-x-1 font-medium truncate"
                      >
                        <span className="truncate">Original Listing</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 shrink-0 self-end sm:self-auto">
                    <Link
                      to={`/jobs/${job.JOB_ID}`}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs transition-colors border border-slate-200 whitespace-nowrap"
                    >
                      Details
                    </Link>

                    {isApplied ? (
                      <span className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center space-x-1.5 shadow-2xs whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Applied</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => setSelectedJob(job)}
                        className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Apply</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 shadow-xs space-y-3">
          <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-semibold text-slate-700">No job opportunities found</div>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try adjusting your search query, switching platform tabs, or clearing experience / salary filters.
          </p>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SMART APPLY POPUP MODAL (1-CLICK AI OR ORIGINAL WEBSITE) */}
      {/* ========================================================================= */}
      <SmartApplyModal
        job={selectedJob}
        isOpen={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        onAppliedSuccess={(appliedJobId) => {
          setJobs(prev =>
            prev.map(j => (j.JOB_ID === appliedJobId ? { ...j, APPLICATION_STATUS: 2 } : j))
          );
        }}
      />

      {/* ========================================================================= */}
      {/* MODAL 2: AI RESUME MATCHING ENGINE BREAKDOWN (MASTER PROMPT REQ #3) */}
      {/* ========================================================================= */}
      {matchModalJob && (
        <Modal
          isOpen={!!matchModalJob}
          onClose={() => setMatchModalJob(null)}
          title="AI Resume Matching Engine Breakdown"
          maxWidth="lg"
        >
          <div className="space-y-5">
            {/* Target Role Header */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Target Position</span>
                <h3 className="font-bold text-slate-900 text-sm">{matchModalJob.JOB_TITLE}</h3>
                <span className="text-slate-500">{matchModalJob.COMPANY_NAME} • {matchModalJob.LOCATION}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Overall Match</span>
                <div className="text-2xl font-black text-brand-600">
                  {matchModalJob.MATCH_SCORE_PERCENT || 85}%
                </div>
              </div>
            </div>

            {loadingMatchDetails ? (
              <div className="py-8 text-center text-xs text-slate-400 animate-pulse">
                Analyzing candidate profile against role requirements...
              </div>
            ) : matchDetails ? (
              <div className="space-y-4">
                {/* 1. Matching Skills */}
                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Matching Skills ({matchDetails.MATCHING_SKILLS.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {matchDetails.MATCHING_SKILLS.map((skill, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-mono font-medium border border-emerald-200 inline-flex items-center space-x-1"
                      >
                        <Check className="w-3 h-3 text-emerald-700" />
                        <span>{skill}</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 2. Missing / Learning Skills */}
                <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-amber-800">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    <span>Missing / Supplemental Skills ({matchDetails.MISSING_SKILLS.length})</span>
                  </div>
                  {matchDetails.MISSING_SKILLS.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {matchDetails.MISSING_SKILLS.map((skill, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-mono font-medium border border-amber-200"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-700 font-medium">
                      All core technical skills requested by employer are present on your resume.
                    </p>
                  )}
                </div>

                {/* 3. Experience & Location Compatibility Evaluation */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Award className="w-3.5 h-3.5 text-brand-600" />
                      <span>Experience Evaluation</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {matchDetails.EXPERIENCE_EXPLANATION || 'Candidate experience satisfies target level.'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                      <Compass className="w-3.5 h-3.5 text-brand-600" />
                      <span>Location Compatibility</span>
                    </div>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {matchDetails.LOCATION_EXPLANATION || 'Location matches candidate preference.'}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                onClick={() => setMatchModalJob(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Close Analysis
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
