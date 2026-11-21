import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Building,
  MapPin,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { applicationsApi } from '../api/applicationsApi';
import type { ApplicationResponse } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

export const ActionRequiredPage: React.FC = () => {
  const [actionApps, setActionApps] = useState<ApplicationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActionQueue = async () => {
    try {
      setLoading(true);
      setError(null);
      // Status 12 is ActionRequired in DomainEnums (status 7 is also checked defensively by backend)
      let res = await applicationsApi.search({ STATUS: 12, PAGE_SIZE: 50 });
      if (!res.data || res.data.length === 0) {
        // Fallback check for status 7
        res = await applicationsApi.search({ STATUS: 7, PAGE_SIZE: 50 });
      }
      setActionApps(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch Action Required queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActionQueue();
  }, []);

  const handleResolveAction = async (appId: string, resolvedStatus: number) => {
    try {
      const noteText = resolvedStatus === 3 ? 'Action completed manually by candidate.' : 'Application skipped by candidate.';
      await applicationsApi.updateStatus({
        APPLICATION_ID: appId,
        STATUS: resolvedStatus,
        NOTES: noteText,
        REMARKS: noteText
      });
      setActionApps(prev => prev.filter(app => app.APPLICATION_ID !== appId));
      // Notify sidebar to refresh badge count
      window.dispatchEvent(new CustomEvent('actionRequiredUpdated'));
    } catch (err: any) {
      alert('Failed to update status: ' + (err?.message || 'Unknown error'));
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-amber-200 shadow-xs">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-amber-600 mb-1">
            <ShieldAlert className="w-4 h-4" />
            <span>Security Action Queue</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Action Required Applications
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Applications blocked by CAPTCHA, OTP, or security verifications that require candidate review.
          </p>
        </div>

        <button
          onClick={fetchActionQueue}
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

      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="w-8 h-8 border-4 border-amber-500/20 border-t-amber-500 rounded-full animate-spin" />
        </div>
      ) : actionApps.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {actionApps.map((app) => (
            <div
              key={app.APPLICATION_ID}
              className="bg-white border border-amber-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-xs font-mono text-amber-700">
                    Security Verification Needed
                  </span>
                  <StatusBadge status={app.STATUS} />
                </div>

                <h3 className="text-lg font-bold text-slate-900 mt-3">{app.JOB_TITLE}</h3>
                <div className="flex items-center space-x-3 text-xs text-slate-500 mt-1">
                  <span className="flex items-center"><Building className="w-3.5 h-3.5 mr-1" />{app.COMPANY_NAME}</span>
                  <span className="flex items-center"><MapPin className="w-3.5 h-3.5 mr-1" />{app.LOCATION}</span>
                </div>

                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 mt-4 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-amber-800">Reason:</div>
                  <p>{app.NOTES || 'CAPTCHA / Cloudflare bot protection detected during submission.'}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <Link
                  to={`/applications/${app.APPLICATION_ID}`}
                  className="text-xs text-slate-500 hover:text-slate-900 flex items-center space-x-1"
                >
                  <span>Inspect Details</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>

                <div className="flex items-center space-x-2 self-end sm:self-auto">
                  <button
                    onClick={() => handleResolveAction(app.APPLICATION_ID, 9)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium flex items-center space-x-1 border border-slate-200 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5 text-slate-400" />
                    <span>Skip</span>
                  </button>

                  <button
                    onClick={() => handleResolveAction(app.APPLICATION_ID, 3)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center space-x-1 shadow-xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Submitted</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 space-y-3 shadow-xs">
          <div className="inline-flex p-3 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900">No Action Required</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            All automated submissions are running smoothly without security blocks.
          </p>
        </div>
      )}
    </div>
  );
};
