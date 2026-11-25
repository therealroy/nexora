import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import { Shield, Eye, EyeOff, AlertCircle, CheckCircle2, ArrowLeft, ArrowRight, KeyRound, Mail, Lock } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { adminApi } from '../api/adminApi';

type AuthMode = 'login' | 'forgot' | 'reset';

export const AdminLoginPage: React.FC = () => {
  const { branding } = useBranding();
  const [searchParams, setSearchParams] = useSearchParams();

  // Mode state: 'login' | 'forgot' | 'reset'
  const [mode, setMode] = useState<AuthMode>('login');

  // Login form state
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@123456');
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password form state
  const [forgotEmail, setForgotEmail] = useState('admin');

  // Reset password form state
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status state
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { adminLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/admin';

  // Read URL query parameters to auto-populate mode, token, and email if provided
  useEffect(() => {
    const urlMode = searchParams.get('mode') as AuthMode;
    const urlToken = searchParams.get('token');
    const urlEmail = searchParams.get('email');

    if (location.pathname.includes('/admin/forgot-password')) {
      setMode('forgot');
    } else if (location.pathname.includes('/admin/reset-password') || urlMode === 'reset' || urlToken) {
      setMode('reset');
      if (urlToken) setResetToken(urlToken);
      if (urlEmail) setResetEmail(urlEmail);
    }
  }, [searchParams, location.pathname]);

  // Handle Login submission
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please provide both username and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      // Support 'admin' shorthand or full email
      const emailPayload = username.trim().toLowerCase() === 'admin' ? 'admin@example.com' : username.trim();
      await adminLogin({ EMAIL: emailPayload, PASSWORD: password });
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Admin authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password submission
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setError('Please enter your admin email or username.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);

      const targetIdentifier = forgotEmail.trim().toLowerCase() === 'admin' ? 'admin@example.com' : forgotEmail.trim();
      const res = await adminApi.forgotPassword({ email: targetIdentifier });

      setResetEmail(targetIdentifier);

      // If backend returned token (dev convenience), auto-populate it
      if (res?.data?.token) {
        setResetToken(res.data.token);
      }

      setSuccessMessage(res?.message || 'Password reset instructions have been dispatched to your email.');
      // Transition to reset mode after a brief moment
      setMode('reset');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to process forgot password request.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Reset Password submission
  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setError('Please provide your admin email or username.');
      return;
    }
    if (!resetToken.trim()) {
      setError('Please provide the password reset token.');
      return;
    }
    if (!newPassword) {
      setError('New password is required.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation password do not match.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);

      const targetIdentifier = resetEmail.trim().toLowerCase() === 'admin' ? 'admin@example.com' : resetEmail.trim();
      const res = await adminApi.resetPassword({
        email: targetIdentifier,
        token: resetToken.trim(),
        newPassword,
        confirmPassword
      });

      setSuccessMessage(res?.message || 'Password reset successfully! You can now sign in.');
      setUsername(targetIdentifier);
      setPassword('');
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      // Switch back to login mode after successful reset
      setMode('login');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to reset password. Please verify token and retry.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setError(null);
    setSuccessMessage(null);
    if (newMode === 'forgot' && username) {
      setForgotEmail(username.trim());
    }
    if (newMode === 'reset' && !resetEmail && username) {
      setResetEmail(username.trim());
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 font-sans select-none antialiased">
      {/* ========================================================================= */}
      {/* LEFT HALF: Deep Dark Slate/Indigo Branding Column                         */}
      {/* ========================================================================= */}
      <div className="bg-slate-950 text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 relative overflow-hidden">
        {/* Ambient background glow effects */}
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 right-0 w-80 h-80 bg-indigo-600/15 rounded-full blur-3xl pointer-events-none" />

        {/* Top Brand Header */}
        <div className="relative z-10 flex items-center gap-3">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.siteName} className="h-10 max-w-[120px] object-contain shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/25 shrink-0">
              <Shield className="w-5 h-5 fill-white/20 text-white" />
            </div>
          )}
          <div className="flex flex-col">
            <span className="font-extrabold text-white text-base tracking-tight leading-none">
              {branding.siteName}
            </span>
            <span className="text-[10px] font-bold text-purple-400 tracking-wider uppercase mt-1">
              {branding.tagline}
            </span>
          </div>
        </div>

        {/* Middle Hero Block */}
        <div className="relative z-10 my-auto py-12 lg:py-16 max-w-xl">
          <div className="inline-block px-3.5 py-1 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[11px] font-bold tracking-wider uppercase mb-6">
            ADMIN PORTAL
          </div>
          
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-white leading-[1.15] tracking-tight mb-5">
            Welcome to {branding.siteName}<br />Admin Panel
          </h1>

          <p className="text-purple-200/90 text-sm sm:text-base font-medium leading-relaxed max-w-lg">
            Manage candidates, jobs, platforms, products, interview prep, support tickets, and operations from one central dashboard.
          </p>

          <div className="mt-8 flex items-center gap-3 text-xs text-purple-300/80">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <Shield className="w-3.5 h-3.5 text-purple-400" />
              <span>Identity 2FA Ready</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>TLS / AES Encryption</span>
            </div>
          </div>
        </div>

        {/* Bottom Left Footer */}
        <div className="relative z-10 text-slate-500 text-xs font-medium pt-6">
          © {new Date().getFullYear()} {branding.siteName} Platform. All rights reserved.
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT HALF: Clean White Form Column with Purple/Indigo Accents            */}
      {/* ========================================================================= */}
      <div className="bg-white text-slate-900 flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-y-auto">
        {/* Top Spacer */}
        <div className="hidden lg:block" />

        {/* Form Container Centered */}
        <div className="w-full max-w-md mx-auto my-auto py-6">
          {/* Purple Icon Card at top of Form */}
          <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center mb-6 shadow-2xs">
            {mode === 'login' ? (
              <Shield className="w-6 h-6" />
            ) : mode === 'forgot' ? (
              <Mail className="w-6 h-6" />
            ) : (
              <KeyRound className="w-6 h-6" />
            )}
          </div>

          {/* Form Titles */}
          <div className="mb-6">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {mode === 'login' && 'Sign in to Your Panel'}
              {mode === 'forgot' && 'Reset Admin Password'}
              {mode === 'reset' && 'Set New Password'}
            </h2>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mt-1">
              {branding.siteName} ADMIN SECURITY
            </p>
            {mode === 'forgot' && (
              <p className="text-xs text-slate-500 mt-2 font-normal leading-relaxed">
                Enter your administrator username or registered email address. We will generate a secure reset token and send instructions to your inbox.
              </p>
            )}
            {mode === 'reset' && (
              <p className="text-xs text-slate-500 mt-2 font-normal leading-relaxed">
                Paste the reset token received via email and specify your new account password below.
              </p>
            )}
          </div>

          {/* Success Banner */}
          {successMessage && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-start gap-2.5 shadow-2xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold flex items-start gap-2.5 shadow-2xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* ========================================================================= */}
          {/* MODE 1: LOGIN FORM                                                        */}
          {/* ========================================================================= */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Username or Email
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or admin@example.com"
                  required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-purple-600 hover:text-purple-700 hover:underline transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Default Credentials Helper */}
              <div className="pt-1 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Demo login: <strong className="text-slate-600 font-mono">admin</strong></span>
                <span>Pass: <strong className="text-slate-600 font-mono">Admin@123456</strong></span>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-purple-600/25 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Back to Homepage */}
              <div className="pt-4 text-left">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-600 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Homepage</span>
                </Link>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* MODE 2: FORGOT PASSWORD FORM                                              */}
          {/* ========================================================================= */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Admin Email or Username
                </label>
                <input
                  type="text"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="admin or admin@example.com"
                  required
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium"
                />
              </div>

              <div className="pt-1 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-purple-600 hover:text-purple-700 font-semibold cursor-pointer"
                >
                  Already have a reset token?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-purple-600/25 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Send Reset Instructions</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-4 text-left">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-600 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Sign In</span>
                </button>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* MODE 3: RESET PASSWORD FORM                                               */}
          {/* ========================================================================= */}
          {mode === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Admin Email or Username
                </label>
                <input
                  type="text"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="admin@example.com"
                  required
                  className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Reset Token
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] font-semibold text-purple-600 hover:text-purple-700 cursor-pointer"
                  >
                    Resend token
                  </button>
                </div>
                <textarea
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste the reset token from your email"
                  required
                  rows={2}
                  className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    required
                    className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all font-medium pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Password Match Checklist */}
              {newPassword && (
                <div className="text-[11px] space-y-1 pt-1">
                  <div className={`flex items-center gap-1.5 ${newPassword.length >= 6 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Minimum 6 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${confirmPassword && newPassword === confirmPassword ? 'text-emerald-600' : 'text-slate-400'}`}>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Passwords match</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-md shadow-purple-600/25 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Confirm & Reset Password</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="pt-4 text-left">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-purple-600 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Return to Sign In</span>
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Bottom Right Footer */}
        <div className="text-slate-400 text-xs font-medium pt-6">
          © {new Date().getFullYear()} {branding.siteName}. All rights reserved.
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;