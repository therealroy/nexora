import React from 'react';

export const GithubIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      clipRule="evenodd"
    />
  </svg>
);

// 1. All Categories - Vibrant multi-color app grid
export const AllCategoriesLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="3" width="9" height="9" rx="2.5" fill="url(#all_grad_1)" />
    <rect x="13" y="3" width="9" height="9" rx="2.5" fill="url(#all_grad_2)" />
    <rect x="2" y="14" width="9" height="9" rx="2.5" fill="url(#all_grad_3)" />
    <rect x="13" y="14" width="9" height="9" rx="2.5" fill="url(#all_grad_4)" />
    <path d="M5 7.5H8M6.5 6V9" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="17.5" cy="7.5" r="1.5" fill="#ffffff" />
    <path d="M4.5 18.5L8.5 18.5" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M15.5 17L17.5 19L20 16" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    <defs>
      <linearGradient id="all_grad_1" x1="2" y1="3" x2="11" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#3B82F6" />
        <stop offset="1" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id="all_grad_2" x1="13" y1="3" x2="22" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06B6D4" />
        <stop offset="1" stopColor="#0E7490" />
      </linearGradient>
      <linearGradient id="all_grad_3" x1="2" y1="14" x2="11" y2="23" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F59E0B" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="all_grad_4" x1="13" y1="14" x2="22" y2="23" gradientUnits="userSpaceOnUse">
        <stop stopColor="#10B981" />
        <stop offset="1" stopColor="#047857" />
      </linearGradient>
    </defs>
  </svg>
);

// 2. School & Science Projects - Vibrant Emerald & Amber Atom / Flask
export const SchoolScienceLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)" stroke="#06B6D4" strokeWidth="1.4" opacity="0.85" />
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)" stroke="#F59E0B" strokeWidth="1.4" opacity="0.85" />
    <path d="M10 4.5H14M11 4.5V7.5L8 14.5C7.3 16 8.3 17.5 10 17.5H14C15.7 17.5 16.7 16 16 14.5L13 7.5V4.5" stroke="#047857" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8.8 14L8 15.6C7.5 16.5 8.1 17.5 9.1 17.5H14.9C15.9 17.5 16.5 16.5 16 15.6L15.2 14C14.3 14.4 13.2 14.1 12 14.4C10.8 14.7 9.7 14.3 8.8 14Z" fill="url(#sci_fluid)" />
    <circle cx="10.8" cy="12" r="0.9" fill="#34D399" />
    <circle cx="13.2" cy="10" r="0.8" fill="#FBBF24" />
    <circle cx="12" cy="12" r="1.3" fill="#10B981" />
    <defs>
      <linearGradient id="sci_fluid" x1="8" y1="14" x2="16" y2="18" gradientUnits="userSpaceOnUse">
        <stop stopColor="#10B981" />
        <stop offset="1" stopColor="#059669" />
      </linearGradient>
    </defs>
  </svg>
);

// 3. College & University Projects - Royal Indigo & Golden Mortarboard
export const CollegeUniversityLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 3.5L2 8.5L12 13.5L22 8.5L12 3.5Z" fill="url(#grad_mortar_top)" stroke="#312E81" strokeWidth="0.8" />
    <path d="M6 10.5V15C6 17.4 8.7 19.5 12 19.5C15.3 19.5 18 17.4 18 15V10.5L12 13.5L6 10.5Z" fill="url(#grad_mortar_base)" />
    <circle cx="12" cy="8.5" r="1.2" fill="#F59E0B" />
    <path d="M12 8.5L20 11.5V16.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M18.8 16.5H21.2L20.8 19.5H19.2L18.8 16.5Z" fill="#F59E0B" />
    <rect x="3" y="16.5" width="8" height="3" rx="1.5" fill="#FEF3C7" stroke="#D97706" strokeWidth="0.8" />
    <rect x="6.2" y="16" width="1.6" height="4" rx="0.5" fill="#EF4444" />
    <defs>
      <linearGradient id="grad_mortar_top" x1="2" y1="3.5" x2="22" y2="13.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#6366F1" />
        <stop offset="1" stopColor="#4338CA" />
      </linearGradient>
      <linearGradient id="grad_mortar_base" x1="6" y1="10.5" x2="18" y2="19.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4F46E5" />
        <stop offset="1" stopColor="#312E81" />
      </linearGradient>
    </defs>
  </svg>
);

// 4. Engineering & Tech / B.Tech Projects - Dark Slate Console with Cyan, Purple & Orange Code
export const EngineeringTechLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="3.5" width="20" height="17" rx="3.5" fill="url(#eng_window_bg)" stroke="#334155" strokeWidth="0.8" />
    <circle cx="5.5" cy="7" r="1.1" fill="#EF4444" />
    <circle cx="8.5" cy="7" r="1.1" fill="#F59E0B" />
    <circle cx="11.5" cy="7" r="1.1" fill="#10B981" />
    <path d="M7.5 11.5L4.8 14.2L7.5 16.8" stroke="#06B6D4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12.8 10.5L10.5 18" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" />
    <path d="M16.5 11.5L19.2 14.2L16.5 16.8" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <defs>
      <linearGradient id="eng_window_bg" x1="2" y1="3.5" x2="22" y2="20.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0F172A" />
        <stop offset="1" stopColor="#1E293B" />
      </linearGradient>
    </defs>
  </svg>
);

// 5. Final Year Projects - Golden Trophy with Radiant Highlights & Ruby Ribbons
export const FinalYearAwardLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M6 4.5H18V10C18 13.3 15.3 16 12 16C8.7 16 6 13.3 6 10V4.5Z" fill="url(#award_gold)" stroke="#D97706" strokeWidth="0.8" />
    <path d="M6 6.5H4C2.9 6.5 2 7.4 2 8.5V9.5C2 11 3.1 12.2 4.6 12.4H6" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M18 6.5H20C21.1 6.5 22 7.4 22 8.5V9.5C22 11 20.9 12.2 19.4 12.4H18" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M12 16V19" stroke="#D97706" strokeWidth="2.6" strokeLinecap="round" />
    <rect x="7" y="19" width="10" height="3" rx="1.5" fill="url(#award_base)" stroke="#92400E" strokeWidth="0.6" />
    <path d="M12 7.5L12.8 9.1L14.6 9.3L13.2 10.5L13.7 12.3L12 11.3L10.3 12.3L10.8 10.5L9.4 9.3L11.2 9.1L12 7.5Z" fill="#FFFFFF" />
    <path d="M9 22L7.2 24M15 22L16.8 24" stroke="#EF4444" strokeWidth="1.6" strokeLinecap="round" />
    <defs>
      <linearGradient id="award_gold" x1="6" y1="4.5" x2="18" y2="16" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="0.45" stopColor="#F59E0B" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="award_base" x1="7" y1="19" x2="17" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#B45309" />
        <stop offset="1" stopColor="#78350F" />
      </linearGradient>
    </defs>
  </svg>
);

// Fallback / Custom Category - 3D Gradient Cubes
export const DefaultCategoryLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2.5L20 7.2V16.8L12 21.5L4 16.8V7.2L12 2.5Z" fill="url(#cube_top)" stroke="#4338CA" strokeWidth="0.8" />
    <path d="M12 12V21.5L20 16.8V7.2L12 12Z" fill="url(#cube_right)" />
    <path d="M12 12V21.5L4 16.8V7.2L12 12Z" fill="url(#cube_left)" />
    <defs>
      <linearGradient id="cube_top" x1="4" y1="2.5" x2="20" y2="12" gradientUnits="userSpaceOnUse">
        <stop stopColor="#818CF8" />
        <stop offset="1" stopColor="#6366F1" />
      </linearGradient>
      <linearGradient id="cube_right" x1="12" y1="7.2" x2="20" y2="21.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#4F46E5" />
        <stop offset="1" stopColor="#3730A3" />
      </linearGradient>
      <linearGradient id="cube_left" x1="4" y1="7.2" x2="12" y2="21.5" gradientUnits="userSpaceOnUse">
        <stop stopColor="#06B6D4" />
        <stop offset="1" stopColor="#0891B2" />
      </linearGradient>
    </defs>
  </svg>
);
