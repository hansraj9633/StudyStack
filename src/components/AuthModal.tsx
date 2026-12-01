import React, { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthenticated }) => {
  const {
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    enterDemoWorkspace,
    authError,
    clearAuthError,
  } = useWorkspace();

  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleGoogle = async () => {
    setBusy(true);
    setStatusMessage(null);
    const ok = await signInWithGoogle();
    setBusy(false);
    if (ok) {
      onClose();
      onAuthenticated();
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMessage(null);
    clearAuthError();

    if (mode === 'reset') {
      const res = await sendPasswordReset(email);
      setStatusMessage(res.message);
      setBusy(false);
      return;
    }

    const ok =
      mode === 'login'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(name, email, password);

    setBusy(false);
    if (ok) {
      onClose();
      onAuthenticated();
    }
  };

  const handleDemo = () => {
    enterDemoWorkspace();
    onClose();
    onAuthenticated();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
              {mode === 'login'
                ? 'Sign in to StudyStack'
                : mode === 'signup'
                  ? 'Create your Study Account'
                  : 'Reset Password'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#91A0B2] mt-0.5">
              Sync courses, notes, and timestamps across web and mobile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-[#91A0B2] dark:hover:text-[#F0F5F7]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => void handleGoogle()}
          className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#172231] py-2.5 px-4 text-sm font-medium text-slate-900 dark:text-[#F0F5F7] hover:bg-slate-100 dark:hover:bg-[#1e2c3f] transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-[#253241]" />
          <span className="text-xs text-slate-400 dark:text-[#91A0B2]">or email</span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-[#253241]" />
        </div>

        <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-[#F0F5F7] mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-50 dark:bg-[#070D15] px-3 py-2 text-sm text-slate-900 dark:text-[#F0F5F7] focus:outline-none focus:border-emerald-600 dark:focus:border-[#50E79A]"
              />
            </div>
          )}

          {authError && (
            <p role="alert" className="text-xs text-rose-500 leading-relaxed">
              {authError}
            </p>
          )}
          {statusMessage && (
            <p className="text-xs text-emerald-700 dark:text-[#50E79A]">
              {statusMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#50E79A] py-2.5 text-sm font-semibold text-[#070D15] hover:bg-[#35D9B9] disabled:opacity-60 transition-colors"
          >
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#91A0B2]">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('signup')} className="hover:text-slate-900 dark:hover:text-[#F0F5F7]">
                Need an account? Sign up
              </button>
              <button type="button" onClick={() => setMode('reset')} className="hover:text-slate-900 dark:hover:text-[#F0F5F7]">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="hover:text-slate-900 dark:hover:text-[#F0F5F7]">
              Back to Sign In
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-[#253241]">
          <button
            type="button"
            onClick={handleDemo}
            className="w-full flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-emerald-700 dark:text-[#50E79A] hover:bg-emerald-50 dark:hover:bg-[#172231] transition-colors"
          >
            <span>Explore Interactive Local Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
