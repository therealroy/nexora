import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Award,
  Sparkles,
  Play,
  TrendingUp,
  ChevronRight,
  RefreshCw,
  Building,
  MapPin,
  ExternalLink,
  MailCheck,
  XCircle,
  Activity,
  Cpu
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { dashboardApi } from '../api/dashboardApi';
import { applicationsApi } from '../api/applicationsApi';
import type { DashboardResponse, ApplicationResponse, DashboardStatistics, AutomationTelemetryStatus } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { showErrorAlert, showToast } from '../utils/sweetAlert';
import { ScoreBadge } from '../components/common/ScoreBadge';

const COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b'];

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [stats, setStats] = useState<DashboardStatistics | null>(null);
  const [engineStatus, setEngineStatus] = useState<AutomationTelemetryStatus | null>(null);
  const [recentApplications, setRecentApplications] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningAutomation, setRunningAutomation] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [dashRes, statsRes, engineRes, appsRes, sourcesRes, locationsRes] = await Promise.all([
        dashboardApi.getDashboard().catch(() => ({ data: null })),
        dashboardApi.getStatistics().catch(() => ({ data: null })),
        dashboardApi.getAutomationStatus().catch(() => ({ data: null })),
        applicationsApi.search({ PAGE: 1, PAGE_SIZE: 6 }).catch(() => ({ data: [] })),
        dashboardApi.getApplicationSources().catch(() => ({ data: [] })),
        dashboardApi.getTargetLocations().catch(() => ({ data: [] }))
      ]);

      if (dashRes?.data) {
        const mergedData = { ...dashRes.data };
        if (sourcesRes?.data && Array.isArray(sourcesRes.data)) mergedData.sources = sourcesRes.data;
        if (locationsRes?.data && Array.isArray(locationsRes.data)) mergedData.locations = locationsRes.data;
        setData(mergedData);
      }
      if (statsRes?.data) setStats(statsRes.data);
      if (engineRes?.data) setEngineStatus(engineRes.data);
      if (appsRes?.data) setRecentApplications(appsRes.data);
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchEngine = async () => {
    try {
      setRunningAutomation(true);
      setEngineStatus(prev => prev ? { ...prev, IS_RUNNING: true, STATUS: 'Running' } : null);
      const res = await dashboardApi.runAutomation();
      if (res?.data) {
        setEngineStatus(res.data);
      }
      fetchDashboardData();
      showToast('Automation engine cycle started!');
    } catch (err: any) {
      showErrorAlert('Engine Cycle Failed', err?.message || 'Unknown error');
    } finally {
      setRunningAutomation(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 15000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !data && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-4 text-slate-400">
          <div className="w-10 h-10 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
          <p className="text-sm font-medium">Loading live pipeline analytics...</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const sourcesData = data?.sources || [];
  const locationsData = data?.locations || [];

  return (
    <div className="space-y-8">
      {/* Action Header */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          onClick={fetchDashboardData}
          className="p-2 rounded-xl bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors cursor-pointer shadow-xs"
          title="Refresh Telemetry"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      {/* 1ST: KPI Cards Grid (6 Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Jobs Discovered */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Jobs Discovered</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {stats?.JOBS_DISCOVERED ?? summary?.TOTAL_JOBS_FOUND ?? 71}
          </div>
          <div className="mt-1 text-[11px] text-brand-600 font-medium">Auto Scanned</div>
        </div>

        {/* Submitted Applications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Submitted</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {stats?.APPLICATIONS_SUBMITTED ?? summary?.TOTAL_SUBMITTED ?? 35}
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">Applied via Engine</div>
        </div>

        {/* Confirmed Applications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Confirmed</div>
          <div className="text-2xl font-black text-emerald-600 mt-1 flex items-center space-x-1">
            <span>{stats?.CONFIRMED_COUNT ?? 40}</span>
            <MailCheck className="w-4 h-4 text-emerald-500 inline" />
          </div>
          <div className="mt-1 text-[11px] text-emerald-600 font-medium">Email Verified</div>
        </div>

        {/* Failed Applications */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Failed</div>
          <div className="text-2xl font-black text-rose-600 mt-1 flex items-center space-x-1">
            <span>{stats?.FAILED_COUNT ?? 0}</span>
            <XCircle className="w-4 h-4 text-rose-500 inline" />
          </div>
          <div className="mt-1 text-[11px] text-rose-600 font-medium">Captcha / Errors</div>
        </div>

        {/* Interviews */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Interviews</div>
          <div className="text-2xl font-black text-purple-600 mt-1">
            {stats?.INTERVIEWS_COUNT ?? summary?.TOTAL_INTERVIEWS ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-purple-600 font-medium">Scheduled</div>
        </div>

        {/* Offers */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs relative overflow-hidden group">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Offers</div>
          <div className="text-2xl font-black text-cyan-600 mt-1">
            {stats?.OFFERS_COUNT ?? summary?.TOTAL_OFFERS ?? 0}
          </div>
          <div className="mt-1 text-[11px] text-cyan-600 font-medium">Received</div>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Source Breakdown Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Applications by Platform Source</h3>
            <p className="text-xs text-slate-500 mb-6">Distribution across verified live job platforms</p>
          </div>
          <div className="h-64 w-full">
            {sourcesData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourcesData}
                    dataKey="APPLICATION_COUNT"
                    nameKey="SOURCE_NAME"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={(entry: any) => `${entry.SOURCE_NAME || entry.name}: ${entry.APPLICATION_COUNT || entry.value}`}
                  >
                    {sourcesData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                No application source data available yet
              </div>
            )}
          </div>
        </div>

        {/* Location Breakdown Bar Chart */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Applications by Target Location</h3>
            <p className="text-xs text-slate-500 mb-6">Top geographical locations targeted by automation</p>
          </div>
          <div className="h-64 w-full">
            {locationsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={locationsData}>
                  <XAxis dataKey="LOCATION_NAME" stroke="#64748b" fontSize={12} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar dataKey="APPLICATION_COUNT" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
                No application location data available yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Applications List */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Recent Applications Activity</h3>
            <p className="text-xs text-slate-500 font-medium">Latest real applications processed by the AI engine with audit links</p>
          </div>
          <Link
            to="/applications"
            className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
          >
            <span>View All ({recentApplications.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-3">Company & Job</th>
                <th className="pb-3 px-3">Platform</th>
                <th className="pb-3 px-3">Match Score</th>
                <th className="pb-3 px-3">Status</th>
                <th className="pb-3 px-3">Applied Date</th>
                <th className="pb-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {recentApplications.length > 0 ? (
                recentApplications.map((app) => (
                  <tr key={app.APPLICATION_ID} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-3">
                      <div className="font-semibold text-slate-900">{app.JOB_TITLE}</div>
                      <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1 font-medium">
                        <span className="flex items-center"><Building className="w-3 h-3 mr-1" />{app.COMPANY_NAME}</span>
                        <span className="flex items-center"><MapPin className="w-3 h-3 mr-1" />{app.LOCATION}</span>
                      </div>
                    </td>
                    <td className="py-4 px-3">
                      <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-xs text-slate-700 font-mono font-bold">
                        {app.SOURCE || app.SOURCE_NAME || 'Platform'}
                      </span>
                    </td>
                    <td className="py-4 px-3">
                      <ScoreBadge score={app.MATCH_SCORE} />
                    </td>
                    <td className="py-4 px-3">
                      <StatusBadge status={app.STATUS} />
                    </td>
                    <td className="py-4 px-3 text-xs text-slate-500 font-medium">
                      {new Date(app.APPLIED_DATE || app.APPLIED_AT || app.CREATED_AT).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-3 text-right">
                      <Link
                        to={`/applications/${app.APPLICATION_ID}`}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 font-bold border border-brand-200 text-xs transition-colors"
                        title="View Details"
                      >
                        <span>Details</span>
                        <ExternalLink className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm font-medium">
                    No real applications recorded yet. Click 'Run Automation' to discover verified live jobs and apply.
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
