import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileSignature,
  TrendingUp,
  UserCheck,
  Send,
  Compass,
  ChevronRight,
  Zap,
  X,
  Bot,
  Brain,
  Code,
  Cpu,
  Wand2,
  FileText,
  Briefcase,
  Search,
  Globe,
  Layers,
  GraduationCap
} from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';
import { aiToolsApi } from '../../api/aiToolsApi';
import type { AiToolItemDto } from '../../types';
import { resolveAiToolIcon } from '../../utils/aiToolIcons';

interface AiToolItem {
  id: string;
  name: string;
  description: string;
  path: string;
  icon: React.ElementType;
  gradient: string;
  badge?: string;
  badgeColor?: string;
  openInNewTab?: boolean;
}

const DEFAULT_TOOLS: AiToolItem[] = [
  {
    id: 'cover-letter',
    name: 'AI Cover Letter Generator',
    description: 'Role-tailored letters, tone customization & live ATS preview',
    path: '/cover-letter',
    icon: FileSignature,
    gradient: 'from-fuchsia-600 to-purple-600 text-white',
    badge: 'Popular',
    badgeColor: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200'
  },
  {
    id: 'salary-insights',
    name: 'Salary Insights',
    description: 'Market compensation benchmarks & AI salary negotiation',
    path: '/salary-insights',
    icon: TrendingUp,
    gradient: 'from-emerald-500 to-teal-600 text-white',
    badge: 'Intelligence',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  {
    id: 'resume-optimizer',
    name: 'Resume Optimizer',
    description: 'ATS score analysis, keyword matching & profile enhancement',
    path: '/profile',
    icon: UserCheck,
    gradient: 'from-blue-600 to-indigo-600 text-white'
  },
  {
    id: 'career-roadmap',
    name: 'AI Career Roadmap',
    description: 'Dynamic learning phases, skills gap analysis & job readiness',
    path: '/career-roadmap',
    icon: Compass,
    gradient: 'from-indigo-600 via-purple-600 to-cyan-500 text-white',
    badge: 'New',
    badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  {
    id: 'recruiter-messages',
    name: 'Recruiter Message Generator',
    description: 'High-conversion LinkedIn outreach & referral pitches',
    path: '/cover-letter?tab=recruiter',
    icon: Send,
    gradient: 'from-amber-500 to-rose-500 text-white',
    badge: 'Popular',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200'
  }
];

export const AiToolsMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [tools, setTools] = useState<AiToolItem[]>(DEFAULT_TOOLS);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { branding } = useBranding();

  const brandTitle = branding.shortName || branding.siteName || 'NEXORA AI';

  const loadTools = useCallback(async () => {
    try {
      const res = await aiToolsApi.getActiveTools();
      if (res && res.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: AiToolItem[] = res.data.map((item: any) => ({
          id: item.id || item.Id || String(Math.random()),
          name: item.name || item.Name || 'AI Tool',
          description: item.description || item.Description || '',
          path: item.path || item.Path || '#',
          icon: resolveAiToolIcon(item.icon || item.Icon),
          gradient: item.gradient || item.Gradient || 'from-purple-600 to-indigo-600 text-white',
          badge: item.badge || item.Badge,
          badgeColor: item.badgeColor || item.BadgeColor,
          openInNewTab: item.openInNewTab || item.OpenInNewTab
        }));
        setTools(mapped);
      }
    } catch {
      // Keep defaults gracefully if offline
    }
  }, []);

  useEffect(() => {
    loadTools();
    const handleUpdate = () => loadTools();
    window.addEventListener('aiToolsUpdated', handleUpdate);
    return () => window.removeEventListener('aiToolsUpdated', handleUpdate);
  }, [loadTools]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const handleToolClick = (path: string, openInNewTab?: boolean) => {
    setIsOpen(false);
    if (openInNewTab || path.startsWith('http')) {
      window.open(path, '_blank', 'noopener,noreferrer');
    } else {
      navigate(path);
    }
  };

  return (
    <div className="relative inline-block shrink-0" ref={menuRef}>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/25 backdrop-blur-[1px] sm:hidden z-40"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 1. Colorful Gradient AI Sparkle Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Open NEXORA AI Tools Menu"
        title="NEXORA AI Tools"
        className={`group relative flex items-center gap-1.5 sm:gap-2 rounded-full px-2.5 sm:px-3.5 py-1 text-xs font-bold text-white transition-all duration-300 cursor-pointer shadow-md active:scale-95 select-none shrink-0 ${
          isOpen
            ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-500 ring-2 ring-purple-400/50 shadow-purple-500/40 scale-102'
            : 'bg-gradient-to-r from-purple-600 via-pink-500 to-cyan-400 hover:from-purple-500 hover:via-pink-500 hover:to-cyan-300 shadow-purple-500/25 hover:shadow-lg hover:shadow-pink-500/30 hover:scale-105'
        }`}
      >
        {/* Glow halo background on hover */}
        <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 opacity-0 blur-xs transition-opacity duration-300 group-hover:opacity-60 -z-10" />

        <Sparkles className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-45' : 'group-hover:rotate-12 group-hover:scale-110'}`} />
        
        <span className="tracking-tight text-[11px] sm:text-xs font-extrabold flex items-center gap-1 whitespace-nowrap">
          AI Tools
        </span>

        {/* Pulsing subtle status pip */}
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-white/90" />
        </span>
      </button>

      {/* 2. Floating Popover Dropdown */}
      {isOpen && (
        <div 
          className="fixed sm:absolute top-16 sm:top-full left-3 right-3 sm:left-auto sm:right-0 mt-2 sm:mt-2.5 max-w-[360px] sm:max-w-[400px] sm:w-[400px] mx-auto sm:mx-0 z-50 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xl p-3 shadow-2xl shadow-purple-950/15 animate-in fade-in-0 zoom-in-95 duration-200 origin-top"
          style={{ animationFillMode: 'forwards' }}
        >
          {/* Header */}
          <div className="relative pb-3 mb-2 border-b border-slate-100 px-1 pt-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-cyan-400 text-white shadow-xs">
                  <Zap className="h-3.5 w-3.5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                    {brandTitle} Tools
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200/70">
                      Suite
                    </span>
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium">
                    Centralized career acceleration & automation
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close AI tools popup"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Tools List */}
          <div className="space-y-1 max-h-[calc(100vh-190px)] sm:max-h-[380px] overflow-y-auto pr-0.5 sm:pr-1 overscroll-contain">
            {tools.map((tool) => {
              const IconComponent = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleToolClick(tool.path, tool.openInNewTab)}
                  className="group w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-all duration-150 hover:bg-slate-50 hover:shadow-xs active:bg-slate-100 cursor-pointer border border-transparent hover:border-slate-100"
                >
                  {/* Tool Icon Badge with Gradient */}
                  <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tool.gradient} shadow-xs group-hover:scale-105 transition-transform duration-200`}>
                    <IconComponent className="h-4 w-4" />
                  </div>

                  {/* Title & Description */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors truncate">
                        {tool.name}
                      </span>
                      {tool.badge && (
                        <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${tool.badgeColor || 'bg-slate-100 text-slate-600'}`}>
                          {tool.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium line-clamp-1 group-hover:text-slate-600 transition-colors">
                      {tool.description}
                    </p>
                  </div>

                  {/* Subtle chevron on hover */}
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-purple-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Footer hint */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 px-1 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-purple-500" />
              Integrated with Profile & Jobs
            </span>
            <span className="text-purple-600 font-semibold cursor-default">
              AI Active ({tools.length})
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiToolsMenu;
