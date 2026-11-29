import React, { useState } from 'react';
import { Search, Bot, Play, User as UserIcon, Menu, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { useBranding } from '../../context/BrandingContext';
import { AiToolsMenu } from './AiToolsMenu';
import { NotificationDropdown } from './NotificationDropdown';

interface NavbarProps {
  onStartAutomation?: () => void;
  engineRunning?: boolean;
  onToggleMobileSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  onStartAutomation, 
  engineRunning = false,
  onToggleMobileSidebar
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { branding } = useBranding();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/jobs?SEARCH=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 bg-white/90 px-2.5 sm:px-6 backdrop-blur-md shadow-xs">
      {/* Left: Mobile Hamburger & Search Input */}
      <div className="flex items-center gap-1.5 sm:gap-3 flex-1 min-w-0">
        {/* Hamburger Menu Toggle Button (Mobile/Tablet) */}
        <button
          onClick={onToggleMobileSidebar}
          className="p-1.5 sm:p-2 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 lg:hidden cursor-pointer shrink-0 transition-colors"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Mobile Brand Logo (shown only when sidebar hidden on small screens) */}
        <div className="flex items-center gap-1.5 lg:hidden shrink-0">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.siteName} className="h-7 sm:h-8 max-w-[80px] sm:max-w-[90px] object-contain shrink-0" />
          ) : (
            <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-cyan-500 text-white shadow-xs">
              <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
          )}
          <span className="font-extrabold text-slate-900 text-xs sm:text-sm hidden md:inline tracking-tight">
            {branding.shortName || branding.siteName}
          </span>
        </div>

        {/* Search Input (Responsive & Constrained to prevent layout overflow) */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0 max-w-[150px] sm:max-w-xs md:max-w-sm">
          <Search className="absolute left-2.5 sm:left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 pointer-events-none shrink-0" />
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-1 sm:py-2 pl-7 sm:pl-9 pr-2 sm:pr-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all font-medium truncate"
          />
        </form>
      </div>

      {/* Right: Action Controls & Indicators */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
        {/* Centralized AI Tools Floating Menu Button */}
        <AiToolsMenu />

        {/* Engine Live Status Indicator - visible from md up to save space on mobile */}
        <div className="hidden md:flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold">
          <span className={`h-2 w-2 rounded-full shrink-0 ${engineRunning ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`} />
          <span className="text-slate-600">
            Engine: <span className={engineRunning ? 'text-emerald-600 font-bold' : 'text-slate-500'}>{engineRunning ? 'Running' : 'Idle'}</span>
          </span>
        </div>

        {/* Start Automation Quick Button - adaptive size */}
        {onStartAutomation && (
          <button
            onClick={onStartAutomation}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-600 to-cyan-500 p-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-white shadow-md shadow-brand-500/20 hover:from-brand-500 hover:to-cyan-400 transition-all active:scale-95 cursor-pointer"
            title="Run Automation"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="hidden sm:inline">Run Automation</span>
          </button>
        )}

        {/* Notifications Dropdown Popup */}
        <NotificationDropdown />

        {/* User Icon */}
        <button
          onClick={() => navigate('/profile')}
          className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer overflow-hidden shrink-0"
          title={user?.fullName || user?.email || 'Profile'}
        >
          {user?.picture ? (
            <img
              src={user.picture}
              alt={user.fullName || 'User'}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <UserIcon className="h-4 w-4 sm:h-5 sm:w-5" />
          )}
        </button>
      </div>
    </header>
  );
};
