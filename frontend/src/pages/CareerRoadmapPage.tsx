import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Sparkles,
  CheckCircle2,
  Circle,
  Clock,
  Briefcase,
  GraduationCap,
  Award,
  BookOpen,
  Code2,
  TrendingUp,
  Target,
  ArrowRight,
  Layers,
  ChevronRight,
  Plus,
  Trash2,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
  BarChart2,
  FileCheck,
  AlertCircle,
  HelpCircle,
  Play
} from 'lucide-react';
import {
  careerRoadmapApi,
  type CareerRoadmap,
  type CareerRoadmapSummary,
  type CareerAssessmentRequest,
  type CareerRoadmapPhase
} from '../api/careerRoadmapApi';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { showSuccessAlert, showErrorAlert, showDeleteConfirm, showToast } from '../utils/sweetAlert';

export const CareerRoadmapPage: React.FC = () => {
  const { user } = useAuth();
  const { branding } = useBranding();

  type TabType = 'overview' | 'timeline' | 'assessment' | 'skills-projects' | 'jobs' | 'saved';
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const [loading, setLoading] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [summary, setSummary] = useState<CareerRoadmapSummary | null>(null);
  const [activeRoadmap, setActiveRoadmap] = useState<CareerRoadmap | null>(null);
  const [allRoadmaps, setAllRoadmaps] = useState<CareerRoadmap[]>([]);
  const [suggestedRoles, setSuggestedRoles] = useState<string[]>([]);

  // Assessment Form State
  const [form, setForm] = useState<CareerAssessmentRequest>({
    currentRole: 'Software Engineer',
    targetRole: 'Full Stack .NET Developer',
    careerStatus: 'Experienced',
    experienceYears: 2,
    educationLevel: "Bachelor's in Computer Science",
    preferredIndustry: 'Enterprise SaaS & Cloud',
    currentSkills: ['C#', 'SQL Server', 'JavaScript', 'Git'],
    currentSalaryInr: 800000,
    expectedSalaryInr: 1600000,
    dailyHoursAvailable: 2
  });

  const [skillInput, setSkillInput] = useState<string>('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [sumRes, allRes, rolesRes] = await Promise.all([
        careerRoadmapApi.getSummary().catch(() => null),
        careerRoadmapApi.getAllRoadmaps().catch(() => []),
        careerRoadmapApi.getSuggestedTargetRoles().catch(() => [])
      ]);

      if (sumRes) {
        setSummary(sumRes);
        if (sumRes.activeRoadmap) {
          setActiveRoadmap(sumRes.activeRoadmap);
        }
      }
      setAllRoadmaps(allRes || []);
      setSuggestedRoles(rolesRes || []);
    } catch (err: any) {
      console.error('Error loading roadmap data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddSkill = () => {
    if (skillInput.trim() && !form.currentSkills.includes(skillInput.trim())) {
      setForm(prev => ({
        ...prev,
        currentSkills: [...prev.currentSkills, skillInput.trim()]
      }));
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setForm(prev => ({
      ...prev,
      currentSkills: prev.currentSkills.filter(s => s !== skillToRemove)
    }));
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.targetRole.trim()) {
      showErrorAlert('Missing Target Role', 'Please specify or select a target job role.');
      return;
    }

    try {
      setGenerating(true);
      const created = await careerRoadmapApi.generateRoadmap(form);
      setActiveRoadmap(created);
      await loadData();
      setActiveTab('timeline');
      showSuccessAlert(
        'Career Roadmap Generated!',
        `Your personalized roadmap for <strong>${created.targetRole}</strong> has been created with ${created.phases.length} dynamic phases.`
      );
    } catch (err: any) {
      showErrorAlert('Generation Failed', err.message || 'Failed to generate career roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (phaseId: string, taskId: string, currentStatus: boolean) => {
    if (!activeRoadmap) return;
    const newStatus = !currentStatus;

    // Optimistic UI update
    const updatedPhases = activeRoadmap.phases.map(p => {
      if (p.id === phaseId) {
        const updatedTasks = p.tasks.map(t => t.id === taskId ? { ...t, isCompleted: newStatus } : t);
        const completedCount = updatedTasks.filter(t => t.isCompleted).length;
        const progress = Math.round((completedCount / updatedTasks.length) * 100);
        return {
          ...p,
          tasks: updatedTasks,
          progressPercent: progress,
          isCompleted: progress >= 100
        };
      }
      return p;
    });

    const totalTasks = updatedPhases.reduce((acc, p) => acc + p.tasks.length, 0);
    const completedTasks = updatedPhases.reduce((acc, p) => acc + p.tasks.filter(t => t.isCompleted).length, 0);
    const overallProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    setActiveRoadmap({
      ...activeRoadmap,
      phases: updatedPhases,
      overallProgressPercent: overallProgress,
      jobReadinessScore: Math.min(98, 35 + Math.round(overallProgress * 0.6))
    });

    try {
      const serverUpdated = await careerRoadmapApi.toggleTask(activeRoadmap.id, taskId, newStatus);
      setActiveRoadmap(serverUpdated);
      showToast(newStatus ? 'Milestone task completed! 🎉' : 'Task marked pending.');
    } catch (err: any) {
      showErrorAlert('Update Failed', err.message || 'Could not update task status.');
      await loadData();
    }
  };

  const handleSetActive = async (id: string) => {
    try {
      await careerRoadmapApi.setActiveRoadmap(id);
      await loadData();
      setActiveTab('timeline');
      showToast('Active roadmap updated.');
    } catch (err: any) {
      showErrorAlert('Error', err.message || 'Could not activate roadmap.');
    }
  };

  const handleDelete = async (id: string, title: string) => {
    const confirmed = await showDeleteConfirm(`roadmap "${title}"`);
    if (!confirmed) return;

    try {
      await careerRoadmapApi.deleteRoadmap(id);
      await loadData();
      showToast('Roadmap deleted successfully.');
    } catch (err: any) {
      showErrorAlert('Delete Error', err.message || 'Failed to delete roadmap.');
    }
  };

  if (loading && !summary && !activeRoadmap) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center space-y-3 text-slate-400">
          <div className="w-9 h-9 border-3 border-indigo-500/20 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Synthesizing personalized career pathways...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 space-y-6">
      {/* 1. COMPACT OPTIONS NAVIGATION BAR (No Hero Banner) */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            Dashboard Overview
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'timeline'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Active Timeline
            {activeRoadmap && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white">
                {activeRoadmap.overallProgressPercent}%
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('assessment')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'assessment'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Career Assessment
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('skills-projects')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'skills-projects'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            Skills & Capstones
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jobs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'jobs'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            Matched Jobs
            {activeRoadmap?.recommendedJobs && activeRoadmap.recommendedJobs.length > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-800">
                {activeRoadmap.recommendedJobs.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
              activeTab === 'saved'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Saved ({allRoadmaps.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('assessment');
            }}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Roadmap
          </button>

          <button
            type="button"
            onClick={loadData}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
            title="Refresh Roadmap Telemetry"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* TAB 1: OVERVIEW & DASHBOARD */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Statistics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Roadmap Progress</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">
                {activeRoadmap?.overallProgressPercent ?? 0}%
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold mt-0.5 block">
                Phase {activeRoadmap?.currentPhaseNumber ?? 1} of {activeRoadmap?.phases.length ?? 4}
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Job Readiness</span>
              <span className="text-2xl font-black text-emerald-600 mt-1 block">
                {activeRoadmap?.jobReadinessScore ?? 35}%
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">Tier-1 Market Score</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Skills Acquired</span>
              <span className="text-2xl font-black text-blue-600 mt-1 block">
                {activeRoadmap?.currentSkills.length ?? 0}
              </span>
              <span className="text-[10px] text-slate-500 font-semibold mt-0.5 block">Verified Profile Skills</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Skills Gap</span>
              <span className="text-2xl font-black text-amber-600 mt-1 block">
                {activeRoadmap?.missingSkills.length ?? 0}
              </span>
              <span className="text-[10px] text-amber-600 font-semibold mt-0.5 block">To Learn for Role</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Milestones Done</span>
              <span className="text-2xl font-black text-purple-600 mt-1 block">
                {activeRoadmap?.phases.filter(p => p.isCompleted).length ?? 0} / {activeRoadmap?.phases.length ?? 4}
              </span>
              <span className="text-[10px] text-purple-600 font-semibold mt-0.5 block">Phases Completed</span>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Est. Duration</span>
              <span className="text-2xl font-black text-cyan-600 mt-1 block">
                {activeRoadmap?.totalDurationMonths ?? 6} Mo
              </span>
              <span className="text-[10px] text-cyan-600 font-semibold mt-0.5 block">
                @{activeRoadmap?.dailyHoursAvailable ?? 2}h / day
              </span>
            </div>
          </div>

          {/* AI Priority Action & Active Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Active Roadmap Quick Access */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 uppercase tracking-wider">
                    Current Active Goal
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    {activeRoadmap?.targetRole || 'Full Stack .NET Developer'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    From {activeRoadmap?.currentRole || 'Software Engineer'} • {activeRoadmap?.totalDurationMonths || 6} Months Dynamic Curriculum
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('timeline')}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    Open Timeline <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-700">Roadmap Milestone Completion</span>
                  <span className="text-indigo-600">{activeRoadmap?.overallProgressPercent || 0}%</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2.5 rounded-full transition-all duration-500"
                    style={{ width: `${activeRoadmap?.overallProgressPercent || 0}%` }}
                  />
                </div>
              </div>

              {/* Phases preview chips */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2">
                {(activeRoadmap?.phases || []).map(phase => (
                  <div
                    key={phase.id}
                    className={`p-3 rounded-xl border transition ${
                      phase.isCompleted
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : phase.phaseNumber === activeRoadmap?.currentPhaseNumber
                        ? 'bg-indigo-50/60 border-indigo-200 ring-1 ring-indigo-400'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Phase {phase.phaseNumber}</span>
                      {phase.isCompleted ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <span className="text-[10px] font-bold text-indigo-600">{phase.progressPercent}%</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-800 truncate mt-1">{phase.title.split('–')[1] || phase.title}</div>
                    <div className="text-[10px] text-slate-500 truncate mt-0.5">{phase.duration}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 1 Col: AI Guidance & Recommendations */}
            <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-purple-950 text-white rounded-2xl p-5 sm:p-6 shadow-md flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Zap className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300">AI Priority Directive</h4>
                    <div className="text-sm font-bold text-white">What to Learn Next</div>
                  </div>
                </div>

                <div className="bg-white/10 rounded-xl p-3 border border-white/10 text-xs text-indigo-100 leading-relaxed font-medium">
                  {activeRoadmap?.nextPriorityAction || 'Master clean architecture and containerization benchmarks to advance your phase.'}
                </div>

                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Strategic Recommendation</span>
                  <p className="text-xs text-slate-200 line-clamp-3 leading-normal">
                    {activeRoadmap?.jobStrategy || 'Build 2 verifiable enterprise capstones with live URLs and automated CI/CD pipelines.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('assessment')}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950 text-xs font-black transition cursor-pointer text-center shadow-xs"
              >
                Refine Career Assessment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACTIVE TIMELINE & INTERACTIVE CHECKLISTS */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          {!activeRoadmap ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <Compass className="w-10 h-10 text-indigo-500 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">No Active Career Roadmap Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Generate your personalized career trajectory based on your actual verified skills and target ambitions.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('assessment')}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Start Assessment
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header Info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-slate-900 tracking-tight">
                      {activeRoadmap.targetRole}
                    </h2>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {activeRoadmap.totalDurationMonths} Months Plan
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Targeting {activeRoadmap.preferredIndustry} • Study rhythm: {activeRoadmap.dailyHoursAvailable} hrs/day
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Overall Completion</span>
                    <span className="text-base font-black text-indigo-600 block">{activeRoadmap.overallProgressPercent}%</span>
                  </div>
                  <div className="w-24 bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-2 rounded-full transition-all"
                      style={{ width: `${activeRoadmap.overallProgressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Step-by-Step Interactive Phases */}
              <div className="space-y-4">
                {activeRoadmap.phases.map((phase, idx) => {
                  const isCurrent = phase.phaseNumber === activeRoadmap.currentPhaseNumber;
                  return (
                    <div
                      key={phase.id}
                      className={`rounded-2xl border transition-all p-5 sm:p-6 shadow-xs ${
                        phase.isCompleted
                          ? 'bg-white border-emerald-200 ring-1 ring-emerald-400/30'
                          : isCurrent
                          ? 'bg-white border-indigo-300 ring-2 ring-indigo-500/20 shadow-md'
                          : 'bg-white border-slate-200 opacity-95'
                      }`}
                    >
                      {/* Phase Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div className="flex items-start sm:items-center gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                              phase.isCompleted
                                ? 'bg-emerald-500 text-white'
                                : isCurrent
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {phase.isCompleted ? <CheckCircle2 className="w-4 h-4" /> : phase.phaseNumber}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                {phase.title}
                              </h3>
                              <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                {phase.duration}
                              </span>
                              {isCurrent && (
                                <span className="text-[9px] font-extrabold px-1.5 py-0.2 rounded-full bg-indigo-100 text-indigo-700 animate-pulse">
                                  Current Focus
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {phase.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                          <span className="text-xs font-bold text-slate-700">{phase.progressPercent}%</span>
                          <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full ${phase.isCompleted ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                              style={{ width: `${phase.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Milestone Goal Statement */}
                      {phase.milestoneGoal && (
                        <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 flex items-center gap-2">
                          <Target className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span><strong>Milestone Goal:</strong> {phase.milestoneGoal}</span>
                        </div>
                      )}

                      {/* Tasks Checklist Grid */}
                      <div className="mt-4 space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                          Actionable Checklist ({phase.tasks.filter(t => t.isCompleted).length}/{phase.tasks.length} Completed)
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {phase.tasks.map(task => (
                            <label
                              key={task.id}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition select-none ${
                                task.isCompleted
                                  ? 'bg-emerald-50/50 border-emerald-200 text-slate-500 line-through'
                                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 font-medium'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={task.isCompleted}
                                onChange={() => handleToggleTask(phase.id, task.id, task.isCompleted)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                              <span className="flex-1 leading-snug">{task.text}</span>
                              {task.category && (
                                <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded-md bg-slate-100 text-slate-500 shrink-0">
                                  {task.category}
                                </span>
                              )}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Mini Projects & Topics */}
                      <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        {phase.projects && phase.projects.length > 0 && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Portfolio Projects to Ship:
                            </span>
                            <div className="space-y-1">
                              {phase.projects.map((proj, pIdx) => (
                                <div key={pIdx} className="flex items-center gap-1.5 text-indigo-900 font-semibold text-[11px]">
                                  <Code2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                  <span>{proj}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {phase.topics && phase.topics.length > 0 && (
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Core Conceptual Focus:
                            </span>
                            <div className="flex flex-wrap gap-1">
                              {phase.topics.map((top, tIdx) => (
                                <span key={tIdx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                  {top}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CAREER ASSESSMENT & GENERATOR FORM */}
      {activeTab === 'assessment' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs max-w-4xl mx-auto space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Career Assessment & AI Roadmap Synthesizer
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Provide your professional parameters and target ambition. Our AI will conduct a skills gap analysis and formulate an actionable timeline.
            </p>
          </div>

          <form onSubmit={handleGenerate} className="space-y-5">
            {/* Quick target roles pills */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700">Quick Target Role Selection</label>
              <div className="flex flex-wrap gap-1.5">
                {suggestedRoles.map((role, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, targetRole: role }))}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition cursor-pointer border ${
                      form.targetRole === role
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Target Job Role *</label>
                <input
                  type="text"
                  required
                  value={form.targetRole}
                  onChange={e => setForm(prev => ({ ...prev, targetRole: e.target.value }))}
                  placeholder="e.g. Cloud Solutions Architect (Azure)"
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Current Job Role / Status *</label>
                <input
                  type="text"
                  required
                  value={form.currentRole}
                  onChange={e => setForm(prev => ({ ...prev, currentRole: e.target.value }))}
                  placeholder="e.g. Junior Software Engineer / CS Student"
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Career Stage *</label>
                <select
                  value={form.careerStatus}
                  onChange={e => setForm(prev => ({ ...prev, careerStatus: e.target.value }))}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                >
                  <option value="Student">Student (Pre-Final / Final Year)</option>
                  <option value="Fresher">Recent Graduate / Fresher (0-1 yrs)</option>
                  <option value="Experienced">Experienced Professional (2+ yrs)</option>
                  <option value="CareerTransition">Career Transitioner (Switching Tech/Field)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Total Experience (Years)</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={form.experienceYears}
                  onChange={e => setForm(prev => ({ ...prev, experienceYears: parseInt(e.target.value) || 0 }))}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Daily Learning Commitment</label>
                <select
                  value={form.dailyHoursAvailable}
                  onChange={e => setForm(prev => ({ ...prev, dailyHoursAvailable: parseInt(e.target.value) || 2 }))}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                >
                  <option value={1}>1 hour / day (Paced ~8-10 Months)</option>
                  <option value={2}>2 hours / day (Recommended ~6 Months)</option>
                  <option value={3}>3+ hours / day (Intensive ~4 Months)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Preferred Industry</label>
                <input
                  type="text"
                  value={form.preferredIndustry}
                  onChange={e => setForm(prev => ({ ...prev, preferredIndustry: e.target.value }))}
                  placeholder="e.g. Fintech, Healthcare, Cloud SaaS"
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>
            </div>

            {/* Current Skills Pill Manager */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-700 block">
                Current Technical & Soft Skills (Used for Gap Analysis)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add a skill (e.g. C#, Docker, React, System Design) and press Enter"
                  className="flex-1 text-xs font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  Add
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.currentSkills.map((sk, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold"
                  >
                    {sk}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(sk)}
                      className="text-indigo-400 hover:text-indigo-800 cursor-pointer"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Submit */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                AI Roadmap synthesizes real-time requirements from platform job listings.
              </span>
              <button
                type="submit"
                disabled={generating}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-indigo-500/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {generating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Analyzing Skills & Synthesizing Timeline...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate My Career Roadmap</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: SKILLS GAP & CAPSTONE PROJECTS MATRIX */}
      {activeTab === 'skills-projects' && (
        <div className="space-y-6">
          {!activeRoadmap ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              Generate or activate a roadmap first to inspect skill gap analytics.
            </div>
          ) : (
            <>
              {/* Skills Gap Analysis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Matching Skills */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      Matching Profile Skills ({activeRoadmap.currentSkills.length})
                    </h3>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Acquired
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRoadmap.currentSkills.map((sk, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Missing Skills Gap */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Missing Skills Gap ({activeRoadmap.missingSkills.length})
                    </h3>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      In Curriculum
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRoadmap.missingSkills.map((sk, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recommended Capstone Projects */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Recommended Real-World Capstone Projects
                    </h3>
                    <p className="text-xs text-slate-500">
                      Tier-1 portfolios stand out with live deployments, automated tests, and benchmarks.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
                    High Hiring Impact
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {activeRoadmap.recommendedProjects.map((proj, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 uppercase">
                            {proj.difficulty}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 mt-2">{proj.title}</h4>
                        <p className="text-xs text-slate-600 mt-1 leading-normal">{proj.description}</p>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-slate-200/70">
                        <div className="flex flex-wrap gap-1">
                          {proj.techStack.map((tech, tIdx) => (
                            <span key={tIdx} className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-800">
                              {tech}
                            </span>
                          ))}
                        </div>
                        <p className="text-[10px] text-slate-500 font-medium">
                          <strong>Deliverable:</strong> {proj.keyDeliverable}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Certifications & Courses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-600" />
                    Recommended Certifications
                  </h3>
                  <div className="space-y-2">
                    {activeRoadmap.recommendedCertifications.map((cert, idx) => (
                      <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{cert.name}</div>
                          <div className="text-[10px] text-slate-500">{cert.provider} • {cert.level}</div>
                        </div>
                        {cert.url && (
                          <a
                            href={cert.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 hover:text-indigo-800 p-1 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    High-Yield Learning Curricula
                  </h3>
                  <div className="space-y-2">
                    {activeRoadmap.recommendedCourses.map((co, idx) => (
                      <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{co.title}</div>
                          <div className="text-[10px] text-slate-500">{co.platform} • {co.focusArea}</div>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                          {co.estimatedHours}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 5: MATCHED JOB MARKET OPPORTUNITIES */}
      {activeTab === 'jobs' && (
        <div className="space-y-5">
          {!activeRoadmap ? (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
              No active roadmap. Start your assessment to see matched live positions.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Live Job Opportunities Aligned to Your Roadmap
                  </h3>
                  <p className="text-xs text-slate-500">
                    Calculated by matching your roadmap progress and verified skills against current market job postings.
                  </p>
                </div>
                <div className="text-xs font-bold text-slate-600">
                  Target: <span className="text-indigo-600">{activeRoadmap.targetRole}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(activeRoadmap.recommendedJobs || []).map(job => (
                  <div key={job.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3 hover:border-indigo-300 transition">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900">{job.jobTitle}</h4>
                          <p className="text-xs font-semibold text-slate-500">{job.companyName} • {job.location || 'Bengaluru, India'}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                          {job.matchScorePercent}% Match
                        </span>
                      </div>

                      {job.salaryRange && (
                        <div className="mt-2 text-xs font-bold text-slate-700">
                          Expected Pay: <span className="text-indigo-600">{job.salaryRange}</span>
                        </div>
                      )}

                      <div className="mt-3 space-y-1.5 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Matching:</span>
                          {job.matchingSkills.map((sk, idx) => (
                            <span key={idx} className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                              {sk}
                            </span>
                          ))}
                        </div>

                        {job.missingSkills.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400 uppercase">Target In Roadmap:</span>
                            {job.missingSkills.map((sk, idx) => (
                              <span key={idx} className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-100">
                                {sk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Direct SQL Pipeline Match</span>
                      <a
                        href={`/jobs/${job.id}`}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                      >
                        Inspect Job Details <ChevronRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: SAVED ROADMAPS HISTORY */}
      {activeTab === 'saved' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Your Saved Career Roadmaps</h3>
              <p className="text-xs text-slate-500">Switch active focus or archive completed learning tracks.</p>
            </div>
            <span className="text-xs font-bold text-slate-600">{allRoadmaps.length} Total Saved</span>
          </div>

          <div className="space-y-3">
            {allRoadmaps.map(roadmap => (
              <div
                key={roadmap.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                  roadmap.isActive ? 'border-indigo-400 ring-2 ring-indigo-500/10' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-slate-900">{roadmap.targetRole}</h4>
                    {roadmap.isActive && (
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        Active Focus
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    From {roadmap.currentRole} • {roadmap.totalDurationMonths} Months • Created on {new Date(roadmap.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <div className="text-right">
                    <span className="text-xs font-bold text-slate-700">{roadmap.overallProgressPercent}% Completed</span>
                    <span className="text-[10px] text-slate-400 block">Readiness: {roadmap.jobReadinessScore}%</span>
                  </div>

                  {!roadmap.isActive && (
                    <button
                      type="button"
                      onClick={() => handleSetActive(roadmap.id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
                    >
                      Make Active
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setActiveRoadmap(roadmap);
                      setActiveTab('timeline');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition cursor-pointer"
                  >
                    View Timeline
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(roadmap.id, roadmap.targetRole)}
                    className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    title="Delete Roadmap"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

