import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AppRoute } from '../types';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
  onToast: (msg: string) => void;
}

type AuthMode = 'login' | 'signup' | 'reset';

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate, onToast }) => {
  const {
    user,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F5F5F5]">You are signed in</h1>
        <p className="text-sm text-[#A1A1AA]">
          Your anonymous HUDDLE identity is active and ready.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-4 py-2 rounded-lg bg-[#FF5722] text-white text-sm font-semibold"
          >
            Go to Feed
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'profile' })}
            className="px-4 py-2 rounded-lg border border-[#303035] bg-[#171719] text-sm font-medium text-[#F5F5F5]"
          >
            View My Activity
          </button>
        </div>
      </div>
    );
  }

  const handleGoogleLogin = async () => {
    setLocalError(null);
    setBusy(true);
    const ok = await signInWithGoogle();
    setBusy(false);
    if (ok) {
      onToast('Signed in anonymously to HUDDLE.');
      onNavigate({ name: 'home' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (mode === 'signup' && password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    setBusy(true);
    let ok = false;
    if (mode === 'login') {
      ok = await signInWithEmail(email, password);
      if (ok) {
        onToast('Welcome back to HUDDLE.');
        onNavigate({ name: 'home' });
      }
    } else if (mode === 'signup') {
      ok = await signUpWithEmail(email, password);
      if (ok) {
        onToast('Anonymous student account created.');
        onNavigate({ name: 'home' });
      }
    } else {
      ok = await sendPasswordReset(email);
      if (ok) {
        onToast('Password reset link sent to your email.');
        setMode('login');
      }
    }
    setBusy(false);
  };

  const activeError = localError || authError;

  return (
    <div className="max-w-md mx-auto space-y-4">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Public Feed</span>
      </button>

      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-6 space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-[#F5F5F5]">
            {mode === 'login'
              ? 'Sign in to HUDDLE'
              : mode === 'signup'
              ? 'Create Anonymous Account'
              : 'Reset Your Password'}
          </h1>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Your email is strictly private for login and recovery. Other students only see a generated cartoon avatar and handle.
          </p>
        </div>

        {/* Google Auth (Configured by ProvisionFirebase) */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={busy}
          className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#F5F5F5] hover:bg-white text-[#0D0D0F] text-sm font-semibold transition-colors disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3 text-[11px] text-[#A1A1AA]">
          <div className="flex-1 h-px bg-[#303035]" />
          <span>or use email</span>
          <div className="flex-1 h-px bg-[#303035]" />
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#171719] border border-[#303035]">
          {(['login', 'signup', 'reset'] as AuthMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setLocalError(null);
                clearAuthError();
              }}
              className={`py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                mode === m
                  ? 'bg-[#FF5722] text-white'
                  : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
              }`}
            >
              {m === 'reset' ? 'Recovery' : m === 'signup' ? 'Sign Up' : 'Login'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#F5F5F5]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#303035] bg-[#171719] text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-pass" className="block text-xs font-semibold text-[#F5F5F5]">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#303035] bg-[#171719] text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-confirm" className="block text-xs font-semibold text-[#F5F5F5]">
                Confirm Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#303035] bg-[#171719] text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeError && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300 leading-relaxed">
              {activeError}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
              ? 'Login'
              : mode === 'signup'
              ? 'Create Anonymous Account'
              : 'Send Recovery Email'}
          </button>
        </form>

        <div className="flex items-start gap-2 pt-2 border-t border-[#303035] text-[11px] text-[#A1A1AA]">
          <ShieldCheck className="w-4 h-4 text-[#FF5722] shrink-0 mt-0.5" />
          <span>
            Automatic anonymous handle & cartoon avatar assigned immediately upon first sign-in.
          </span>
        </div>
      </div>
    </div>
  );
};
