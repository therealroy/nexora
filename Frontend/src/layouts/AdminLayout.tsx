import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield,
  LayoutDashboard,
  Users,
  Briefcase,
  FileText,
  Globe,
  Settings,
  Sliders,
  LogOut,
  Menu,
  X,
  GraduationCap,
  Search,
  FolderKanban,
  MessagesSquare,
  Headphones,
  Palette,
  DollarSign,
  KeyRound,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { ChangePasswordModal } from '../components/admin/ChangePasswordModal';

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { branding } = useBranding();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  const navItems = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard },
    { label: 'Users', path: '/admin/users', icon: Users },
    { label: 'System Jobs', path: '/admin/jobs', icon: Briefcase },
    { label: 'Job Preparation Management', path: '/admin/preparations', icon: GraduationCap },
    { label: 'AI Tools Suite', path: '/admin/ai-tools', icon: Sparkles },
    { label: 'Projects & Products', path: '/admin/projects', icon: FolderKanban },
    { label: 'Interview Experiences', path: '/admin/interviews', icon: MessagesSquare },
    { label: 'Earnings & Revenue', path: '/admin/earnings', icon: DollarSign },
    { label: 'Applications', path: '/admin/applications', icon: FileText },
    { label: 'Job Connectors', path: '/admin/sources', icon: Globe },
    { label: 'Platform Integrations', path: '/admin/integrations', icon: Sliders },
    { label: 'Support & Helpdesk', path: '/admin/support', icon: Headphones },
    { label: 'Website Branding', path: '/admin/branding', icon: Palette },
    { label: 'SEO Management', path: '/admin/seo', icon: Search },
    { label: 'Config Settings', path: '/admin/settings', icon: Settings }
  ];

  const handleAdminLogout = async () => {
    setIsMobileNavOpen(false);
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="h-screen overflow-hidden bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Top Admin Header Bar */}
      <header className="h-16 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between shadow-xs z-30">
        <div className="flex items-center space-x-2.5 sm:space-x-3">
          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileNavOpen(prev => !prev)}
            className="p-1.5 -ml-1 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 md:hidden cursor-pointer"
            aria-label="Toggle admin menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="p-2 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 shrink-0">
            <Shield className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight">
              {branding.adminPanelTitle || 'Admin Console'}
            </h1>
            <p className="text-[9px] sm:text-[10px] font-mono text-purple-600 uppercase tracking-widest hidden xs:block">
              {branding.siteName} Global Telemetry
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-3">
          <button
            onClick={() => setIsChangePasswordOpen(true)}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold flex items-center space-x-1.5 transition-colors border border-purple-200 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Change Password</span>
          </button>
          <button
            onClick={handleAdminLogout}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-medium flex items-center space-x-1.5 transition-colors border border-rose-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative min-h-0">
        {/* Mobile Admin Navigation Backdrop */}
        {isMobileNavOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden"
            onClick={() => setIsMobileNavOpen(false)}
          />
        )}

        {/* Admin Navigation Sidebar (Desktop + Mobile Drawer) */}
        <aside
          className={`fixed md:static inset-y-0 left-0 z-50 md:z-auto w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between shadow-xl md:shadow-none transition-transform duration-300 ease-in-out h-full ${
            isMobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
          }`}
        >
          <div className="flex-1 overflow-y-auto p-4 space-y-1.5 min-h-0">
            <div className="flex items-center justify-between px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span>Admin Navigation</span>
              <button
                onClick={() => setIsMobileNavOpen(false)}
                className="md:hidden text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileNavOpen(false)}
                  className={`flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-purple-50 border border-purple-100 text-purple-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Admin User Footer */}
          <div className="p-4 border-t border-slate-200 shrink-0 bg-white space-y-1.5">
            <div className="flex items-center gap-3 px-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                A
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-slate-800 truncate">{user?.fullName || 'System Admin'}</p>
                <p className="text-[10px] text-slate-500 truncate">{user?.email || 'admin@example.com'}</p>
              </div>
            </div>
            <button
              onClick={() => setIsChangePasswordOpen(true)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-purple-700 bg-purple-50/70 hover:bg-purple-100/70 border border-purple-200/50 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-purple-600" />
              <span>Change Password</span>
            </button>
            <button
              onClick={handleAdminLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Admin Logout</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-slate-50 min-w-0 w-full">
          <Outlet />
        </main>
      </div>

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </div>
  );
};
