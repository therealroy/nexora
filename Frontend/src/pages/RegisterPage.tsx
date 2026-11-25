import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Bot,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  Phone,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Briefcase,
  Cpu,
  Compass,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { extractErrorMessage, apiClient } from '../api/apiClient';
import { swalCustom } from '../utils/sweetAlert';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { branding } = useBranding();
  const { isAuthenticated, loading: authLoading, register, googleLogin } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [googleClientId, setGoogleClientId] = useState<string>(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');

  // Fetch Google Client ID from backend if not set in frontend .env
  useEffect(() => {
    if (!googleClientId) {
      apiClient.get('/api/v1/auth/google-client-id')
        .then((res: any) => {
          if (res.data?.clientId) {
            setGoogleClientId(res.data.clientId);
          }
        })
        .catch(() => {});
    }
  }, [googleClientId]);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Google OAuth 2.0 trigger
  const handleGoogleSignUp = () => {
    setErrorMsg('');

    if (!googleClientId || googleClientId.includes('your-google-client-id')) {
      swalCustom.fire({
        title: 'Google OAuth Setup',
        html: `
          <div class="text-left space-y-3 text-xs sm:text-sm text-slate-600">
            <p>Google OAuth requires a Client ID in <code class="bg-slate-100 text-[#0A66C2] px-1 py-0.5 rounded font-mono text-xs">frontend/.env</code>.</p>
            <p>You can create your account directly using the form below with your name, email, and password.</p>
          </div>
        `,
        icon: 'info',
        confirmButtonText: 'Understood',
      });
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setErrorMsg('Google Identity Services library is still loading. Please try again in a few seconds.');
      return;
    }

    try {
      setGoogleLoading(true);
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'openid email profile',
        prompt: 'select_account',
        callback: async (tokenResponse) => {
          if (tokenResponse.error) {
            setGoogleLoading(false);
            if (tokenResponse.error !== 'popup_closed_by_user') {
              setErrorMsg(`Google Sign-In error: ${tokenResponse.error_description || tokenResponse.error}`);
            }
            return;
          }

          if (tokenResponse.access_token) {
            try {
              await googleLogin({ AccessToken: tokenResponse.access_token });
              navigate('/dashboard', { replace: true });
            } catch (err: any) {
              setErrorMsg(extractErrorMessage(err));
            } finally {
              setGoogleLoading(false);
            }
          } else {
            setGoogleLoading(false);
            setErrorMsg('No access token received from Google.');
          }
        },
        error_callback: (err) => {
          setGoogleLoading(false);
          setErrorMsg('Failed to open Google login popup. Please verify popup blocker settings.');
          console.error('Google OAuth popup error:', err);
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err: any) {
      setGoogleLoading(false);
      setErrorMsg(err?.message || 'Failed to initiate Google authentication.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName || !email || !password) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      await register({
        FULL_NAME: fullName,
        EMAIL: email,
        PASSWORD: password,
        PHONE: phone || undefined,
      });
      navigate('/dashboard');
    } catch (err: any) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#F3F6F8] text-slate-900 select-none antialiased">
      {/* Clean Corporate Top Navbar */}
      <header className="w-full bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-12 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-2.5 group">
            {branding.logoUrl ? (
              <img src={branding.logoUrl} alt={branding.siteName} className="h-9 max-w-[120px] object-contain shrink-0" />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0A66C2] text-white shadow-2xs group-hover:bg-[#004182] transition-colors">
                <Bot className="h-5 w-5" />
              </div>
            )}
            <div className="flex flex-col">
              <span className="font-extrabold text-slate-900 text-lg tracking-tight leading-none">
                {branding.siteName}
              </span>
            </div>
          </Link>

          <div className="hidden sm:flex items-center space-x-4 text-xs font-semibold text-slate-600">
            <span className="flex items-center space-x-1.5 text-slate-500">
              <Compass className="w-3.5 h-3.5 text-[#0A66C2]" />
              <span>Multi-Platform Aggregator</span>
            </span>
            <span className="h-3 w-px bg-slate-300" />
            <Link to="/login" className="text-[#0A66C2] hover:text-[#004182] hover:underline font-bold">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* Main Two-Column Layout */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-12 py-8 lg:py-12 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center w-full">
          
          {/* ========================================================================= */}
          {/* LEFT SECTION (55% on desktop: branding, headline & corporate illustration) */}
          {/* ========================================================================= */}
          <section className="lg:col-span-7 flex flex-col justify-center space-y-6">
            {/* Subtle Pill */}
            <div className="inline-flex items-center space-x-2 bg-blue-50/80 border border-blue-200/70 text-[#0A66C2] px-3.5 py-1.5 rounded-full text-xs font-bold w-fit shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#0A66C2]" />
              <span>AI-Powered Career & Recruitment Automation</span>
            </div>

            {/* Main Headline */}
            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black tracking-tight text-[#191919] leading-[1.15]">
                Your Next Career Move Starts Here.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl font-normal">
                Discover opportunities, optimize your resume, and automate your job applications with AI.
              </p>
            </div>

            {/* Modern Corporate Recruitment & AI Automation Illustration Card */}
            <div className="pt-2 hidden sm:block">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs relative overflow-hidden">
                {/* Header of mock card */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-[#0A66C2]">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">Unified Job Discovery Engine</div>
                      <div className="text-[11px] text-slate-500">Multi-source automated job discovery</div>
                    </div>
                  </div>
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Real-Time Sync</span>
                  </span>
                </div>

                {/* AI Matching Feature Showcase */}
                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3 flex items-center justify-between mt-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0A66C2] text-white flex items-center justify-center shadow-2xs shrink-0">
                      <Cpu className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                        <span>AI ATS Compatibility Matching</span>
                        <span className="text-[10px] px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded font-semibold font-mono">
                          92% Score
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Automated keyword ranking, tailoring & 1-Click Smart Apply workflow.
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0A66C2] flex items-center space-x-1 shrink-0">
                    <span>Verified</span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0A66C2]" />
                  </span>
                </div>
              </div>
            </div>

            {/* Trust Metrics */}
            <div className="flex flex-wrap items-center gap-6 pt-1 text-slate-600 text-xs font-semibold">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#0A66C2]" />
                <span>Zero Duplicate Submissions</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#0A66C2]" />
                <span>Original Source Redirection</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#0A66C2]" />
                <span>Strict User Authorization</span>
              </div>
            </div>
          </section>

          {/* ========================================================================= */}
          {/* RIGHT SECTION (45% on desktop: clean white professional register card)    */}
          {/* ========================================================================= */}
          <section className="lg:col-span-5 w-full">
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm p-6 sm:p-8">
              {/* Card Header */}
              <div className="mb-5">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  Join {branding.siteName}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Make the most of your professional career journey.
                </p>
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-600 flex items-start gap-2 shadow-2xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
                  <div className="flex-1">{errorMsg}</div>
                </div>
              )}

              {/* Social Login Button */}
              <div className="mb-4">
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={googleLoading || loading}
                  className="w-full flex items-center justify-center gap-3 rounded-full border border-slate-300/90 bg-white py-2.5 px-4 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-400 active:bg-slate-100 transition-all cursor-pointer disabled:opacity-60"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{googleLoading ? 'Connecting...' : 'Continue with Google'}</span>
                </button>
              </div>

              {/* Divider */}
              <div className="relative my-4 flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="absolute bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  or
                </span>
              </div>

              {/* Registration Form */}
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Full Name & Phone in grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <User className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Alex Johnson"
                        className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone (Optional)
                    </label>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <Phone className="h-4 w-4 text-slate-400" />
                      </div>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
                      />
                    </div>
                  </div>
                </div>

                {/* Email Field */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <Mail className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password (6+ characters) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-10 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#0A66C2] focus:outline-none focus:ring-1 focus:ring-[#0A66C2]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Terms Disclaimer */}
                <div className="text-[11px] text-slate-500 leading-normal pt-1">
                  By clicking Agree & Join, you agree to NEXORA AI's{' '}
                  <span className="text-[#0A66C2] font-semibold hover:underline cursor-pointer">User Agreement</span>,{' '}
                  <span className="text-[#0A66C2] font-semibold hover:underline cursor-pointer">Privacy Policy</span>, and{' '}
                  <span className="text-[#0A66C2] font-semibold hover:underline cursor-pointer">Cookie Policy</span>.
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || googleLoading}
                  className="w-full rounded-full py-2.5 px-4 text-xs sm:text-sm font-bold text-white shadow-2xs transition-all cursor-pointer bg-[#0A66C2] hover:bg-[#004182] active:bg-[#003366] disabled:opacity-60 mt-1"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Creating account...
                    </span>
                  ) : (
                    'Agree & Join'
                  )}
                </button>
              </form>

              {/* Already on Site */}
              <div className="pt-4 mt-4 border-t border-slate-100 text-center text-xs text-slate-600">
                <span>Already on {branding.siteName}? </span>
                <Link
                  to="/login"
                  className="font-bold text-[#0A66C2] hover:text-[#004182] hover:underline"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* Clean Corporate Footer */}
      <footer className="w-full bg-white border-t border-slate-200/80 px-4 sm:px-6 lg:px-12 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span className="font-bold text-slate-800">{branding.siteName}</span>
            <span>© {new Date().getFullYear()}</span>
            <span>•</span>
            <span>Created by <strong className="text-slate-800 font-semibold">NEXORA AI and team</strong></span>
          </div>

          <div className="flex items-center space-x-4">
            <a
              href={`mailto:${branding.supportEmail || 'support@nexora-ai.com'}`}
              title="Contact NEXORA AI Support"
              className="hover:text-[#0A66C2] transition-colors"
            >
              Support
            </a>
            <a
              href="https://www.linkedin.com/in/subrata-roy4"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#0A66C2] transition-colors font-medium"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default RegisterPage;
