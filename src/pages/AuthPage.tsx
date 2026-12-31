import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Hand,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { ContactForm } from '../components/ContactForm';
import { LegalModal, type LegalTab } from '../components/LegalModal';
import { SignIllustration } from '../components/SignIllustration';
import { GetApp } from './GetApp';
import type { AuthActionResult } from '../types/auth';

interface AuthPageProps {
  configured: boolean;
  totalUsers: number | null;
  googleEnabled?: boolean | null;
  onSignIn: (email: string, password: string) => Promise<AuthActionResult>;
  onSignUp: (fullName: string, email: string, password: string) => Promise<AuthActionResult>;
  onSignInWithGoogle: () => Promise<AuthActionResult>;
  onResetPassword: (email: string) => Promise<AuthActionResult>;
}

type AuthMode = 'signin' | 'signup' | 'forgot';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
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
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function AuthPage({
  configured,
  totalUsers,
  googleEnabled,
  onSignIn,
  onSignUp,
  onSignInWithGoogle,
  onResetPassword,
}: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalTab | null>(null);

  // Clear the Google button spinner if the user returns from Chrome without finishing OAuth
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setGoogleBusy(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const res = await onResetPassword(email);
      setSubmitting(false);
      if (!res.ok) setError(res.error ?? 'Could not send reset link.');
      else setNotice(res.message ?? 'Check your email for reset instructions.');
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (!agreedTerms) {
        setError('Please agree to the Terms & Conditions and Privacy Policy to create an account.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const res =
      mode === 'signup'
        ? await onSignUp(fullName, email, password)
        : await onSignIn(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Authentication failed. Please try again.');
    } else if (res.needsEmailConfirmation && res.message) {
      setNotice(res.message);
      setPassword('');
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setGoogleBusy(true);
    const res = await onSignInWithGoogle();
    if (!res.ok) {
      setGoogleBusy(false);
      setError(res.error ?? 'Google sign-in could not be started.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8F7] lg:grid lg:grid-cols-[1.08fr_1fr]">
      {/* Left Brand Showcase */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-teal-950 via-teal-900 to-emerald-800 p-10 text-white lg:flex xl:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur">
            <Hand className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-2xl font-bold tracking-tight">Signify</div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-200">
              AI-Powered ASL Tutor
            </div>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="relative my-auto py-8">
          {totalUsers !== null && (
            <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-teal-100 ring-1 ring-white/20 backdrop-blur">
              <Users className="h-3.5 w-3.5 text-teal-300" />
              {totalUsers.toLocaleString()} {totalUsers === 1 ? 'learner' : 'learners'} signed up on Signify
            </div>
          )}

          <h1 className="max-w-lg font-display text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
            Practice American Sign Language with live AI feedback
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-teal-100/85 xl:text-base">
            Create your free account to track mastered signs, sync XP and streaks across devices, and practice 66 ASL signs right in front of your webcam.
          </p>

          {/* Hand Trio Showcase */}
          <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
            {[
              { id: 'L', caption: 'Letter L' },
              { id: 'ILY', caption: 'I Love You' },
              { id: 'V', caption: 'Letter V' },
            ].map((item) => (
              <div
                key={item.id}
                className="flex flex-col items-center rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur"
              >
                <div className="flex h-24 w-20 items-center justify-center rounded-xl bg-white/95 p-1">
                  <SignIllustration signId={item.id} size="sm" className="h-22 w-18" />
                </div>
                <span className="mt-2 text-[11px] font-semibold text-teal-100">{item.caption}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Feature Pills */}
        <div className="relative flex flex-wrap gap-3 text-xs font-medium text-teal-100/90">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
            Webcam stays 100% on your device
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
            <Sparkles className="h-3.5 w-3.5 text-teal-300" />
            Cloud-synced XP &amp; streaks
          </span>
        </div>
      </section>

      {/* Right Auth Column */}
      <section className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
        {/* Mobile Header */}
        <div className="mb-6 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Hand className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight text-slate-900">
              Signify
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-700">
              AI-Powered ASL Tutor
            </div>
          </div>
        </div>

        <div className="w-full max-w-md space-y-4 animate-pop-in">
          {/* Setup Banner when Supabase env keys are not yet connected */}
          {!configured && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 shadow-sm">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                Connect Supabase to activate Sign Up &amp; Login
              </div>
              <ol className="mt-2 list-inside list-decimal space-y-1 text-amber-900/90">
                <li>
                  Create a free project at <strong>supabase.com</strong> and run{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    supabase/schema.sql
                  </code>{' '}
                  in its SQL Editor.
                </li>
                <li>
                  Copy{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    .env.example
                  </code>{' '}
                  to{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                    .env
                  </code>{' '}
                  and paste your <strong>Project URL</strong> &amp; <strong>anon key</strong>.
                </li>
                <li>Restart the dev server to enable live accounts &amp; the Admin Users view.</li>
              </ol>
            </div>
          )}

          {/* Main Auth Card */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            <div className="text-center">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {mode === 'signup'
                  ? 'Create your account'
                  : mode === 'signin'
                    ? 'Welcome back'
                    : 'Reset your password'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'signup'
                  ? 'Start mastering 66 ASL signs with real-time coaching.'
                  : mode === 'signin'
                    ? 'Sign in to continue your streak and synced progress.'
                    : 'Enter your email and we’ll send a reset link.'}
              </p>
            </div>

            {/* Segmented Mode Toggle */}
            {mode !== 'forgot' && (
              <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className={`rounded-lg py-2 text-xs font-bold transition-all ${
                    mode === 'signup'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className={`rounded-lg py-2 text-xs font-bold transition-all ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  Sign In
                </button>
              </div>
            )}

            {/* Google OAuth */}
            {mode !== 'forgot' && (
              <>
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={!configured || googleBusy || submitting}
                  className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {googleBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                  ) : (
                    <GoogleIcon />
                  )}
                  Continue with Google
                </button>
                {configured && googleEnabled === false && (
                  <p className="mt-1.5 text-center text-[11px] text-slate-400">
                    Google OAuth isn&apos;t enabled in Supabase yet — use email below or enable it in Dashboard.
                  </p>
                )}
                <p className="mt-2 text-center text-[11px] text-slate-400">
                  By continuing with Google, you agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('terms')}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Terms
                  </button>{' '}
                  &amp;{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal('privacy')}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    Privacy Policy
                  </button>
                  .
                </p>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    or with email
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              </>
            )}

            {/* Alerts */}
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <span>{error}</span>
              </div>
            )}
            {notice && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{notice}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className={`space-y-4 ${mode === 'forgot' ? 'mt-5' : ''}`}>
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Johnson"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Password
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-800"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'signup' && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-snug text-slate-600 ring-1 ring-slate-200/80">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => {
                      setAgreedTerms(e.target.checked);
                      if (e.target.checked && error?.includes('Terms')) setError(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-teal-700"
                  />
                  <span>
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalModal('terms');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Terms &amp; Conditions
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setLegalModal('privacy');
                      }}
                      className="font-semibold text-teal-700 hover:underline"
                    >
                      Privacy Policy
                    </button>
                    , and acknowledge that Signify is <strong>not responsible</strong> if any sign, translation, or AI score is incorrect.
                  </span>
                </label>
              )}

              <button
                type="submit"
                disabled={!configured || submitting || googleBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'signup'
                  ? 'Create Free Account'
                  : mode === 'signin'
                    ? 'Sign In'
                    : 'Send Reset Link'}
              </button>
            </form>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="mt-4 w-full text-center text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                Back to Sign In
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDownloadModal(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm font-bold text-emerald-900 shadow-xs transition-colors hover:bg-emerald-100"
          >
            <Download className="h-4 w-4 text-emerald-700" />
            Get Signify App — Android, iOS &amp; Desktop
            <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
              Free
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setShowContactModal(true)}
              className="inline-flex items-center gap-1.5 font-semibold text-teal-700 underline-offset-2 hover:text-teal-800 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              Contact Us
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="font-semibold text-slate-600 underline-offset-2 hover:text-teal-700 hover:underline"
            >
              Terms &amp; Privacy
            </button>
          </div>

          <p className="text-center text-xs text-slate-400">
            Powered by Supabase Auth &amp; Postgres • Camera video never leaves your browser
          </p>
        </div>
      </section>

      {showDownloadModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Download Signify App"
          onClick={() => setShowDownloadModal(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                aria-label="Close download dialog"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur hover:bg-white/25"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
            <GetApp compact={true} />
          </div>
        </div>
      )}

      {showContactModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Contact Signify"
          onClick={() => setShowContactModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">Contact Us</h2>
                <p className="text-xs text-slate-500">
                  Questions, login trouble, or feedback? Send a message anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowContactModal(false)}
                aria-label="Close contact dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ContactForm compact={true} defaultEmail={email} defaultName={fullName} />
          </div>
        </div>
      )}

      <LegalModal
        open={legalModal !== null}
        initialTab={legalModal ?? 'terms'}
        onClose={() => setLegalModal(null)}
      />
    </div>
  );
}
