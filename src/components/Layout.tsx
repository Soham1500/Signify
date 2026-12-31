import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Camera,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Flame,
  Hand,
  HelpCircle,
  Home,
  Info,
  Languages,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useSharedCamera } from '../store/camera';
import { getLevelInfo } from '../store/progress';
import type { UserProfile } from '../types/auth';
import type { UserProgressState } from '../types/sign';
import { LegalModal } from './LegalModal';

export type NavRoute =
  | 'dashboard'
  | 'learn'
  | 'practice'
  | 'sentences'
  | 'translate'
  | 'recognize'
  | 'quiz'
  | 'progress'
  | 'download'
  | 'contact'
  | 'admin'
  | 'about';

interface LayoutProps {
  route: NavRoute;
  onNavigate: (route: NavRoute) => void;
  progress: UserProgressState;
  profile: UserProfile | null;
  isAdmin: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  onOpenGuide: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

const BASE_NAV_ITEMS: { id: NavRoute; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'learn', label: 'Lessons', icon: BookOpen },
  { id: 'sentences', label: '500 Sentences', icon: FileText },
  { id: 'translate', label: 'Text to Sign', icon: Languages },
  { id: 'recognize', label: 'Free Sign', icon: Camera },
  { id: 'quiz', label: 'Challenge', icon: Trophy },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'download', label: 'Get App', icon: Download },
  { id: 'contact', label: 'Contact Us', icon: Mail },
  { id: 'about', label: 'About', icon: Info },
];

export function Layout({
  route,
  onNavigate,
  progress,
  profile,
  isAdmin,
  syncStatus,
  onOpenGuide,
  onSignOut,
  children,
}: LayoutProps) {
  const sharedCamera = useSharedCamera();
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const levelInfo = getLevelInfo(progress.xp);
  const activeNav: NavRoute = route === 'practice' ? 'learn' : route;
  const handleLogout = () => {
    sharedCamera.stopStream();
    onSignOut();
  };

  const navItems = isAdmin
    ? [
        ...BASE_NAV_ITEMS.slice(0, 9),
        { id: 'admin' as NavRoute, label: 'Users', icon: Shield },
        BASE_NAV_ITEMS[9],
      ]
    : BASE_NAV_ITEMS;

  const initials = (profile?.full_name || profile?.email || 'U').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200/80 lg:bg-white">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-3 px-6 py-5 text-left transition-opacity hover:opacity-90"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm shadow-teal-900/20">
            <Hand className="h-5 w-5" />
          </div>
          <div>
            <div className="font-display text-xl font-bold tracking-tight text-slate-900">
              Signify
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-teal-700">
              ASL AI Tutor • v2.0
            </div>
          </div>
        </button>

        {/* Nav Links */}
        <nav className="mt-1 flex-1 space-y-1 overflow-y-auto px-3 pb-2">
          {navItems.map(({ id, label, icon: Icon }) => {
            const isActive = activeNav === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-teal-50 text-teal-800 shadow-[inset_0_0_0_1px_rgba(13,148,136,0.18)]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${isActive ? 'text-teal-700' : 'text-slate-400'}`}
                />
                <span>
                {id === 'translate'
                  ? 'Translate'
                  : id === 'sentences'
                    ? 'Sentences'
                    : label}
              </span>
                {id === 'download' && (
                  <span className="ml-auto rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    Free
                  </span>
                )}
                {id === 'sentences' && (
                  <span className="ml-auto rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                    PDF
                  </span>
                )}
                {id === 'admin' && (
                  <span className="ml-auto rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                    Admin
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Level & Streak Card */}
        <div className="mx-3 mb-2 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-teal-50/40 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">
              <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
              {progress.streak}d streak
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
              <Sparkles className="h-3.5 w-3.5" />
              {progress.xp} XP
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <div className="text-xs font-bold text-slate-800">Level {levelInfo.level}</div>
            <div className="text-[11px] font-medium text-slate-500">{levelInfo.title}</div>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-500"
              style={{ width: `${Math.round(levelInfo.progress * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
            </span>
            {syncStatus !== 'idle' && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold">
                {syncStatus === 'offline' ? (
                  <CloudOff className="h-3 w-3 text-amber-500" />
                ) : (
                  <Cloud
                    className={`h-3 w-3 ${
                      syncStatus === 'syncing' ? 'animate-pulse text-teal-500' : 'text-emerald-500'
                    }`}
                  />
                )}
                {syncStatus === 'syncing'
                  ? 'Saving'
                  : syncStatus === 'offline'
                    ? 'Offline'
                    : 'Synced'}
              </span>
            )}
          </div>
        </div>

        {/* Account Footer */}
        {profile && (
          <div className="border-t border-slate-100 p-3">
            <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-slate-800">
                  {profile.full_name || 'Learner'}
                </div>
                <div className="truncate text-[10px] text-slate-400">{profile.email}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenGuide}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <HelpCircle className="h-3.5 w-3.5 text-teal-700" />
              How Signify Works
            </button>
            <button
              type="button"
              onClick={() => setLegalOpen(true)}
              className="mt-1.5 w-full text-center text-[10px] font-medium text-slate-400 transition-colors hover:text-teal-700 hover:underline"
            >
              Terms &amp; Privacy
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Hand className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            Signify
          </span>
        </button>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-200/70">
            <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-500" />
            {progress.streak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200/70">
            <Sparkles className="h-3.5 w-3.5" />
            {progress.xp} XP
          </span>
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-700"
            aria-label="How Signify Works"
            title="How Signify Works"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('download')}
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              activeNav === 'download'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
            }`}
            aria-label="Get Signify App"
            title="Get Signify App"
          >
            <Download className="h-4 w-4" />
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                activeNav === 'admin'
                  ? 'bg-teal-100 text-teal-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
              aria-label="Registered users"
            >
              <Shield className="h-4 w-4" />
            </button>
          )}
          {profile && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 lg:ml-64 lg:pb-10">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* One-time camera permission banner (asks once for the entire session) */}
          {route === 'dashboard' &&
            !bannerDismissed &&
            !sharedCamera.stream &&
            !sharedCamera.userStopped &&
            sharedCamera.permissionState !== 'denied' && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/90 px-4 py-3 text-xs text-teal-950 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <Camera className="h-4 w-4 shrink-0 text-teal-700" />
                  <span>
                    <strong>Enable camera once:</strong> Allow webcam access a single time and jump across every lesson, sentence, and quiz without being asked again.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={sharedCamera.requesting}
                    onClick={() => sharedCamera.ensureStream()}
                    className="rounded-xl bg-teal-700 px-3 py-1.5 font-bold text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {sharedCamera.requesting ? 'Requesting…' : 'Allow Camera Once'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerDismissed(true)}
                    aria-label="Dismiss camera prompt"
                    className="rounded-lg p-1 text-teal-700 hover:bg-teal-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

          {sharedCamera.stream && route === 'dashboard' && (
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Camera enabled once for all exercises
            </div>
          )}

          {children}

          {/* Mobile quick footer links for secondary pages */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-slate-200/70 pt-4 text-xs text-slate-500 lg:hidden">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="font-semibold hover:text-teal-700"
            >
              Challenge
            </button>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="font-semibold hover:text-teal-700"
            >
              Progress
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="font-semibold text-teal-700 hover:text-teal-800"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => setLegalOpen(true)}
              className="font-semibold hover:text-teal-700"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="font-semibold hover:text-teal-700"
            >
              About
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="font-semibold hover:text-teal-700"
            >
              Quick Guide
            </button>
          </div>
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200/80 bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
        {BASE_NAV_ITEMS.slice(0, 5).map(({ id, label, icon: Icon }) => {
          const isActive = activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[11px] font-medium transition-colors ${
                isActive ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>
                {id === 'translate'
                  ? 'Translate'
                  : id === 'sentences'
                    ? 'Sentences'
                    : label}
              </span>
            </button>
          );
        })}
      </nav>

      <LegalModal open={legalOpen} onClose={() => setLegalOpen(false)} />
    </div>
  );
}
