import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  ChevronRight,
  RotateCcw,
  X,
  FileSignature,
  TrendingUp,
  UserCheck,
  Compass,
  Send,
  Bot,
  Brain,
  Code,
  Cpu,
  Wand2,
  Zap,
  FileText,
  Briefcase,
  Globe,
  Layers,
  GraduationCap
} from 'lucide-react';
import { aiToolsApi } from '../api/aiToolsApi';
import type { AiToolItemDto } from '../types';
import { resolveAiToolIcon } from '../utils/aiToolIcons';

const ICON_OPTIONS = [
  { id: 'Sparkles', name: 'Sparkles (Magic)', icon: Sparkles },
  { id: 'FileSignature', name: 'File Signature (Documents)', icon: FileSignature },
  { id: 'TrendingUp', name: 'Trending Up (Finance/Metrics)', icon: TrendingUp },
  { id: 'UserCheck', name: 'User Check (Resume/Profile)', icon: UserCheck },
  { id: 'Compass', name: 'Compass (Roadmap/Guidance)', icon: Compass },
  { id: 'Send', name: 'Send (Outreach/Messages)', icon: Send },
  { id: 'Bot', name: 'Bot (AI Agent)', icon: Bot },
  { id: 'Brain', name: 'Brain (Neural AI)', icon: Brain },
  { id: 'Code', name: 'Code (Developer)', icon: Code },
  { id: 'Cpu', name: 'CPU (Processor/Engine)', icon: Cpu },
  { id: 'Wand2', name: 'Wand (Generative AI)', icon: Wand2 },
  { id: 'Zap', name: 'Zap (Lightning/Speed)', icon: Zap },
  { id: 'FileText', name: 'File Text (Notes)', icon: FileText },
  { id: 'Briefcase', name: 'Briefcase (Careers)', icon: Briefcase },
  { id: 'GraduationCap', name: 'Graduation Cap (Learning)', icon: GraduationCap },
  { id: 'Search', name: 'Search (Discovery)', icon: Search },
  { id: 'Globe', name: 'Globe (Web/External)', icon: Globe },
  { id: 'Layers', name: 'Layers (Platform Suite)', icon: Layers }
];

const GRADIENT_PRESETS = [
  { id: 'from-fuchsia-600 to-purple-600 text-white', name: 'Fuchsia & Purple' },
  { id: 'from-emerald-500 to-teal-600 text-white', name: 'Emerald & Teal' },
  { id: 'from-blue-600 to-indigo-600 text-white', name: 'Blue & Indigo' },
  { id: 'from-indigo-600 via-purple-600 to-cyan-500 text-white', name: 'Indigo, Purple & Cyan' },
  { id: 'from-amber-500 to-rose-500 text-white', name: 'Amber & Rose' },
  { id: 'from-purple-600 to-pink-600 text-white', name: 'Purple & Pink' },
  { id: 'from-cyan-500 to-blue-600 text-white', name: 'Cyan & Sky' },
  { id: 'from-slate-800 to-indigo-900 text-white', name: 'Slate & Deep Navy' }
];

const BADGE_COLOR_PRESETS = [
  { id: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200', name: 'Fuchsia' },
  { id: 'bg-emerald-50 text-emerald-700 border-emerald-200', name: 'Emerald' },
  { id: 'bg-indigo-50 text-indigo-700 border-indigo-200', name: 'Indigo' },
  { id: 'bg-amber-50 text-amber-700 border-amber-200', name: 'Amber' },
  { id: 'bg-blue-50 text-blue-700 border-blue-200', name: 'Blue' },
  { id: 'bg-rose-50 text-rose-700 border-rose-200', name: 'Rose' },
  { id: 'bg-purple-50 text-purple-700 border-purple-200', name: 'Purple' }
];

const DEFAULT_FORM: Partial<AiToolItemDto> = {
  name: '',
  description: '',
  path: '',
  icon: 'Sparkles',
  gradient: 'from-purple-600 to-indigo-600 text-white',
  badge: '',
  badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
  isActive: true,
  sortOrder: 1,
  openInNewTab: false
};

export const AdminAiToolsPage: React.FC = () => {
  const [tools, setTools] = useState<AiToolItemDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Notifications
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<AiToolItemDto>>(DEFAULT_FORM);
  const [modalSaving, setModalSaving] = useState<boolean>(false);

  // Delete Confirm Modal
  const [deletingTool, setDeletingTool] = useState<AiToolItemDto | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchTools = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const res = await aiToolsApi.getAllTools();
      if (res && res.data && Array.isArray(res.data)) {
        setTools(res.data);
      } else {
        setTools([]);
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to fetch AI tools.');
      setTools([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTools();
  }, []);

  const showSuccess = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 3500);
  };

  const filteredTools = useMemo(() => {
    if (!Array.isArray(tools)) return [];
    const term = (searchTerm || '').trim().toLowerCase();

    return tools.filter((tool) => {
      if (!tool) return false;
      const name = (tool.name || '').toLowerCase();
      const desc = (tool.description || '').toLowerCase();
      const path = (tool.path || '').toLowerCase();
      const badge = (tool.badge || '').toLowerCase();

      const matchesSearch =
        !term ||
        name.includes(term) ||
        desc.includes(term) ||
        path.includes(term) ||
        badge.includes(term);

      const isActive = Boolean(tool.isActive);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && isActive) ||
        (statusFilter === 'inactive' && !isActive);

      return matchesSearch && matchesStatus;
    });
  }, [tools, searchTerm, statusFilter]);

  const activeCount = tools.filter((t) => t.isActive).length;
  const inactiveCount = tools.length - activeCount;

  const handleOpenCreateModal = () => {
    setIsEditing(false);
    setEditingId(null);
    setFormData({
      ...DEFAULT_FORM,
      sortOrder: tools.length + 1
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (tool: AiToolItemDto) => {
    setIsEditing(true);
    setEditingId(tool.id);
    setFormData({
      name: tool.name,
      description: tool.description,
      path: tool.path,
      icon: tool.icon || 'Sparkles',
      gradient: tool.gradient || 'from-purple-600 to-indigo-600 text-white',
      badge: tool.badge || '',
      badgeColor: tool.badgeColor || 'bg-purple-50 text-purple-700 border-purple-200',
      isActive: tool.isActive,
      sortOrder: tool.sortOrder,
      openInNewTab: tool.openInNewTab || false
    });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.path?.trim()) {
      setErrorMessage('Tool name and route/link URL are required.');
      return;
    }

    try {
      setModalSaving(true);
      setErrorMessage(null);

      if (isEditing && editingId) {
        await aiToolsApi.updateTool(editingId, formData);
        showSuccess(`AI Tool "${formData.name}" updated successfully.`);
      } else {
        await aiToolsApi.createTool(formData);
        showSuccess(`New AI Tool "${formData.name}" added successfully.`);
      }

      setIsModalOpen(false);
      fetchTools();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to save AI tool.');
    } finally {
      setModalSaving(false);
    }
  };

  const handleToggleStatus = async (tool: AiToolItemDto) => {
    try {
      await aiToolsApi.toggleToolStatus(tool.id);
      showSuccess(`"${tool.name}" is now ${tool.isActive ? 'hidden from' : 'active in'} menu.`);
      fetchTools();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to toggle status.');
    }
  };

  const handleDeleteTool = async () => {
    if (!deletingTool) return;
    try {
      setIsDeleting(true);
      await aiToolsApi.deleteTool(deletingTool.id);
      showSuccess(`AI Tool "${deletingTool.name}" removed from registry.`);
      setDeletingTool(null);
      fetchTools();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to delete tool.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset all AI Tools to factory default tools? Custom tools will be replaced.')) {
      return;
    }
    try {
      setLoading(true);
      await aiToolsApi.resetDefaults();
      showSuccess('AI Tools reset to factory default suite.');
      fetchTools();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to reset defaults.');
    } finally {
      setLoading(false);
    }
  };

  const LivePreviewIcon = resolveAiToolIcon(formData.icon);

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-16 font-sans">
      {/* 1. Page Header (Clean title without hero banner) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-600" />
          <span>AI Tools Suite Management</span>
        </h1>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleResetDefaults}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            title="Restore default AI tools"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={fetchTools}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
            title="Refresh tool list"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-purple-600 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold text-xs shadow-sm shadow-purple-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add AI Tool</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="flex items-center space-x-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-center space-x-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shadow-2xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="font-semibold">{errorMessage}</span>
        </div>
      )}

      {/* 2. Compact Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-xl shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total AI Tools</span>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{tools.length}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Configured in registry</p>
        </div>
        <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-xl shadow-2xs">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Active In Menu</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-700 mt-0.5">{activeCount}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Visible to candidates</p>
        </div>
        <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-xl shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Inactive / Drafts</span>
          <div className="text-xl sm:text-2xl font-black text-slate-600 mt-0.5">{inactiveCount}</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Hidden from dropdown</p>
        </div>
        <div className="bg-white border border-slate-200 px-3.5 py-2.5 rounded-xl shadow-2xs">
          <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider block">Dynamic Sync</span>
          <div className="text-xl sm:text-2xl font-black text-purple-700 mt-0.5">Instant</div>
          <p className="text-[10px] text-slate-400 mt-0.5">Real-time broadcast</p>
        </div>
      </div>

      {/* 3. Search and Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search tools by name, badge, or route..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition-all font-medium"
          />
        </div>

        <div className="flex items-center gap-1.5 self-end sm:self-auto bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({tools.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'active' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Active ({activeCount})
          </button>
          <button
            onClick={() => setStatusFilter('inactive')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              statusFilter === 'inactive' ? 'bg-white text-slate-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inactive ({inactiveCount})
          </button>
        </div>
      </div>

      {/* 4. AI Tools Cards Grid */}
      {loading ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <div className="w-8 h-8 border-3 border-purple-600/30 border-t-purple-600 rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-500">Loading AI Tools registry...</p>
        </div>
      ) : filteredTools.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-slate-200">
          <Sparkles className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No AI Tools found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchTerm ? 'No tools matched your search criteria.' : 'No AI tools currently configured. Click "Add AI Tool" or "Reset Defaults".'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
          {filteredTools.map((tool) => {
            const IconComp = resolveAiToolIcon(tool.icon);
            return (
              <div
                key={tool.id}
                className={`bg-white border rounded-xl p-3 shadow-2xs hover:shadow-xs transition-all relative flex flex-col justify-between ${
                  tool.isActive
                    ? 'border-slate-200 hover:border-purple-300'
                    : 'border-slate-200 bg-slate-50/60 opacity-80'
                }`}
              >
                <div>
                  {/* Top Bar: Icon + Status & Badge */}
                  <div className="flex items-start justify-between gap-1.5 mb-2">
                    <div
                      className={`w-8 h-8 rounded-lg bg-gradient-to-br ${
                        tool.gradient || 'from-purple-600 to-indigo-600 text-white'
                      } flex items-center justify-center shadow-2xs shrink-0`}
                    >
                      <IconComp className="w-4 h-4 text-white" />
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border leading-none ${
                          tool.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {tool.isActive ? 'Active' : 'Off'}
                      </span>
                      {tool.badge && (
                        <span
                          className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full border leading-none ${
                            tool.badgeColor || 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}
                        >
                          {tool.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Order */}
                  <h3
                    className="font-bold text-xs text-slate-900 tracking-tight leading-snug truncate"
                    title={tool.name}
                  >
                    {tool.name}
                  </h3>
                  <span className="text-[9px] font-mono font-medium text-slate-400 block mt-0.5">
                    Order #{tool.sortOrder}
                  </span>

                  {/* Description */}
                  <p
                    className="text-[10px] text-slate-500 font-medium leading-relaxed my-1.5 line-clamp-2 min-h-[28px]"
                    title={tool.description}
                  >
                    {tool.description}
                  </p>

                  {/* Route & Target Details */}
                  <div className="bg-slate-50 rounded-md px-2 py-1 mb-2 border border-slate-100 text-[10px] font-mono text-slate-600 flex items-center justify-between">
                    <span className="truncate pr-1.5 font-medium" title={tool.path}>
                      {tool.path}
                    </span>
                    {tool.openInNewTab ? (
                      <span className="inline-flex items-center gap-0.5 text-[8px] font-bold uppercase tracking-wider text-indigo-600 shrink-0">
                        <ExternalLink className="w-2.5 h-2.5" /> Tab
                      </span>
                    ) : (
                      <span className="text-[8px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                        In-App
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Action Controls */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-[11px]">
                  <button
                    onClick={() => handleToggleStatus(tool)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-purple-600 transition-colors cursor-pointer"
                    title={tool.isActive ? 'Hide from candidate menu' : 'Show in candidate menu'}
                  >
                    {tool.isActive ? (
                      <>
                        <ToggleRight className="w-4 h-4 text-emerald-600" />
                        <span className="text-slate-700">Enabled</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-400">Off</span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => handleOpenEditModal(tool)}
                      className="p-1 rounded-md text-slate-400 hover:text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                      title="Edit AI tool details"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setDeletingTool(tool)}
                      className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Delete AI tool"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* CREATE / EDIT MODAL                                                       */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in-0 duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                    {isEditing ? 'Edit AI Tool' : 'Add New AI Tool'}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure tool identity, appearance, and destination route
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveModal} className="p-6 space-y-5">
              {/* Live Preview Card */}
              <div className="bg-slate-900 rounded-2xl p-4 text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 block mb-2">
                  Live Preview in Candidate Dropdown
                </span>
                <div className="bg-white rounded-xl p-3 flex items-center gap-3 text-slate-900 border border-slate-100 shadow-xs">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${formData.gradient} flex items-center justify-center shadow-xs shrink-0`}>
                    <LivePreviewIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {formData.name || 'AI Tool Name'}
                      </span>
                      {formData.badge && (
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${formData.badgeColor}`}>
                          {formData.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium truncate">
                      {formData.description || 'Tool description and benefits...'}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </div>
              </div>

              {/* Tool Name & Route Path */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tool Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. AI Mock Interviewer"
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Route / Destination URL *
                  </label>
                  <input
                    type="text"
                    value={formData.path || ''}
                    onChange={(e) => setFormData({ ...formData, path: e.target.value })}
                    placeholder="e.g. /interviews or https://..."
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 font-medium"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Short Description
                </label>
                <input
                  type="text"
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g. Real-time speech & behavioral AI coaching session"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 font-medium"
                />
              </div>

              {/* Icon Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tool Icon
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {ICON_OPTIONS.map((item) => {
                    const OptionIcon = item.icon;
                    const isSelected = (formData.icon || 'Sparkles').toLowerCase() === item.id.toLowerCase();
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => setFormData({ ...formData, icon: item.id })}
                        className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50 text-purple-700 font-bold shadow-2xs ring-1 ring-purple-500'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <OptionIcon className="w-4 h-4" />
                        <span className="text-[10px] truncate max-w-full">{item.id}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gradient Theme Picker */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Icon Gradient Theme
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GRADIENT_PRESETS.map((grad) => {
                    const isSelected = formData.gradient === grad.id;
                    return (
                      <button
                        type="button"
                        key={grad.id}
                        onClick={() => setFormData({ ...formData, gradient: grad.id })}
                        className={`p-2 rounded-xl border flex items-center gap-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-purple-600 bg-purple-50 ring-1 ring-purple-500 shadow-2xs'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-lg bg-gradient-to-br ${grad.id} shrink-0`} />
                        <span className="text-[11px] font-semibold text-slate-700 truncate">{grad.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Badge Text & Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Optional Badge Label (e.g. Popular, New, Beta)
                  </label>
                  <input
                    type="text"
                    value={formData.badge || ''}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="e.g. Popular"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Badge Color Preset
                  </label>
                  <select
                    value={formData.badgeColor || BADGE_COLOR_PRESETS[0].id}
                    onChange={(e) => setFormData({ ...formData, badgeColor: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600 font-medium"
                  >
                    {BADGE_COLOR_PRESETS.map((color) => (
                      <option key={color.id} value={color.id}>
                        {color.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sort Order, Open in New Tab, Active Toggle */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={formData.sortOrder ?? 1}
                    onChange={(e) => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 1 })}
                    min={1}
                    className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 font-medium"
                  />
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="openInNewTab"
                    checked={formData.openInNewTab || false}
                    onChange={(e) => setFormData({ ...formData, openInNewTab: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded-sm border-slate-300 focus:ring-purple-500 cursor-pointer"
                  />
                  <label htmlFor="openInNewTab" className="text-xs font-bold text-slate-700 cursor-pointer">
                    Open In New Tab
                  </label>
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive !== false}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-purple-600 rounded-sm border-slate-300 focus:ring-purple-500 cursor-pointer"
                  />
                  <label htmlFor="isActive" className="text-xs font-bold text-slate-700 cursor-pointer">
                    Active in Menu
                  </label>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={modalSaving}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-md shadow-purple-600/25 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {modalSaving ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>{isEditing ? 'Save Changes' : 'Create AI Tool'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {deletingTool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in-0 duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
              Delete AI Tool?
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Are you sure you want to remove <strong className="text-slate-900">{deletingTool.name}</strong> from the AI Tools registry? It will no longer appear in the candidate portal navbar.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingTool(null)}
                disabled={isDeleting}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTool}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-600/25 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAiToolsPage;

