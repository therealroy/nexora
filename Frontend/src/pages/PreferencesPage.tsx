import React, { useState, useEffect } from 'react';
import { Sliders, Save, CheckCircle2, AlertCircle, Sparkles, MapPin, Code } from 'lucide-react';
import { profileApi } from '../api/profileApi';
import type { JobPreferenceResponse } from '../types';

export const PreferencesPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Form state
  const [minMatchScore, setMinMatchScore] = useState(75);
  const [minExperience, setMinExperience] = useState(0);
  const [maxExperience, setMaxExperience] = useState(10);
  const [targetLocations, setTargetLocations] = useState('Bangalore, Hyderabad, Pune, Mumbai, Delhi-NCR, Kolkata, Chennai, Remote (India)');
  const [targetSkills, setTargetSkills] = useState('C#, .NET, React, TypeScript, SQL');

  useEffect(() => {
    const fetchPreferences = async () => {
      try {
        setLoading(true);
        const res = await profileApi.getPreferences();
        if (res.data) {
          setMinMatchScore(res.data.MINIMUM_MATCH_SCORE_PERCENT || 75);
          setMinExperience(res.data.MINIMUM_EXPERIENCE || 0);
          setMaxExperience(res.data.MAXIMUM_EXPERIENCE || 10);
          setTargetLocations(res.data.TARGET_LOCATIONS || '');
          setTargetSkills(res.data.TARGET_SKILLS || '');
        }
      } catch (err: any) {
        console.error('Failed to load job preferences', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPreferences();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage(null);
      await profileApi.updatePreferences({
        MINIMUM_MATCH_SCORE_PERCENT: minMatchScore,
        MINIMUM_EXPERIENCE: minExperience,
        MAXIMUM_EXPERIENCE: maxExperience,
        PREFERRED_JOB_TYPES: 0,
        PREFERRED_WORK_MODES: 2, // Remote
        TARGET_LOCATIONS: targetLocations,
        TARGET_SKILLS: targetSkills
      });
      setMessage({ text: 'Job search preferences saved!', type: 'success' });
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to save preferences.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <div className="w-8 h-8 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-500 via-blue-600 to-cyan-600 p-6 rounded-2xl text-white shadow-md">
        <div className="flex items-center space-x-2 text-xs font-semibold uppercase tracking-wider text-sky-100 mb-1">
          <Sliders className="w-4 h-4" />
          <span>AI Matching Criteria</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Automation Search Preferences
        </h1>
        <p className="text-sm text-sky-100 mt-1">
          Configure AI match scoring thresholds, experience constraints, and preferred job locations.
        </p>
      </div>

      {message && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center space-x-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <form onSubmit={handleSave} className="space-y-6">
          {/* Match Score Threshold */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Minimum AI Match Score Threshold
              </label>
              <span className="text-sm font-bold text-sky-600 font-mono">{minMatchScore}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={95}
              step={5}
              value={minMatchScore}
              onChange={(e) => setMinMatchScore(Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
            />
            <p className="text-xs text-slate-500 mt-1.5">
              The AI agent will automatically skip any job opportunity scoring below {minMatchScore}%.
            </p>
          </div>

          {/* Experience Constraints */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Minimum Experience Required (Years)
              </label>
              <input
                type="number"
                value={minExperience}
                onChange={(e) => setMinExperience(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Maximum Experience Required (Years)
              </label>
              <input
                type="number"
                value={maxExperience}
                onChange={(e) => setMaxExperience(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
              />
            </div>
          </div>

          {/* Target Locations */}
          <div className="pt-4 border-t border-slate-100">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Target Locations (Comma-separated)
            </label>
            <input
              type="text"
              value={targetLocations}
              onChange={(e) => setTargetLocations(e.target.value)}
              placeholder="e.g. Bangalore, Hyderabad, Pune, Mumbai, Kolkata, Remote (India)"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          {/* Target Skills */}
          <div className="pt-4 border-t border-slate-100">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
              Target Technical Skills (Comma-separated)
            </label>
            <input
              type="text"
              value={targetSkills}
              onChange={(e) => setTargetSkills(e.target.value)}
              placeholder="e.g. C#, .NET Core, React, SQL Server, Python"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/50"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 font-semibold text-white text-sm transition-colors flex items-center space-x-2 disabled:opacity-50 shadow-sm"
            >
              {saving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Search Preferences</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
