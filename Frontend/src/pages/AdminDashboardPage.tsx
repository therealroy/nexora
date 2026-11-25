import React, { useState, useEffect } from 'react';
import {
  Users,
  Briefcase,
  FileText,
  Globe,
  TrendingUp,
  ShieldCheck,
  RefreshCw,
  Activity
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { AdminDashboardResponse } from '../types';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getDashboard();
      setData(res.data);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch admin system dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminStats();
  }, []);

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <div className="w-8 h-8 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Activity className="w-7 h-7 text-purple-600" />
          <span>System Administration</span>
        </h1>

        <button
          onClick={fetchAdminStats}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer self-start sm:self-auto"
          title="Refresh metrics"
        >
          <RefreshCw className={`w-4 h-4 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      {/* Grid of Admin KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Registered Candidates */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Candidates</div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{data?.TOTAL_USERS ?? 0}</div>
          <div className="mt-2 text-xs text-purple-600 font-medium flex items-center space-x-1">
            <Users className="w-3.5 h-3.5" />
            <span>{data?.ACTIVE_USERS ?? 0} active candidates</span>
          </div>
        </div>

        {/* Total Indexed Jobs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Discovered Jobs</div>
          <div className="text-3xl font-bold text-sky-600 mt-2">{data?.TOTAL_JOBS ?? 0}</div>
          <div className="mt-2 text-xs text-sky-600 font-medium flex items-center space-x-1">
            <Briefcase className="w-3.5 h-3.5" />
            <span>{data?.ACTIVE_JOBS ?? 0} active listings</span>
          </div>
        </div>

        {/* Global Applications Created */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Applications</div>
          <div className="text-3xl font-bold text-emerald-600 mt-2">{data?.TOTAL_APPLICATIONS ?? 0}</div>
          <div className="mt-2 text-xs text-emerald-600 font-medium flex items-center space-x-1">
            <FileText className="w-3.5 h-3.5" />
            <span>{data?.SUBMITTED_APPLICATIONS ?? 0} submitted</span>
          </div>
        </div>

        {/* Applications Today */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm relative overflow-hidden">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Submissions Today</div>
          <div className="text-3xl font-bold text-amber-600 mt-2">{data?.APPLICATIONS_TODAY ?? 0}</div>
          <div className="mt-2 text-xs text-amber-600 font-medium flex items-center space-x-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{data?.APPLICATIONS_THIS_WEEK ?? 0} this week</span>
          </div>
        </div>
      </div>
    </div>
  );
};
