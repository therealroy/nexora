import React, { useState, useEffect } from 'react';
import { Monitor, Laptop, Smartphone, X, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';

export const MobileViewNoticeModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { branding } = useBranding();

  useEffect(() => {
    // Check if user already dismissed the prompt in this session
    const isDismissed = sessionStorage.getItem('nexora_mobile_notice_dismissed');
    if (isDismissed) return;

    // Check if the current device is mobile or small screen
    const checkIsMobile = () => {
      const isMobileWidth = window.innerWidth < 768;
      const isMobileAgent = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
        navigator.userAgent
      );
      return isMobileWidth || isMobileAgent;
    };

    if (checkIsMobile()) {
      // Small timeout for smooth entry animation
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 600);
      return () => clearTimeout(timer);
    }

    // Optional listener if resized
    const handleResize = () => {
      if (checkIsMobile() && !sessionStorage.getItem('nexora_mobile_notice_dismissed')) {
        setIsOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDismiss = () => {
    sessionStorage.setItem('nexora_mobile_notice_dismissed', 'true');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-notice-title"
    >
      <div 
        className="relative w-full max-w-sm sm:max-w-md rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200 text-center animate-scaleUp overflow-hidden"
      >
        {/* Decorative Top Gradient Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-brand-600 via-purple-600 to-cyan-500" />

        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Dismiss notice"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Visual Icon Illustration */}
        <div className="relative mx-auto mb-4 flex items-center justify-center">
          <div className="flex items-center space-x-2 p-3.5 rounded-2xl bg-gradient-to-tr from-brand-50 to-purple-50 border border-brand-100 shadow-inner">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white shadow-md shadow-brand-500/20">
              <Laptop className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div className="p-2 rounded-lg bg-slate-100 text-slate-400 border border-slate-200">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200 mb-2.5 shadow-2xs">
          <Sparkles className="w-3 h-3 text-purple-600" />
          <span>Recommended Display</span>
        </div>

        {/* Heading */}
        <h2 
          id="mobile-notice-title" 
          className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug mb-2"
        >
          Use Desktop or Laptop for the Best Experience
        </h2>

        {/* Description */}
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
          <strong className="text-slate-900 font-bold">{branding.siteName}</strong> is designed with high-density AI automation workflows, side-by-side job dashboards, and career telemetry optimized for larger desktop and laptop screens.
        </p>

        {/* Feature Highlights */}
        <div className="bg-slate-50 rounded-2xl p-3 mb-5 border border-slate-100 text-left space-y-2">
          <div className="flex items-center space-x-2 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Full multi-column automation & telemetry view</span>
          </div>
          <div className="flex items-center space-x-2 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Side-by-side AI cover letter & resume builder</span>
          </div>
          <div className="flex items-center space-x-2 text-xs text-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Advanced filtering & job connector management</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleDismiss}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm transition-all shadow-md shadow-brand-500/20 active:scale-98 cursor-pointer"
        >
          Continue on Mobile Anyway
        </button>
      </div>
    </div>
  );
};

