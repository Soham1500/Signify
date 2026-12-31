import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Globe,
  Laptop,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { usePwaInstall, type PlatformKind } from '../store/pwa';

interface GetAppProps {
  compact?: boolean;
}

const ANDROID_APK_URL =
  (import.meta.env.VITE_ANDROID_APK_URL as string | undefined)?.trim() || '/downloads/signify.apk';
const IOS_APP_URL = (import.meta.env.VITE_IOS_APP_URL as string | undefined)?.trim() || '';

export function GetApp({ compact = false }: GetAppProps) {
  const { platform, isInstalled, canPrompt, triggerInstall } = usePwaInstall();
  const [selected, setSelected] = useState<PlatformKind>(platform);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleInstallClick = async () => {
    setFeedback(null);
    if (selected === 'ios' && IOS_APP_URL) {
      window.open(IOS_APP_URL, '_blank', 'noopener,noreferrer');
      return;
    }
    if (canPrompt) {
      const outcome = await triggerInstall();
      if (outcome === 'accepted') {
        setFeedback('Signify is installing to your device!');
      } else if (outcome === 'dismissed') {
        setFeedback('Install cancelled — you can install anytime from the steps below.');
      }
      return;
    }

    if (selected === 'ios') {
      setFeedback('On iPhone / iPad Safari: tap Share (↑) at the bottom, then choose "Add to Home Screen".');
    } else if (selected === 'android') {
      setFeedback('Open your browser menu (⋮) and tap "Install app" or "Add to Home screen" to install Signify.');
    } else {
      setFeedback('In Chrome or Edge, click the Install icon in the right side of the address bar to install Signify.');
    }
  };

  return (
    <div className={compact ? 'w-full' : 'mx-auto max-w-2xl space-y-6 animate-pop-in'}>
      {/* Dark Sleek "Get Signify" Card matching your mockup */}
      <section className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1424] text-white shadow-xl shadow-slate-950/20">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="font-display text-lg font-bold tracking-tight text-white">Signify</span>
          <span className="rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40">
            Free
          </span>
        </div>

        {/* Hero Center */}
        <div className="flex flex-col items-center px-6 pb-6 pt-4 text-center sm:px-8">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white shadow-lg shadow-black/30">
            <img
              src="/icons/icon-192.png"
              alt="Signify app icon"
              className="h-16 w-16 rounded-xl object-contain"
            />
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">
            Get Signify
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Your application. Available to everyone.
          </p>

          {/* Platform Switcher */}
          <div className="mt-5 grid w-full max-w-sm grid-cols-3 gap-1 rounded-xl bg-white/10 p-1">
            {(
              [
                { id: 'android', label: 'Android', icon: Smartphone },
                { id: 'ios', label: 'iOS', icon: Smartphone },
                { id: 'desktop', label: 'Desktop', icon: Laptop },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSelected(id);
                  setFeedback(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all ${
                  selected === id
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Primary Action Button */}
          {isInstalled ? (
            <div className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500/20 px-6 py-4 text-base font-bold text-emerald-300 ring-1 ring-emerald-500/40">
              <CheckCircle2 className="h-5 w-5" />
              Signify is already installed on this device!
            </div>
          ) : selected === 'android' ? (
            <>
              <a
                href={ANDROID_APK_URL}
                download="signify.apk"
                onClick={() =>
                  setFeedback(
                    'Downloading signify.apk — open the file when finished and tap Install.',
                  )
                }
                className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-6 py-4 text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition-all hover:bg-emerald-400 active:scale-[0.99]"
              >
                <Download className="h-5 w-5" />
                Download for Android (.apk)
              </a>

              <button
                type="button"
                onClick={handleInstallClick}
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-white/5 px-4 py-2.5 text-xs font-bold text-emerald-200 transition-colors hover:bg-white/10"
              >
                <Globe className="h-3.5 w-3.5" />
                Or install as Web App (no APK)
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleInstallClick}
              className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-emerald-500 px-6 py-4 text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition-all hover:bg-emerald-400 active:scale-[0.99]"
            >
              {selected === 'ios' && !IOS_APP_URL ? (
                <Share className="h-5 w-5" />
              ) : (
                <Download className="h-5 w-5" />
              )}
              {selected === 'ios'
                ? IOS_APP_URL
                  ? 'Open on iOS App Store'
                  : 'Install on iPhone / iPad (Safari)'
                : 'Install for Desktop (Windows / Mac)'}
            </button>
          )}

          <p className="mt-3 text-xs font-medium text-slate-400">
            Version 2.0 ·{' '}
            {selected === 'android'
              ? 'Android APK · 3.2 MB'
              : selected === 'ios'
                ? IOS_APP_URL
                  ? 'iOS App Store & Home Screen App'
                  : 'iPhone / iPad Home Screen App'
                : 'Windows / Mac / Linux App'}{' '}
            · Free
          </p>

          {feedback && (
            <div className="mt-3 w-full rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-xs font-medium text-emerald-100">
              {feedback}
            </div>
          )}
        </div>

        {/* Bottom "How to install" Panel */}
        <div className="border-t border-white/10 bg-[#050A14] px-6 py-5 sm:px-8">
          <h2 className="font-display text-base font-bold text-white">How to install</h2>

          {selected === 'android' && (
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Download the APK.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Open the downloaded file.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Allow installation from your browser if requested.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>
                  Tap <strong>Install</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5 pt-1 text-xs text-slate-400">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400/60" />
                <span>
                  Auto-updates from <strong>signify.ksoh0907.workers.dev</strong> and asks for camera permission once.
                </span>
              </li>
            </ul>
          )}

          {selected === 'ios' && (
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Open <strong>signify.ksoh0907.workers.dev</strong> in <strong>Safari</strong> on your iPhone or iPad.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Share className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Tap the <strong>Share</strong> button in Safari&apos;s toolbar.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Scroll down and tap <strong>Add to Home Screen</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Tap <strong>Add</strong> — Signify launches fullscreen from your home screen with its own icon!</span>
              </li>
            </ul>
          )}

          {selected === 'desktop' && (
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Open Signify in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong> on Windows, macOS, or Linux.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Click <strong>Install for Desktop</strong> above (or the install icon inside the right end of your address bar).</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>Confirm <strong>Install</strong> — Signify opens in its own dedicated app window and caches AI assets locally.</span>
              </li>
            </ul>
          )}
        </div>
      </section>

      {!compact && (
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <ShieldCheck className="h-5 w-5 text-teal-700" />
            <h3 className="mt-2 font-display text-sm font-bold text-slate-900">Direct &amp; Auto-Updating</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Signed Android APK plus HTTPS Web App for iOS/Desktop — loads the latest Signify updates automatically.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <Wifi className="h-5 w-5 text-teal-700" />
            <h3 className="mt-2 font-display text-sm font-bold text-slate-900">Offline AI Cache</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              MediaPipe WASM &amp; hand models cache locally on first visit for fast repeat launches.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <Sparkles className="h-5 w-5 text-teal-700" />
            <h3 className="mt-2 font-display text-sm font-bold text-slate-900">Same Account Sync</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Sign in with Supabase on phone and laptop to keep XP, streaks, and 500 sentences in sync.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
