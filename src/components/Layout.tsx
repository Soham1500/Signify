import {
  BarChart3,
  BookOpen,
  Camera,
  Flame,
  Hand,
  Home,
  Info,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { getLevelInfo } from '../store/progress';
import type { UserProgressState } from '../types/sign';

export type NavRoute =
  | 'dashboard'
  | 'learn'
  | 'practice'
  | 'recognize'
  | 'quiz'
  | 'progress'
  | 'about';

interface LayoutProps {
  route: NavRoute;
  onNavigate: (route: NavRoute) => void;
  progress: UserProgressState;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavRoute; label: string; icon: typeof Home }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'learn', label: 'Lessons', icon: BookOpen },
  { id: 'recognize', label: 'Free Sign', icon: Camera },
  { id: 'quiz', label: 'Challenge', icon: Trophy },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
  { id: 'about', label: 'About', icon: Info },
];

export function Layout({ route, onNavigate, progress, children }: LayoutProps) {
  const levelInfo = getLevelInfo(progress.xp);
  const activeNav: NavRoute = route === 'practice' ? 'learn' : route;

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
              ASL AI Tutor
            </div>
          </div>
        </button>

        {/* Nav Links */}
        <nav className="mt-2 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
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
                {label}
              </button>
            );
          })}
        </nav>

        {/* Level & Streak Card */}
        <div className="m-3 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-teal-50/40 p-4">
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
          <p className="mt-1.5 text-[11px] text-slate-500">
            {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to next level
          </p>
        </div>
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
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 lg:ml-64 lg:pb-10">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200/80 bg-white/95 px-2 py-2 backdrop-blur lg:hidden">
        {NAV_ITEMS.slice(0, 5).map(({ id, label, icon: Icon }) => {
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
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
