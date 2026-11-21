import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Search,
  Filter,
  Building,
  MapPin,
  ExternalLink,
  RefreshCw,
  Mail,
  FileCheck,
  ArrowUpDown
} from 'lucide-react';
import { applicationsApi } from '../api/applicationsApi';
import type { ApplicationResponse, ApplicationSearchRequest } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const ApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Filters & Sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<number | undefined>(undefined);
  const [sourceFilter, setSourceFilter] = useState('');
  const [confirmationFilter, setConfirmationFilter] = useState<number | undefined>(undefined);
  const [sortBy, setSortBy] = useState<'latest' | 'oldest' | 'company' | 'status'>('latest');

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: ApplicationSearchRequest = {
        SEARCH: search || undefined,
        STATUS: statusFilter !== undefined && statusFilter !== -1 ? statusFilter : undefined,
        SOURCE: sourceFilter || undefined,
        PAGE: 1,
        PAGE_SIZE: 100
      };
      const res = await applicationsApi.search(params);
      let list = res.data || [];

      if (confirmationFilter !== undefined && confirmationFilter !== -1) {
        list = list.filter(a => a.CONFIRMATION_EMAIL_STATUS === confirmationFilter);
      }

      // Local sort
      list.sort((a, b) => {
        if (sortBy === 'latest') return new Date(b.APPLIED_DATE || b.CREATED_AT).getTime() - new Date(a.APPLIED_DATE || a.CREATED_AT).getTime();
        if (sortBy === 'oldest') return new Date(a.APPLIED_DATE || a.CREATED_AT).getTime() - new Date(b.APPLIED_DATE || b.CREATED_AT).getTime();
        if (sortBy === 'company') return a.COMPANY_NAME.localeCompare(b.COMPANY_NAME);
        if (sortBy === 'status') return a.STATUS - b.STATUS;
        return 0;
      });

      setApplications(list);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch application records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [statusFilter, sourceFilter, confirmationFilter, sortBy]);

  const handleStatusChange = async (appId: string, newStatus: number) => {
    try {
      await applicationsApi.updateStatus({ APPLICATION_ID: appId, STATUS: newStatus });
      setApplications(prev =>
        prev.map(app => (app.APPLICATION_ID === appId ? { ...app, STATUS: newStatus } : app))
      );
    } catch (err: any) {
      alert('Failed to update status: ' + (err?.message || 'Unknown error'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Application Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track submitted jobs, form payloads, confirmation emails, and real-time failure telemetry.
          </p>
        </div>

        <button
          onClick={fetchApplications}
          className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors self-start sm:self-auto cursor-pointer shadow-xs"
          title="Refresh List"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-4 top-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchApplications()}
              placeholder="Search by company, job title, or platform..."
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/50 text-sm font-medium"
            />
          </div>
          <button
            onClick={fetchApplications}
            className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 font-semibold text-white text-sm transition-colors cursor-pointer"
          >
            Search
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-1.5 font-semibold text-slate-700">
              <Filter className="w-4 h-4 text-brand-600" />
              <span>Filters:</span>
            </div>

            <select
              value={statusFilter === undefined ? -1 : statusFilter}
              onChange={(e) => setStatusFilter(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs focus:outline-none font-medium"
            >
              <option value={-1}>All Statuses</option>
              <option value={1}>Pending</option>
              <option value={2}>Applying</option>
              <option value={3}>Submitted</option>
              <option value={4}>Confirmed</option>
              <option value={5}>Failed</option>
              <option value={6}>Rejected</option>
              <option value={7}>Interview</option>
              <option value={8}>Offer</option>
              <option value={9}>Withdrawn</option>
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs focus:outline-none font-medium"
            >
              <option value="">All Platforms</option>
              <option value="LinkedIn">LinkedIn</option>
              <option value="Indeed">Indeed</option>
              <option value="Naukri">Naukri</option>
              <option value="Amazon Careers">Amazon Careers</option>
              <option value="Company Website">Company Website</option>
            </select>

            <select
              value={confirmationFilter === undefined ? -1 : confirmationFilter}
              onChange={(e) => setConfirmationFilter(Number(e.target.value))}
              className="bg-slate-50 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs focus:outline-none font-medium"
            >
              <option value={-1}>All Email Statuses</option>
              <option value={2}>Email Received (Confirmed)</option>
              <option value={1}>Email Pending</option>
              <option value={4}>Email Failed</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-slate-700">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs focus:outline-none font-medium"
            >
              <option value="latest">Latest Application</option>
              <option value="oldest">Oldest Application</option>
              <option value="company">Company Name</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Applications Data Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-4 px-4">Company</th>
                <th className="py-4 px-4">Job Title</th>
                <th className="py-4 px-4">Platform</th>
                <th className="py-4 px-4">Applied Date</th>
                <th className="py-4 px-4">Status</th>
                <th className="py-4 px-4">Resume Used</th>
                <th className="py-4 px-4">Email Confirmation</th>
                <th className="py-4 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="w-6 h-6 border-2 border-brand-500/20 border-t-brand-500 rounded-full animate-spin mx-auto" />
                  </td>
                </tr>
              ) : applications.length > 0 ? (
                applications.map((app) => (
                  <tr key={app.APPLICATION_ID} className="hover:bg-slate-50 transition-colors">
                    {/* Company */}
                    <td className="py-4 px-4 font-bold text-slate-900">
                      <div className="flex items-center space-x-2">
                        <Building className="w-4 h-4 text-slate-400" />
                        <span>{app.COMPANY_NAME}</span>
                      </div>
                    </td>

                    {/* Job Title */}
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">{app.JOB_TITLE}</div>
                      <div className="text-xs text-slate-400 flex items-center mt-0.5 font-medium">
                        <MapPin className="w-3 h-3 mr-1 text-slate-400" />
                        {app.LOCATION}
                      </div>
                    </td>

                    {/* Platform */}
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono text-brand-700 font-bold">
                        {app.SOURCE || app.SOURCE_NAME || 'Platform'}
                      </span>
                    </td>

                    {/* Applied Date */}
                    <td className="py-4 px-4 text-xs font-medium text-slate-600">
                      {new Date(app.APPLIED_DATE || app.APPLIED_AT || app.CREATED_AT).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>

                    {/* Status */}
                    <td className="py-4 px-4">
                      <StatusBadge status={app.STATUS} />
                    </td>

                    {/* Resume Used */}
                    <td className="py-4 px-4 text-xs font-medium text-slate-600">
                      <div className="flex items-center space-x-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[140px]" title={app.RESUME_NAME || 'Software_Developer_Resume.pdf'}>
                          {app.RESUME_NAME || 'Resume.pdf'}
                        </span>
                      </div>
                    </td>

                    {/* Email Confirmation */}
                    <td className="py-4 px-4">
                      {app.CONFIRMATION_EMAIL_STATUS === 2 || app.STATUS === 4 ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                          <Mail className="w-3 h-3" />
                          <span>Confirmed</span>
                        </span>
                      ) : app.STATUS === 5 ? (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
                          <span>N/A</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
                          <Mail className="w-3 h-3" />
                          <span>Pending</span>
                        </span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="py-4 px-4 text-right">
                      <Link
                        to={`/applications/${app.APPLICATION_ID}`}
                        className="px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold border border-brand-200 text-xs transition-colors inline-flex items-center space-x-1 cursor-pointer"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-sm font-medium">
                    No application records match your filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
