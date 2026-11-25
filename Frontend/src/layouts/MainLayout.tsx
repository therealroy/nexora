import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../components/common/Sidebar';
import { Navbar } from '../components/common/Navbar';
import { Modal } from '../components/common/Modal';
import { Bot, Play, CheckCircle2, Mail } from 'lucide-react';
import { jobsApi } from '../api/jobsApi';
import { useBranding } from '../context/BrandingContext';

export const MainLayout: React.FC = () => {
  const { branding } = useBranding();
  const [isStartModalOpen, setIsStartModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [engineRunning, setEngineRunning] = useState(false);
  const [startSuccess, setStartSuccess] = useState(false);

  const handleConfirmStartAutomation = async () => {
    try {
      setIsStarting(true);
      await jobsApi.startSearchRun();
      setEngineRunning(true);
      setStartSuccess(true);
      setTimeout(() => {
        setIsStartModalOpen(false);
        setStartSuccess(false);
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Sidebar with Mobile Drawer support */}
      <Sidebar 
        isOpen={isMobileSidebarOpen} 
        onClose={() => setIsMobileSidebarOpen(false)} 
      />

      {/* Main Content Workspace (Full-width on mobile, pl-64 on desktop) */}
      <div className="flex flex-1 flex-col lg:pl-64 min-h-screen min-w-0 w-full overflow-x-hidden">
        <Navbar 
          onStartAutomation={() => setIsStartModalOpen(true)} 
          engineRunning={engineRunning}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(prev => !prev)}
        />
        
        <main className="flex-1 p-3.5 sm:p-6 min-w-0 w-full">
          <Outlet context={{ engineRunning, setEngineRunning }} />
        </main>

        {/* Global Light Responsive Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-slate-500 text-center sm:text-left">
          <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
            <span>© {new Date().getFullYear()} {branding.siteName}.</span>
            <span className="text-slate-400">•</span>
            <span>Created by <strong className="text-slate-900 font-bold">NEXORA AI and team</strong>.</span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap justify-center">
            <a
              href={`mailto:${branding.supportEmail || 'support@nexora-ai.com'}`}
              title="Contact NEXORA AI Support"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-brand-600 hover:bg-slate-200 transition-all cursor-pointer"
            >
              <Mail className="h-3.5 w-3.5" />
              <span className="text-[11px] font-medium">Contact</span>
            </a>
            <a
              href="https://www.linkedin.com/in/subrata-roy4"
              target="_blank"
              rel="noopener noreferrer"
              title="LinkedIn Profile (subrata-roy4)"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-blue-600 hover:bg-slate-200 transition-all cursor-pointer"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.74a1.63 1.63 0 1 0 0 3.26 1.63 1.63 0 0 0 0-3.26Z" />
              </svg>
              <span className="text-[11px] font-medium">LinkedIn</span>
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram Profile"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-pink-600 hover:bg-slate-200 transition-all cursor-pointer"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
              </svg>
              <span className="text-[11px] font-medium">Instagram</span>
            </a>
          </div>
        </footer>
      </div>

      {/* Start Automation Confirmation Modal */}
      <Modal
        isOpen={isStartModalOpen}
        onClose={() => setIsStartModalOpen(false)}
        title="Start AI Job Automation Engine"
      >
        {startSuccess ? (
          <div className="flex flex-col items-center py-6 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mb-3" />
            <h4 className="text-lg font-bold text-slate-900">Automation Engine Launched!</h4>
            <p className="text-sm text-slate-500 mt-1">
              Background workers are now scanning Naukri, Indeed, Apna, and career pages.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 mb-4">
              <Bot className="h-8 w-8 text-brand-600 shrink-0" />
              <p className="text-sm text-slate-700 font-medium">
                Launch automated job search and application submission using your active CV, skills, and preference filters?
              </p>
            </div>
            <div className="space-y-2 text-xs text-slate-600 mb-6 font-medium">
              <p>✓ Job discovery across 7+ active sources</p>
              <p>✓ Real-time AI CV match scoring</p>
              <p>✓ Auto application for eligible listings</p>
              <p>✓ Safety routing for CAPTCHA/OTP items</p>
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                onClick={() => setIsStartModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmStartAutomation}
                disabled={isStarting}
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white shadow-md shadow-brand-600/30 hover:bg-brand-500 disabled:opacity-50 transition-all cursor-pointer"
              >
                {isStarting ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                <span>{isStarting ? 'Launching...' : 'Start Engine'}</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
