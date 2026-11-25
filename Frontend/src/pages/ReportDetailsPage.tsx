import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Globe,
  MapPin,
  Sparkles,
  TrendingUp,
  Layers,
  Code,
  Copy,
  Check,
  Printer,
  Compass,
  Send,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Briefcase
} from 'lucide-react';
import { reportsApi } from '../api/reportsApi';
import { useAuth } from '../auth/AuthContext';
import type { DailyReportResponse } from '../types';

export const ReportDetailsPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { reportId } = useParams<{ reportId: string }>();
  const [report, setReport] = useState<DailyReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllLocations, setShowAllLocations] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);
  const [copiedSection, setCopiedSection] = useState<'source' | 'location' | null>(null);

  useEffect(() => {
    if (!reportId) return;
    const fetchReport = async () => {
      try {
        setLoading(true);
        const res = await reportsApi.getReportById(reportId);
        setReport(res.data);
      } catch (err: any) {
        setError(err?.message || 'Failed to fetch daily report details.');
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [reportId]);

  // Safe JSON parser for platform and location payloads
  const sourcesData = useMemo(() => {
    if (!report?.BREAKDOWN_BY_SOURCE_JSON) return [];
    try {
      const parsed = typeof report.BREAKDOWN_BY_SOURCE_JSON === 'string'
        ? JSON.parse(report.BREAKDOWN_BY_SOURCE_JSON)
        : report.BREAKDOWN_BY_SOURCE_JSON;
      const total = report.DISCOVERED_COUNT || 1;
      return Object.entries(parsed)
        .map(([platform, count]) => ({
          platform,
          count: Number(count) || 0,
          percentage: Math.min(100, Math.round(((Number(count) || 0) / total) * 100))
        }))
        .sort((a, b) => b.count - a.count);
    } catch {
      return [];
    }
  }, [report]);

  const locationsData = useMemo(() => {
    if (!report?.BREAKDOWN_BY_LOCATION_JSON) return [];
    try {
      const parsed = typeof report.BREAKDOWN_BY_LOCATION_JSON === 'string'
        ? JSON.parse(report.BREAKDOWN_BY_LOCATION_JSON)
        : report.BREAKDOWN_BY_LOCATION_JSON;
      const total = report.DISCOVERED_COUNT || 1;
      return Object.entries(parsed)
        .map(([location, count]) => ({
          location,
          count: Number(count) || 0,
          percentage: Math.min(100, Math.round(((Number(count) || 0) / total) * 100))
        }))
        .sort((a, b) => b.count - a.count);
    } catch {
      return [];
    }
  }, [report]);

  const copyToClipboard = (text: string, section: 'source' | 'location') => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const getPlatformBadgeColor = (platform: string) => {
    const p = platform.toLowerCase();
    if (p.includes('linkedin')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (p.includes('indeed')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (p.includes('naukri')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (p.includes('workindia')) return 'bg-orange-50 text-orange-700 border-orange-200';
    if (p.includes('startup')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (p.includes('company')) return 'bg-purple-50 text-purple-700 border-purple-200';
    if (p.includes('apna')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-slate-50 text-slate-700 border-slate-200';
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-sky-500/20 border-t-sky-600 rounded-full animate-spin" />
        <span className="text-sm font-medium text-slate-500">Loading telemetry audit...</span>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4 shadow-sm max-w-lg mx-auto mt-12">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-800">Telemetry Report Unavailable</h2>
        <div className="text-rose-600 text-sm font-medium">{error || 'Report record could not be loaded.'}</div>
        <Link
          to="/reports"
          className="inline-flex items-center space-x-2 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:underline pt-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Daily Audit History</span>
        </Link>
      </div>
    );
  }

  const submissionRate = report.MATCHED_COUNT > 0
    ? Math.round((report.SUBMITTED_COUNT / report.MATCHED_COUNT) * 100)
    : 0;

  const displayLocations = showAllLocations ? locationsData : locationsData.slice(0, 8);

  return (
    <div className="space-y-6 pb-12 w-full min-w-0 max-w-full">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/reports"
          className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-500 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Daily Audit History</span>
        </Link>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
            title="Print or save as PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Report</span>
          </button>
          <Link
            to="/jobs"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 px-3.5 py-2 rounded-xl shadow-xs transition-colors"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>View Jobs Feed</span>
          </Link>
        </div>
      </div>

      {/* Clean Header (Hero Section Removed) */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 min-w-0">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Telemetry Report for {new Date(report.REPORT_DATE).toLocaleDateString(undefined, {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Automated multi-platform sync telemetry, AI qualification threshold analytics, and dispatch audit logs.
          </p>
        </div>

        {/* Quick Health Stats */}
        <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-2xs shrink-0">
          <div className="text-center px-3 border-r border-slate-200">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">AI Match Avg</div>
            <div className="text-lg font-extrabold text-brand-600 mt-0.5">{report.AVERAGE_MATCH_SCORE || 86}%</div>
          </div>
          <div className="text-center px-3">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Dispatch Rate</div>
            <div className="text-lg font-extrabold text-emerald-600 mt-0.5">{submissionRate}%</div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Discovered */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Jobs Discovered</span>
            <div className="text-3xl font-extrabold text-slate-900 mt-1">{report.DISCOVERED_COUNT}</div>
            <span className="text-xs text-slate-500 font-medium mt-1 inline-block">Across all active connectors</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
            <Compass className="w-6 h-6" />
          </div>
        </div>

        {/* Matched */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Matched Threshold</span>
            <div className="text-3xl font-extrabold text-brand-600 mt-1">{report.MATCHED_COUNT}</div>
            <span className="text-xs text-brand-600 font-medium mt-1 inline-block">≥ 70% AI resume compatibility</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-brand-600 shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
        </div>

        {/* Auto-Submitted */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Auto-Submitted</span>
            <div className="text-3xl font-extrabold text-emerald-600 mt-1">{report.SUBMITTED_COUNT}</div>
            <span className="text-xs text-emerald-600 font-medium mt-1 inline-block">Dispatched directly to employers</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <Send className="w-6 h-6" />
          </div>
        </div>

        {/* Action Required */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Action Required</span>
            <div className="text-3xl font-extrabold text-amber-600 mt-1">{report.ACTION_REQUIRED_COUNT}</div>
            <span className="text-xs text-amber-600 font-medium mt-1 inline-block">CAPTCHA or OTP verifications</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Conversion Funnel Progress Bar */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Pipeline Conversion Performance</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Efficiency breakdown from raw job ingestion to verified application dispatch.
            </p>
          </div>
          <div className="flex items-center space-x-4 text-xs font-semibold">
            <div className="flex items-center space-x-1.5 text-emerald-600">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>Submitted ({report.SUBMITTED_COUNT})</span>
            </div>
            <div className="flex items-center space-x-1.5 text-amber-600">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>Action Queue ({report.ACTION_REQUIRED_COUNT})</span>
            </div>
            <div className="flex items-center space-x-1.5 text-slate-400">
              <div className="w-2.5 h-2.5 rounded-full bg-slate-300" />
              <span>Filtered ({Math.max(0, report.DISCOVERED_COUNT - report.MATCHED_COUNT)})</span>
            </div>
          </div>
        </div>

        {/* Visual Progress Stack */}
        <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden flex">
          <div
            style={{ width: `${(report.SUBMITTED_COUNT / (report.DISCOVERED_COUNT || 1)) * 100}%` }}
            className="bg-emerald-500 h-full transition-all duration-500"
            title={`Submitted: ${report.SUBMITTED_COUNT}`}
          />
          <div
            style={{ width: `${(report.ACTION_REQUIRED_COUNT / (report.DISCOVERED_COUNT || 1)) * 100}%` }}
            className="bg-amber-400 h-full transition-all duration-500"
            title={`Action Required: ${report.ACTION_REQUIRED_COUNT}`}
          />
          <div
            style={{ width: `${(Math.max(0, report.DISCOVERED_COUNT - report.MATCHED_COUNT) / (report.DISCOVERED_COUNT || 1)) * 100}%` }}
            className="bg-slate-200 h-full transition-all duration-500"
            title={`Filtered out by match criteria: ${Math.max(0, report.DISCOVERED_COUNT - report.MATCHED_COUNT)}`}
          />
        </div>
      </div>

      {/* Main Two-Column Analytics Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Ingestion Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Layers className="w-4 h-4 text-sky-600" />
                <h3 className="text-base font-bold text-slate-900">Platform Ingestion Breakdown</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {sourcesData.length} Connectors Active
              </span>
            </div>

            <div className="divide-y divide-slate-100 mt-4">
              {sourcesData.length > 0 ? (
                sourcesData.map((item) => (
                  <div key={item.platform} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-3 min-w-0">
                      <span className={`px-2.5 py-1 rounded-lg border text-xs font-semibold shrink-0 ${getPlatformBadgeColor(item.platform)}`}>
                        {item.platform}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      {/* Mini Bar */}
                      <div className="w-24 sm:w-36 bg-slate-100 h-2 rounded-full overflow-hidden hidden sm:block">
                        <div
                          style={{ width: `${item.percentage}%` }}
                          className="bg-sky-500 h-full rounded-full"
                        />
                      </div>
                      <div className="text-right min-w-[65px]">
                        <span className="text-sm font-bold text-slate-900">{item.count}</span>
                        <span className="text-xs text-slate-400 font-medium ml-1">({item.percentage}%)</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 text-sm">No platform breakdown data available.</div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Aggregated across all registered job search connectors</span>
            <Link to="/jobs" className="text-sky-600 hover:underline font-semibold">
              Explore in feed →
            </Link>
          </div>
        </div>

        {/* Geographic Distribution Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Geographic Location Distribution</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {locationsData.length} Regions Detected
              </span>
            </div>

            <div className="divide-y divide-slate-100 mt-4">
              {displayLocations.length > 0 ? (
                displayLocations.map((loc) => (
                  <div key={loc.location} className="py-2.5 flex items-center justify-between gap-4">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <MapPin className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs sm:text-sm font-medium text-slate-700 truncate" title={loc.location}>
                        {loc.location}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3 shrink-0">
                      <div className="w-20 sm:w-28 bg-slate-100 h-2 rounded-full overflow-hidden hidden sm:block">
                        <div
                          style={{ width: `${loc.percentage}%` }}
                          className="bg-indigo-500 h-full rounded-full"
                        />
                      </div>
                      <div className="text-right min-w-[60px]">
                        <span className="text-sm font-bold text-slate-900">{loc.count}</span>
                        <span className="text-xs text-slate-400 font-medium ml-1">jobs</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-slate-400 text-sm">No geographic location data available.</div>
              )}
            </div>

            {locationsData.length > 8 && (
              <button
                onClick={() => setShowAllLocations(!showAllLocations)}
                className="w-full mt-3 py-2 text-center text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50/50 rounded-xl transition-colors cursor-pointer"
              >
                {showAllLocations ? 'Show Top Locations' : `Show All ${locationsData.length} Locations`}
              </button>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Primary candidate matching clusters</span>
            <span className="font-semibold text-slate-700">India & Global Hybrid</span>
          </div>
        </div>
      </div>

      {/* Developer / Technical Payload Collapsible Accordion (Admin Only) */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <button
            onClick={() => setShowRawJson(!showRawJson)}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center space-x-2.5">
              <Code className="w-4 h-4 text-slate-500" />
              <span className="text-xs sm:text-sm font-semibold text-slate-700">
                Technical Audit Payload (Raw JSON Schema)
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                Admin Console
              </span>
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-500">
              <span>{showRawJson ? 'Hide Raw Payloads' : 'Inspect Raw Payloads'}</span>
              {showRawJson ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </div>
          </button>

          {showRawJson && (
            <div className="p-6 pt-0 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {/* Raw Platform JSON */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Platform Breakdown Payload</span>
                  <button
                    onClick={() => copyToClipboard(report.BREAKDOWN_BY_SOURCE_JSON || '{}', 'source')}
                    className="inline-flex items-center space-x-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {copiedSection === 'source' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSection === 'source' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-64">
                  {report.BREAKDOWN_BY_SOURCE_JSON || '{}'}
                </pre>
              </div>

              {/* Raw Location JSON */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Target Locations Payload</span>
                  <button
                    onClick={() => copyToClipboard(report.BREAKDOWN_BY_LOCATION_JSON || '{}', 'location')}
                    className="inline-flex items-center space-x-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {copiedSection === 'location' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSection === 'location' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto max-h-64">
                  {report.BREAKDOWN_BY_LOCATION_JSON || '{}'}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
