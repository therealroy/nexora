import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileSpreadsheet,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  TrendingUp,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import { reportsApi } from '../api/reportsApi';
import type { DailyReportResponse } from '../types';

export const ReportsPage: React.FC = () => {
  const [reports, setReports] = useState<DailyReportResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await reportsApi.getDailyReports();
      setReports(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch daily reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-brand-600 mb-1">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Daily Telemetry Audits</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Daily Execution Reports
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Audit historic daily run totals, success conversion rates, and breakdown metrics.
          </p>
        </div>

        <button
          onClick={fetchReports}
          className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-sm font-medium">
          {error}
        </div>
      )}

      {/* Submission Chart */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-lg font-semibold text-slate-900">Daily Submission Volumes</h3>
        <div className="h-64 w-full">
          {reports.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports}>
                <XAxis
                  dataKey="REPORT_DATE"
                  stroke="#64748b"
                  fontSize={12}
                  tickFormatter={(val) => new Date(val).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                />
                <YAxis stroke="#64748b" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '12px', color: '#0f172a', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                />
                <Bar dataKey="SUBMITTED_COUNT" fill="#10b981" radius={[4, 4, 0, 0]} name="Submitted" />
                <Bar dataKey="MATCHED_COUNT" fill="#0284c7" radius={[4, 4, 0, 0]} name="Matched" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400 text-sm font-medium">
              No historic report data available.
            </div>
          )}
        </div>
      </div>

      {/* Daily Reports Cards / Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">Daily Audit History</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3 px-3">Date</th>
                <th className="pb-3 px-3">Discovered</th>
                <th className="pb-3 px-3">Matched</th>
                <th className="pb-3 px-3">Submitted</th>
                <th className="pb-3 px-3">Action Required</th>
                <th className="pb-3 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">Loading reports...</td>
                </tr>
              ) : reports.length > 0 ? (
                reports.map((rep) => (
                  <tr key={rep.REPORT_ID} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-3 font-semibold text-slate-900 flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-brand-600" />
                      <span>{new Date(rep.REPORT_DATE).toLocaleDateString()}</span>
                    </td>
                    <td className="py-4 px-3 text-slate-600 font-medium">{rep.DISCOVERED_COUNT}</td>
                    <td className="py-4 px-3 text-brand-600 font-semibold">{rep.MATCHED_COUNT}</td>
                    <td className="py-4 px-3 text-emerald-600 font-bold">{rep.SUBMITTED_COUNT}</td>
                    <td className="py-4 px-3 text-amber-600 font-semibold">{rep.ACTION_REQUIRED_COUNT}</td>
                    <td className="py-4 px-3 text-right">
                      <Link
                        to={`/reports/${rep.REPORT_ID}`}
                        className="inline-flex items-center p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-sm">
                    No daily reports generated yet.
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
