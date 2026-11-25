import React, { useState, useEffect } from 'react';
import { FileText, RefreshCw, Building, MapPin } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import { StatusBadge } from '../components/common/StatusBadge';
import { ScoreBadge } from '../components/common/ScoreBadge';

export const AdminApplicationsPage: React.FC = () => {
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApps = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getApplications();
      setApplications(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch global applications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <FileText className="w-7 h-7 text-purple-600" />
          <span>System Applications</span>
        </h1>

        <button
          onClick={fetchApps}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer self-start sm:self-auto"
          title="Refresh applications"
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

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase tracking-wider">
                <th className="py-4 px-4">Job & Candidate</th>
                <th className="py-4 px-4">Platform</th>
                <th className="py-4 px-4">AI Score</th>
                <th className="py-4 px-4">Stage Status</th>
                <th className="py-4 px-4">Applied Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center">
                    <div className="w-6 h-6 border-2 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mx-auto" />
                  </td>
                </tr>
              ) : applications.length > 0 ? (
                applications.map((app, i) => (
                  <tr key={app.APPLICATION_ID || i} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">{app.JOB_TITLE}</div>
                      <div className="text-xs text-purple-600 font-mono mt-0.5">{app.USER_EMAIL || app.USER_NAME}</div>
                      <div className="text-[11px] text-slate-500 flex items-center space-x-2 mt-0.5">
                        <span>{app.COMPANY_NAME}</span>
                        <span>•</span>
                        <span>{app.LOCATION}</span>
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <span className="px-2.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-xs font-mono text-sky-700">
                        {app.SOURCE}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <ScoreBadge score={app.MATCH_SCORE} />
                    </td>

                    <td className="py-4 px-4">
                      <StatusBadge status={app.STATUS} />
                    </td>

                    <td className="py-4 px-4 text-xs text-slate-500">
                      {new Date(app.APPLIED_DATE).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-sm">
                    No global application records found.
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
