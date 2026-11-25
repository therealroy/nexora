import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, CheckCircle2, KeyRound, ShieldCheck, Lock } from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { AdminSystemSettingDto } from '../types';
import { ChangePasswordModal } from '../components/admin/ChangePasswordModal';

export const AdminSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AdminSystemSettingDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [successKey, setSuccessKey] = useState<string | null>(null);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminApi.getSystemSettings();
      setSettings(res.data || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to fetch admin system settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdate = async (key: string, val: string) => {
    try {
      setSavingKey(key);
      await adminApi.updateSystemSetting(key, val);
      setSuccessKey(key);
      setTimeout(() => setSuccessKey(null), 3000);
    } catch (err: any) {
      alert('Failed to update setting: ' + (err?.message || 'Unknown error'));
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
          <Settings className="w-7 h-7 text-purple-600" />
          <span>System Configuration Parameters</span>
        </h1>

        <button
          onClick={fetchSettings}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:bg-slate-100 text-slate-700 font-semibold text-sm transition-all shadow-2xs cursor-pointer self-start sm:self-auto"
          title="Refresh parameters"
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

      {/* Admin Security & Password Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600 shrink-0">
            <KeyRound className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Admin Account Password</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Secure your administrative access credentials. You will need your current password to set a new one.
            </p>
            <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                <ShieldCheck className="w-3.5 h-3.5" />
                Identity 2FA / Hash Secured
              </span>
              <span>•</span>
              <span>Minimum 6 characters</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => setIsPasswordModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-purple-500/20 transition cursor-pointer shrink-0"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Change Password</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        {loading ? (
          <div className="py-8 text-center text-slate-500">Loading system settings...</div>
        ) : settings.length > 0 ? (
          settings.map((s) => (
            <div key={s.SETTING_KEY} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-purple-700">{s.SETTING_KEY}</span>
                {successKey === s.SETTING_KEY && (
                  <span className="text-xs text-emerald-600 flex items-center space-x-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Saved</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">{s.DESCRIPTION || 'System setting parameter'}</p>

              <div className="flex gap-3 pt-1">
                <input
                  type="text"
                  defaultValue={s.SETTING_VALUE}
                  id={`input-${s.SETTING_KEY}`}
                  className="flex-1 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-purple-500 shadow-sm"
                />
                <button
                  onClick={() => {
                    const el = document.getElementById(`input-${s.SETTING_KEY}`) as HTMLInputElement;
                    if (el) handleUpdate(s.SETTING_KEY, el.value);
                  }}
                  disabled={savingKey === s.SETTING_KEY}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 font-semibold text-white text-xs flex items-center space-x-1.5 transition-colors disabled:opacity-50 shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Update</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-slate-500 text-sm">
            No system config keys found in database.
          </div>
        )}
      </div>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
};
