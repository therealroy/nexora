import React, { useState, useEffect, useMemo } from 'react';
import { 
  Briefcase, 
  Search, 
  RefreshCw, 
  Building, 
  MapPin, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  X, 
  Check, 
  Image as ImageIcon, 
  Globe, 
  DollarSign, 
  Sparkles, 
  AlertCircle,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
  Plus,
  Link as LinkIcon
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { showDeleteConfirm, showToast } from '../utils/sweetAlert';

interface AdminJob {
  JOB_ID: string;
  EXTERNAL_JOB_ID?: string;
  JOB_TITLE: string;
  COMPANY_NAME: string;
  COMPANY_DOMAIN?: string;
  COMPANY_LOGO?: string;
  LOCATION: string;
  SOURCE_NAME: string;
  JOB_TYPE: number;
  WORK_MODE: number;
  SALARY_MIN?: number;
  SALARY_MAX?: number;
  MIN_EXPERIENCE?: number;
  MAX_EXPERIENCE?: number;
  JOB_URL?: string;
  APPLICATION_URL?: string;
  REQUIRED_SKILLS?: string;
  DESCRIPTION?: string;
  POSTED_DATE: string;
  STATUS: string;
  APPLICATION_COUNT?: number;
}

const WORK_MODE_MAP: Record<number, string> = {
  0: 'On-Site',
  1: 'Hybrid',
  2: 'Remote',
};

const JOB_TYPE_MAP: Record<number, string> = {
  0: 'Full-time',
  1: 'Part-time',
  2: 'Contract',
  3: 'Internship',
  4: 'Freelance',
};

export const AdminJobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  // Edit Modal State
  const [editingJob, setEditingJob] = useState<AdminJob | null>(null);
  const [saving, setSaving] = useState(false);
  const [logoPreviewError, setLogoPreviewError] = useState(false);

  // Add Job Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [addFormData, setAddFormData] = useState({
    JOB_TITLE: '',
    COMPANY_NAME: '',
    COMPANY_DOMAIN: '',
    COMPANY_LOGO: '',
    LOCATION: 'Bengaluru, India',
    WORK_MODE: 1, // 0=On-Site, 1=Hybrid, 2=Remote
    JOB_TYPE: 0, // 0=Full-time
    SALARY_MIN: '1200000',
    SALARY_MAX: '2200000',
    MIN_EXPERIENCE: 2,
    MAX_EXPERIENCE: 6,
    JOB_URL: '',
    APPLICATION_URL: '',
    REQUIRED_SKILLS: 'C#, ASP.NET Core, React, SQL Server, Cloud',
    DESCRIPTION: '',
    SOURCE_NAME: 'Company Career Pages',
    IS_ACTIVE: true
  });

  // Delete State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getJobs();
      setJobs(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch platform job listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  // Distinct sources for filter
  const sources = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach(j => {
      if (j.SOURCE_NAME) set.add(j.SOURCE_NAME);
    });
    return Array.from(set);
  }, [jobs]);

  // Filtered jobs
  const filteredJobs = useMemo(() => {
    return jobs.filter(j => {
      const matchesSearch = 
        !searchTerm ||
        j.JOB_TITLE?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.COMPANY_NAME?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.LOCATION?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        j.REQUIRED_SKILLS?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesSource = selectedSource === 'ALL' || j.SOURCE_NAME === selectedSource;
      const matchesStatus = 
        selectedStatus === 'ALL' || 
        (selectedStatus === 'Active' && j.STATUS === 'Active') ||
        (selectedStatus === 'Expired' && j.STATUS !== 'Active');

      return matchesSearch && matchesSource && matchesStatus;
    });
  }, [jobs, searchTerm, selectedSource, selectedStatus]);

  // Handle open add modal
  const handleOpenAddModal = () => {
    setAddFormData({
      JOB_TITLE: '',
      COMPANY_NAME: '',
      COMPANY_DOMAIN: '',
      COMPANY_LOGO: '',
      LOCATION: 'Bengaluru, India',
      WORK_MODE: 1,
      JOB_TYPE: 0,
      SALARY_MIN: '1200000',
      SALARY_MAX: '2200000',
      MIN_EXPERIENCE: 2,
      MAX_EXPERIENCE: 6,
      JOB_URL: '',
      APPLICATION_URL: '',
      REQUIRED_SKILLS: 'C#, ASP.NET Core, React, SQL Server, Cloud',
      DESCRIPTION: '',
      SOURCE_NAME: 'Company Career Pages',
      IS_ACTIVE: true
    });
    setIsAddModalOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
    setAddSaving(false);
  };

  const handleSaveNewJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFormData.JOB_TITLE.trim() || !addFormData.COMPANY_NAME.trim() || !addFormData.JOB_URL.trim()) {
      setError('Job Title, Company Name, and Career Page URL are required.');
      return;
    }

    try {
      setAddSaving(true);
      setError(null);

      const payload = {
        JOB_TITLE: addFormData.JOB_TITLE.trim(),
        COMPANY_NAME: addFormData.COMPANY_NAME.trim(),
        COMPANY_DOMAIN: addFormData.COMPANY_DOMAIN?.trim() || undefined,
        COMPANY_LOGO: addFormData.COMPANY_LOGO?.trim() || undefined,
        LOCATION: addFormData.LOCATION.trim(),
        DESCRIPTION: addFormData.DESCRIPTION?.trim() || undefined,
        WORK_MODE: Number(addFormData.WORK_MODE),
        JOB_TYPE: Number(addFormData.JOB_TYPE),
        SALARY_MIN: addFormData.SALARY_MIN ? Number(addFormData.SALARY_MIN) : null,
        SALARY_MAX: addFormData.SALARY_MAX ? Number(addFormData.SALARY_MAX) : null,
        MIN_EXPERIENCE: addFormData.MIN_EXPERIENCE ? Number(addFormData.MIN_EXPERIENCE) : null,
        MAX_EXPERIENCE: addFormData.MAX_EXPERIENCE ? Number(addFormData.MAX_EXPERIENCE) : null,
        JOB_URL: addFormData.JOB_URL.trim(),
        APPLICATION_URL: addFormData.APPLICATION_URL?.trim() || addFormData.JOB_URL.trim(),
        REQUIRED_SKILLS: addFormData.REQUIRED_SKILLS?.trim() || undefined,
        SOURCE_NAME: addFormData.SOURCE_NAME || 'Company Career Pages',
        IS_ACTIVE: addFormData.IS_ACTIVE
      };

      await adminApi.createJob(payload);
      setSuccessMessage(`Job "${addFormData.JOB_TITLE}" created and linked to real career page successfully!`);
      setTimeout(() => setSuccessMessage(null), 5000);
      setIsAddModalOpen(false);
      await fetchJobs();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to create job posting.');
    } finally {
      setAddSaving(false);
    }
  };

  // Handle open edit modal
  const handleOpenEdit = (job: AdminJob) => {
    setEditingJob({ ...job });
    setLogoPreviewError(false);
  };

  // Handle close edit modal
  const handleCloseEdit = () => {
    setEditingJob(null);
    setSaving(false);
    setLogoPreviewError(false);
  };

  // Handle save edited job
  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;

    try {
      setSaving(true);
      setError(null);

      const payload = {
        JOB_TITLE: editingJob.JOB_TITLE,
        COMPANY_NAME: editingJob.COMPANY_NAME,
        COMPANY_DOMAIN: editingJob.COMPANY_DOMAIN,
        COMPANY_LOGO: editingJob.COMPANY_LOGO,
        LOCATION: editingJob.LOCATION,
        DESCRIPTION: editingJob.DESCRIPTION,
        WORK_MODE: Number(editingJob.WORK_MODE),
        JOB_TYPE: Number(editingJob.JOB_TYPE),
        SALARY_MIN: editingJob.SALARY_MIN ? Number(editingJob.SALARY_MIN) : null,
        SALARY_MAX: editingJob.SALARY_MAX ? Number(editingJob.SALARY_MAX) : null,
        MIN_EXPERIENCE: editingJob.MIN_EXPERIENCE ? Number(editingJob.MIN_EXPERIENCE) : null,
        MAX_EXPERIENCE: editingJob.MAX_EXPERIENCE ? Number(editingJob.MAX_EXPERIENCE) : null,
        JOB_URL: editingJob.JOB_URL,
        APPLICATION_URL: editingJob.APPLICATION_URL,
        REQUIRED_SKILLS: editingJob.REQUIRED_SKILLS,
        IS_ACTIVE: editingJob.STATUS === 'Active'
      };

      await adminApi.updateJob(editingJob.JOB_ID, payload);

      setSuccessMessage(`Job "${editingJob.JOB_TITLE}" updated successfully!`);
      setTimeout(() => setSuccessMessage(null), 4000);

      // Refresh list
      await fetchJobs();
      handleCloseEdit();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to update job details.');
    } finally {
      setSaving(false);
    }
  };

  // Handle delete job
  const handleDeleteJob = async (jobId: string, jobTitle: string) => {
    const confirmed = await showDeleteConfirm(`job "${jobTitle}"`);
    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(jobId);
      await adminApi.deleteJob(jobId);
      showToast(`Job "${jobTitle}" was deleted.`);
      setJobs(prev => prev.filter(j => j.JOB_ID !== jobId));
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete job.');
    } finally {
      setDeletingId(null);
    }
  };

  // Helper to resolve company logo display
  const getLogoSrc = (job: { COMPANY_LOGO?: string; COMPANY_DOMAIN?: string }) => {
    if (job.COMPANY_LOGO && job.COMPANY_LOGO.trim() !== '') {
      return job.COMPANY_LOGO;
    }
    if (job.COMPANY_DOMAIN && job.COMPANY_DOMAIN.trim() !== '') {
      return job.COMPANY_DOMAIN.startsWith('http')
        ? job.COMPANY_DOMAIN
        : `https://logo.clearbit.com/${job.COMPANY_DOMAIN.trim().replace(/^https?:\/\//, '').split('/')[0]}`;
    }
    return null;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Briefcase className="w-7 h-7 text-purple-600" />
          <span>System Job Listings</span>
        </h1>

        <div className="flex items-center gap-3">
          <button
            onClick={handleOpenAddModal}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-sm transition-all shadow-md shadow-purple-600/20 cursor-pointer"
            title="Manually post a real job"
          >
            <Plus className="w-4 h-4" />
            <span>Add Real Job Post</span>
          </button>
          <button
            onClick={fetchJobs}
            disabled={loading}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer"
            title="Refresh job listings"
          >
            <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="flex items-center space-x-3 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm shadow-sm animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center space-x-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm shadow-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Search and Filters Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by job title, company name, location, or skills..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400"
            />
          </div>

          {/* Platform Source Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
            >
              <option value="ALL">All Platforms & Feeds</option>
              {sources.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Expired">Expired / Inactive</option>
            </select>
          </div>
        </div>

        {/* Counter Badge */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <span>
            Showing <strong className="text-slate-800">{filteredJobs.length}</strong> of{' '}
            <strong className="text-slate-800">{jobs.length}</strong> indexed jobs
          </span>
          {(searchTerm || selectedSource !== 'ALL' || selectedStatus !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedSource('ALL');
                setSelectedStatus('ALL');
              }}
              className="text-indigo-600 hover:text-indigo-800 font-semibold"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Jobs Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-4 px-5">Job Title & Company</th>
                <th className="py-4 px-4">Platform</th>
                <th className="py-4 px-4">Location & Mode</th>
                <th className="py-4 px-4">Salary & Experience</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="w-8 h-8 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
                      <span className="text-xs text-slate-500 font-medium">Loading catalog...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredJobs.length > 0 ? (
                filteredJobs.map((j) => {
                  const logoUrl = getLogoSrc(j);
                  return (
                    <tr key={j.JOB_ID} className="hover:bg-slate-50/80 transition-colors group">
                      {/* Company & Logo & Title */}
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-3.5">
                          {/* Logo avatar */}
                          <div className="w-11 h-11 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center flex-shrink-0 shadow-xs overflow-hidden group-hover:border-indigo-300 transition-colors">
                            {logoUrl ? (
                              <img
                                src={logoUrl}
                                alt={j.COMPANY_NAME}
                                className="w-full h-full object-contain rounded-lg"
                                onError={(e) => {
                                  // Fallback to building icon on error
                                  (e.target as HTMLElement).style.display = 'none';
                                  (e.currentTarget.parentElement?.querySelector('.logo-fallback') as HTMLElement)?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <div className={`logo-fallback ${logoUrl ? 'hidden' : ''} flex items-center justify-center w-full h-full bg-indigo-50 text-indigo-700 font-bold text-sm rounded-lg`}>
                              {j.COMPANY_NAME ? j.COMPANY_NAME.charAt(0).toUpperCase() : <Building className="w-4 h-4" />}
                            </div>
                          </div>

                          <div className="min-w-0 max-w-md">
                            <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                              {j.JOB_TITLE}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center space-x-1.5 mt-0.5">
                              <Building className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span className="font-medium text-slate-700">{j.COMPANY_NAME}</span>
                              {j.COMPANY_DOMAIN && (
                                <span className="text-[11px] text-slate-400">({j.COMPANY_DOMAIN})</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Source */}
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200/80 text-xs font-semibold text-sky-700">
                          {j.SOURCE_NAME || 'Direct'}
                        </span>
                      </td>

                      {/* Location & Mode */}
                      <td className="py-4 px-4 text-xs">
                        <div className="text-slate-800 font-medium flex items-center space-x-1">
                          <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          <span className="truncate max-w-[140px]">{j.LOCATION || 'Any'}</span>
                        </div>
                        <div className="text-slate-400 text-[11px] mt-0.5">
                          {WORK_MODE_MAP[j.WORK_MODE] || 'Full-time'}
                        </div>
                      </td>

                      {/* Salary & Experience */}
                      <td className="py-4 px-4 text-xs">
                        <div className="text-slate-800 font-medium">
                          {j.SALARY_MIN || j.SALARY_MAX ? (
                            `₹${(j.SALARY_MIN || 0).toLocaleString()} - ₹${(j.SALARY_MAX || 0).toLocaleString()}`
                          ) : (
                            <span className="text-slate-400">Competitive</span>
                          )}
                        </div>
                        <div className="text-slate-500 text-[11px] mt-0.5">
                          {j.MIN_EXPERIENCE || j.MAX_EXPERIENCE ? (
                            `${j.MIN_EXPERIENCE || 0} - ${j.MAX_EXPERIENCE || '+'} yrs exp`
                          ) : (
                            'Experience not specified'
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            j.STATUS === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {j.STATUS === 'Active' ? 'Active' : 'Expired'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {/* Edit button */}
                          <button
                            onClick={() => handleOpenEdit(j)}
                            className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors border border-indigo-200"
                            title="Edit job title, logo, company, and details"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {/* Original URL link */}
                          {(j.APPLICATION_URL || j.JOB_URL) && (
                            <a
                              href={j.APPLICATION_URL || j.JOB_URL}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              title="Visit Original Link"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}

                          {/* Delete button */}
                          <button
                            onClick={() => handleDeleteJob(j.JOB_ID, j.JOB_TITLE)}
                            disabled={deletingId === j.JOB_ID}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                            title="Delete Job"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-sm">
                    No matching job records found. Try modifying your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT JOB MODAL */}
      {editingJob && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden my-8 animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-xs">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Edit Job Listing Content</h3>
                  <p className="text-xs text-slate-500">
                    Modify job name, company logo, salary range, and application links.
                  </p>
                </div>
              </div>

              <button
                onClick={handleCloseEdit}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveJob} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Live Logo Preview Box */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/70 via-purple-50/50 to-blue-50/70 border border-indigo-100 flex flex-col sm:flex-row items-center sm:items-start space-y-3 sm:space-y-0 sm:space-x-4">
                <div className="w-16 h-16 rounded-2xl bg-white border border-indigo-200/80 p-2 shadow-sm flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {getLogoSrc(editingJob) && !logoPreviewError ? (
                    <img
                      src={getLogoSrc(editingJob)!}
                      alt="Company Logo Preview"
                      className="w-full h-full object-contain"
                      onError={() => setLogoPreviewError(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 text-center">
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                      <span className="text-[9px] font-medium text-slate-400 mt-0.5">No Logo</span>
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start space-x-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                      Live Logo & Branding Preview
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-700">
                      {editingJob.SOURCE_NAME || 'Platform'}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-slate-900 mt-1">
                    {editingJob.JOB_TITLE || 'Job Title Preview'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {editingJob.COMPANY_NAME || 'Company Name'} • {editingJob.LOCATION || 'Location'}
                  </p>
                  <p className="text-[11px] text-indigo-600 mt-1">
                    Tip: Enter a direct image URL or company domain (e.g. <code>stripe.com</code>) to display the official logo automatically.
                  </p>
                </div>
              </div>

              {/* Form Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Job Title */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Job Title / Job Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={editingJob.JOB_TITLE}
                      onChange={(e) => setEditingJob({ ...editingJob, JOB_TITLE: e.target.value })}
                      placeholder="e.g. Senior Full Stack Engineer (.NET / React)"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium text-slate-900"
                    />
                  </div>
                </div>

                {/* Company Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={editingJob.COMPANY_NAME}
                      onChange={(e) => setEditingJob({ ...editingJob, COMPANY_NAME: e.target.value })}
                      placeholder="e.g. Google, Microsoft, Cyient"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                    />
                  </div>
                </div>

                {/* Company Domain */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Company Domain (for Auto Logo)
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={editingJob.COMPANY_DOMAIN || ''}
                      onChange={(e) => {
                        setLogoPreviewError(false);
                        setEditingJob({ ...editingJob, COMPANY_DOMAIN: e.target.value });
                      }}
                      placeholder="e.g. cyient.com or google.com"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                    />
                  </div>
                </div>

                {/* Company Logo URL */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Direct Company Logo Image URL
                  </label>
                  <div className="relative">
                    <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={editingJob.COMPANY_LOGO || ''}
                      onChange={(e) => {
                        setLogoPreviewError(false);
                        setEditingJob({ ...editingJob, COMPANY_LOGO: e.target.value });
                      }}
                      placeholder="https://example.com/logo.png"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 font-mono text-xs"
                    />
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Location <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      value={editingJob.LOCATION}
                      onChange={(e) => setEditingJob({ ...editingJob, LOCATION: e.target.value })}
                      placeholder="e.g. Hyderabad, India or Remote"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                    />
                  </div>
                </div>

                {/* Work Mode */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Work Mode
                  </label>
                  <select
                    value={editingJob.WORK_MODE}
                    onChange={(e) => setEditingJob({ ...editingJob, WORK_MODE: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  >
                    <option value={0}>On-Site</option>
                    <option value={1}>Hybrid</option>
                    <option value={2}>Remote</option>
                  </select>
                </div>

                {/* Job Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Job Type
                  </label>
                  <select
                    value={editingJob.JOB_TYPE}
                    onChange={(e) => setEditingJob({ ...editingJob, JOB_TYPE: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  >
                    <option value={0}>Full-time</option>
                    <option value={1}>Part-time</option>
                    <option value={2}>Contract</option>
                    <option value={3}>Internship</option>
                    <option value={4}>Freelance</option>
                  </select>
                </div>

                {/* Status Toggle */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Publication Status
                  </label>
                  <select
                    value={editingJob.STATUS}
                    onChange={(e) => setEditingJob({ ...editingJob, STATUS: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 font-semibold"
                  >
                    <option value="Active">Active (Visible to Candidates)</option>
                    <option value="Expired">Expired / Hidden</option>
                  </select>
                </div>

                {/* Salary Min / Max */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Salary Minimum (₹ / $)
                  </label>
                  <input
                    type="number"
                    value={editingJob.SALARY_MIN ?? ''}
                    onChange={(e) => setEditingJob({ ...editingJob, SALARY_MIN: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 1200000"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Salary Maximum (₹ / $)
                  </label>
                  <input
                    type="number"
                    value={editingJob.SALARY_MAX ?? ''}
                    onChange={(e) => setEditingJob({ ...editingJob, SALARY_MAX: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 2000000"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  />
                </div>

                {/* Experience Min / Max */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Min Experience (Years)
                  </label>
                  <input
                    type="number"
                    value={editingJob.MIN_EXPERIENCE ?? ''}
                    onChange={(e) => setEditingJob({ ...editingJob, MIN_EXPERIENCE: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 3"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Max Experience (Years)
                  </label>
                  <input
                    type="number"
                    value={editingJob.MAX_EXPERIENCE ?? ''}
                    onChange={(e) => setEditingJob({ ...editingJob, MAX_EXPERIENCE: e.target.value ? Number(e.target.value) : undefined })}
                    placeholder="e.g. 7"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  />
                </div>

                {/* Application URL */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Direct Application Gateway URL (Used by Smart Apply & Auto Apply)
                  </label>
                  <div className="relative">
                    <ExternalLink className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      value={editingJob.APPLICATION_URL || ''}
                      onChange={(e) => setEditingJob({ ...editingJob, APPLICATION_URL: e.target.value })}
                      placeholder="https://example.com/apply"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 font-mono text-xs"
                    />
                  </div>
                </div>

                {/* Job URL */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Original Job Listing URL
                  </label>
                  <input
                    type="url"
                    value={editingJob.JOB_URL || ''}
                    onChange={(e) => setEditingJob({ ...editingJob, JOB_URL: e.target.value })}
                    placeholder="https://example.com/jobs/123"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 font-mono text-xs"
                  />
                </div>

                {/* Required Skills */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Required Technical Skills (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={editingJob.REQUIRED_SKILLS || ''}
                    onChange={(e) => setEditingJob({ ...editingJob, REQUIRED_SKILLS: e.target.value })}
                    placeholder="C#, ASP.NET Core, React, SQL Server, Azure"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  />
                </div>

                {/* Job Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Job Description & Role Summary
                  </label>
                  <textarea
                    rows={4}
                    value={editingJob.DESCRIPTION || ''}
                    onChange={(e) => setEditingJob({ ...editingJob, DESCRIPTION: e.target.value })}
                    placeholder="Detailed responsibilities, expectations, and tech stack..."
                    className="w-full p-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 resize-y"
                  />
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 active:from-indigo-800 active:to-purple-800 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Save Job Details</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MANUALLY ADD REAL JOB & LINK CAREER PAGE MODAL                             */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in-0 duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between z-10">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Post Real Job & Link Career Page
                  </h3>
                  <p className="text-xs text-slate-500">
                    Manually publish verified openings with direct canonical destination links.
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseAddModal}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewJob} className="p-6 space-y-5">
              {/* Zero-404 Guarantee Callout */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-800">
                  <span className="font-bold block text-emerald-900">Zero-404 Verified Listing Guarantee:</span>
                  Enter the canonical URL directly from the company's official careers portal (Greenhouse, Lever, Workday, or direct careers page). Candidates clicking "Apply" or "Original Post" will navigate straight to this live page.
                </div>
              </div>

              {/* Row 1: Job Title & Company Name */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Job Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Cloud Solutions Architect"
                    value={addFormData.JOB_TITLE}
                    onChange={(e) => setAddFormData({ ...addFormData, JOB_TITLE: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Company Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Microsoft, Cloudflare, Swiggy"
                    value={addFormData.COMPANY_NAME}
                    onChange={(e) => {
                      const name = e.target.value;
                      const guessDomain = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com';
                      setAddFormData({
                        ...addFormData,
                        COMPANY_NAME: name,
                        COMPANY_DOMAIN: addFormData.COMPANY_DOMAIN || guessDomain
                      });
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-semibold"
                  />
                </div>
              </div>

              {/* Row 2: Official Career Page URL & Test Link Button */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-purple-600" />
                    <span>Official Career Page / Listing URL</span> <span className="text-rose-500">*</span>
                  </label>
                  {addFormData.JOB_URL && (
                    <button
                      type="button"
                      onClick={() => window.open(addFormData.JOB_URL, '_blank', 'noopener,noreferrer')}
                      className="text-xs font-bold text-purple-600 hover:text-purple-800 flex items-center gap-1 cursor-pointer"
                    >
                      <span>Test Career Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  required
                  placeholder="https://careers.company.com/job/12345 or https://boards.greenhouse.io/..."
                  value={addFormData.JOB_URL}
                  onChange={(e) => setAddFormData({ ...addFormData, JOB_URL: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900"
                />
                <p className="text-[11px] text-slate-500">
                  Must be the exact live canonical posting page URL. Guessed patterns are strictly prohibited.
                </p>
              </div>

              {/* Row 3: Application Gateway URL (Optional) & Source Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Direct Apply Gateway URL <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="url"
                    placeholder="Defaults to Career Page URL above"
                    value={addFormData.APPLICATION_URL}
                    onChange={(e) => setAddFormData({ ...addFormData, APPLICATION_URL: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Platform Connector / Source
                  </label>
                  <select
                    value={addFormData.SOURCE_NAME}
                    onChange={(e) => setAddFormData({ ...addFormData, SOURCE_NAME: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-medium"
                  >
                    <option value="Company Career Pages">Company Career Pages (Greenhouse / Lever / Direct)</option>
                    <option value="Startup Career Pages">Startup Career Pages</option>
                    <option value="India Tech Openings">India Tech Openings</option>
                    <option value="Live Job Feed">Live Job Feed</option>
                    <option value="Direct Employer Portal">Direct Employer Portal</option>
                  </select>
                </div>
              </div>

              {/* Row 4: Location, Work Mode, Job Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru, India or Remote"
                    value={addFormData.LOCATION}
                    onChange={(e) => setAddFormData({ ...addFormData, LOCATION: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Work Mode
                  </label>
                  <select
                    value={addFormData.WORK_MODE}
                    onChange={(e) => setAddFormData({ ...addFormData, WORK_MODE: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-medium"
                  >
                    <option value={2}>Remote</option>
                    <option value={1}>Hybrid</option>
                    <option value={0}>On-Site</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Employment Type
                  </label>
                  <select
                    value={addFormData.JOB_TYPE}
                    onChange={(e) => setAddFormData({ ...addFormData, JOB_TYPE: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-medium"
                  >
                    <option value={0}>Full-time</option>
                    <option value={1}>Part-time</option>
                    <option value={2}>Contract</option>
                    <option value={3}>Internship</option>
                    <option value={4}>Freelance</option>
                  </select>
                </div>
              </div>

              {/* Row 5: Salary & Experience */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Salary Min (₹ / $)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 1500000"
                    value={addFormData.SALARY_MIN}
                    onChange={(e) => setAddFormData({ ...addFormData, SALARY_MIN: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Salary Max (₹ / $)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 2800000"
                    value={addFormData.SALARY_MAX}
                    onChange={(e) => setAddFormData({ ...addFormData, SALARY_MAX: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Min Exp (Yrs)
                  </label>
                  <input
                    type="number"
                    value={addFormData.MIN_EXPERIENCE}
                    onChange={(e) => setAddFormData({ ...addFormData, MIN_EXPERIENCE: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Max Exp (Yrs)
                  </label>
                  <input
                    type="number"
                    value={addFormData.MAX_EXPERIENCE}
                    onChange={(e) => setAddFormData({ ...addFormData, MAX_EXPERIENCE: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none text-slate-900"
                  />
                </div>
              </div>

              {/* Row 6: Required Skills */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Required Skills & Technologies (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="C#, ASP.NET Core, React, SQL Server, Azure, Microservices"
                  value={addFormData.REQUIRED_SKILLS}
                  onChange={(e) => setAddFormData({ ...addFormData, REQUIRED_SKILLS: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 font-medium"
                />
              </div>

              {/* Row 7: Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Job Description & Key Responsibilities
                </label>
                <textarea
                  rows={4}
                  placeholder="Overview of the position, engineering team scope, day-to-day impact, and candidate requirements..."
                  value={addFormData.DESCRIPTION}
                  onChange={(e) => setAddFormData({ ...addFormData, DESCRIPTION: e.target.value })}
                  className="w-full p-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all text-slate-900 resize-y"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  disabled={addSaving}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-sm shadow-md shadow-purple-600/25 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {addSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Publishing Job...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Publish Verified Job</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
