import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bot, 
  Briefcase, 
  FileCheck, 
  AlertTriangle, 
  BarChart3, 
  UserCheck, 
  Sliders, 
  Settings, 
  ShieldAlert, 
  LogOut,
  Sparkles,
  FolderKanban,
  MessagesSquare,
  Headphones,
  X
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useBranding } from '../../context/BrandingContext';
import { applicationsApi } from '../../api/applicationsApi';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose }) => {
  const { user, isAdmin, logout } = useAuth();
  const { branding } = useBranding();
  const [actionCount, setActionCount] = useState<number>(5);

  const loadBadge = async () => {
    try {
      let res = await applicationsApi.search({ STATUS: 12, PAGE_SIZE: 50 });
      if (!res.data || res.data.length === 0) {
        res = await applicationsApi.search({ STATUS: 7, PAGE_SIZE: 50 });
      }
      if (res && res.data) {
        setActionCount(res.data.length);
      }
    } catch {
      // fallback
    }
  };

  useEffect(() => {
    loadBadge();
    const handleActionUpdate = () => loadBadge();

    window.addEventListener('actionRequiredUpdated', handleActionUpdate);

    return () => {
      window.removeEventListener('actionRequiredUpdated', handleActionUpdate);
    };
  }, []);

  const userNav = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Automation', path: '/automation', icon: Bot },
    { name: 'Jobs', path: '/jobs', icon: Briefcase },
    { name: 'Projects & Products', path: '/projects', icon: FolderKanban },
    { name: 'Interview Experience', path: '/interviews', icon: MessagesSquare },
    { name: 'Applications', path: '/applications', icon: FileCheck },
    { 
      name: 'Action Required', 
      path: '/action-required', 
      icon: AlertTriangle, 
      badge: actionCount > 0 ? actionCount.toString() : undefined 
    },
    { name: 'Reports', path: '/reports', icon: BarChart3 },
    { name: 'Resume & Profile', path: '/profile', icon: UserCheck },
    { name: 'Preferences', path: '/preferences', icon: Sliders },
    { name: 'Support', path: '/support', icon: Headphones }
  ];

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 shadow-xl lg:shadow-sm transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-3">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.siteName} className="h-10 max-w-[120px] object-contain shrink-0" />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-cyan-500 text-white shadow-md shadow-brand-500/20 shrink-0">
                <Bot className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-1.5 font-black text-slate-900 tracking-wide text-base">
                <span>{branding.siteName}</span>
                <Sparkles className="h-3.5 w-3.5 text-brand-500" />
              </div>
            </div>
          </div>

          {/* Mobile Close Button */}
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer shrink-0"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="mt-6 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {userNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-brand-50 text-brand-600 border border-brand-100 shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Footer Profile & Logout */}
        <div className="border-t border-slate-200 pt-4">
          <div className="mb-3 flex items-center justify-between px-3">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-brand-600 to-cyan-500 font-bold text-white border border-slate-200 overflow-hidden shadow-xs">
                {user?.picture ? (
                  <img
                    src={user.picture}
                    alt={user.fullName || user.email || 'User'}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="text-xs uppercase">
                    {user?.fullName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                  </span>
                )}
              </div>
              <div className="truncate">
                <p className="truncate text-sm font-semibold text-slate-800">{user?.fullName || user?.email}</p>
                <p className="truncate text-xs text-slate-500">{user?.email || user?.role || 'User'}</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              onClose?.();
              logout();
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
          >
            <LogOut className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
