import {
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Download,
  FileText,
  Flame,
  Languages,
  Sparkles,
  Trophy,
  AlertTriangle,
} from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import { SignIllustration } from '../components/SignIllustration';
import { MODULES } from '../data/modules';
import { SIGN_MAP, SIGNS } from '../data/signs';
import { getLevelInfo, todayKey } from '../store/progress';
import type { UserProgressState } from '../types/sign';
import type { NavRoute } from '../components/Layout';

interface DashboardProps {
  progress: UserProgressState;
  onNavigate: (route: NavRoute) => void;
  onPracticeSign: (signId: string) => void;
  onSelectModuleFilter: (moduleId: string) => void;
}

export function Dashboard({
  progress,
  onNavigate,
  onPracticeSign,
  onSelectModuleFilter,
}: DashboardProps) {
  const totalSigns = SIGNS.length;
  const masteredCount = SIGNS.filter((s) => progress.signs[s.id]?.mastered).length;
  const today = todayKey();
  const todayXp = progress.dailyLog[today]?.xp ?? 0;
  const dailyGoalPct = Math.min(1, todayXp / Math.max(1, progress.settings.dailyGoalXp));
  const levelInfo = getLevelInfo(progress.xp);

  // Pick next unmastered sign to resume
  const nextSign = SIGNS.find((s) => !progress.signs[s.id]?.mastered) ?? SIGNS[0];

  // Signs that have been practiced with low average accuracy (< 78%) or unmastered attempts
  const difficultSigns = SIGNS.filter((s) => {
    const p = progress.signs[s.id];
    if (!p || p.attempts === 0) return false;
    const avg = p.totalScore / p.attempts;
    return !p.mastered || avg < 78;
  })
    .sort((a, b) => {
      const pa = progress.signs[a.id];
      const pb = progress.signs[b.id];
      return pa.totalScore / pa.attempts - pb.totalScore / pb.attempts;
    })
    .slice(0, 4);

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-teal-800/15 bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-800 p-6 text-white shadow-lg shadow-teal-950/10 sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-teal-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              Signify v2.0 • ASL • Real-time AI Feedback
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Learn ASL by signing right in front of your camera
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-teal-100/90 sm:text-base">
              Signify tracks 21 live hand landmarks locally in your browser, checks every finger against the target ASL sign, and coaches you until it clicks.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onPracticeSign(nextSign.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-teal-900 shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-teal-50"
              >
                {masteredCount === 0 ? 'Start with Letter A' : `Resume: ${nextSign.label}`}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('recognize')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                <Camera className="h-4 w-4" />
                Free Sign Check
              </button>
              <button
                type="button"
                onClick={() => onNavigate('translate')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                <Languages className="h-4 w-4" />
                Text to Sign
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quiz')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
              >
                <Trophy className="h-4 w-4" />
                Challenge Quiz
              </button>
              <button
                type="button"
                onClick={() => onNavigate('download')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 shadow-sm transition-colors hover:bg-emerald-400"
              >
                <Download className="h-4 w-4" />
                Get App (Android / iOS)
              </button>
            </div>
          </div>

          {/* Daily Goal Ring */}
          <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur md:flex-col md:text-center">
            <ProgressRing
              value={dailyGoalPct}
              size={84}
              strokeWidth={7}
              color="#5EEAD4"
              trackColor="rgba(255,255,255,0.2)"
            >
              <div className="text-center">
                <div className="font-display text-lg font-bold leading-none text-white">
                  {Math.round(dailyGoalPct * 100)}%
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-teal-100">goal</div>
              </div>
            </ProgressRing>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-teal-100">
                Daily XP Goal
              </div>
              <div className="mt-0.5 font-display text-lg font-bold text-white">
                {todayXp} / {progress.settings.dailyGoalXp} XP
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick KPI Row */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Signs Mastered</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900">
            {masteredCount}
            <span className="ml-1 text-sm font-medium text-slate-400">/ {totalSigns}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.round((masteredCount / totalSigns) * 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900">
            {progress.streak}
            <span className="ml-1 text-sm font-medium text-slate-400">days</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">Best: {progress.bestStreak} days</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total XP</span>
            <Sparkles className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900">
            {progress.xp}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Level {levelInfo.level} • {levelInfo.title}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Best Challenge</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900">
            {progress.quizHighScore}%
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {progress.quizzesCompleted} quiz{progress.quizzesCompleted === 1 ? '' : 'zes'} completed
          </p>
        </div>
      </section>

      {/* v2.0 500 Sentences + PDF Study Banner */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-sky-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700">
              New in v2.0
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              500 Sentences Library + PDF &amp; Text Study
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
              Browse 500 everyday sentences across 10 topics, or upload your own PDF/TXT notes to hear them spoken aloud and learn every sign in sequence.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('sentences')}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-800"
        >
          Open 500 Sentences
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {/* Learning Modules */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Learning Modules</h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              {totalSigns} curated ASL signs across {MODULES.length} modules — alphabet, numbers, greetings, questions &amp; feelings
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onSelectModuleFilter('all');
              onNavigate('learn');
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 sm:text-sm"
          >
            View all signs
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {MODULES.map((mod) => {
            const done = mod.signIds.filter((id) => progress.signs[id]?.mastered).length;
            const total = mod.signIds.length;
            const pct = total > 0 ? done / total : 0;
            const previewSignId = mod.signIds[0];

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  onSelectModuleFilter(mod.id);
                  onNavigate('learn');
                }}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex h-20 w-18 shrink-0 items-center justify-center rounded-2xl bg-teal-50/70 ring-1 ring-teal-100">
                  <SignIllustration signId={previewSignId} size="sm" className="h-18 w-16" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: mod.accent }}
                    >
                      {mod.difficulty}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {total} signs
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 group-hover:text-teal-800">
                    {mod.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{mod.subtitle}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.round(pct * 100)}%`,
                          backgroundColor: mod.accent,
                        }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-700">
                      {done}/{total}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Review / Recommended Next Strip */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {difficultSigns.length > 0 ? (
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            ) : (
              <BookOpen className="h-5 w-5 text-teal-600" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {difficultSigns.length > 0 ? 'Signs to Review' : 'Great First Signs'}
              </h2>
              <p className="text-xs text-slate-500">
                {difficultSigns.length > 0
                  ? 'Practice these to sharpen your accuracy and earn bonus XP.'
                  : 'Try these distinct ASL shapes to get instant feedback right away.'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(difficultSigns.length > 0
            ? difficultSigns.map((s) => s.id)
            : ['L', 'V', 'Y', 'ILY']
          ).map((signId) => {
            const sign = SIGN_MAP[signId];
            if (!sign) return null;
            const sp = progress.signs[sign.id];
            const avg = sp && sp.attempts > 0 ? Math.round(sp.totalScore / sp.attempts) : null;
            return (
              <button
                key={sign.id}
                type="button"
                onClick={() => onPracticeSign(sign.id)}
                className="group flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 text-center transition-all hover:border-teal-300 hover:bg-teal-50/40"
              >
                <SignIllustration signId={sign.id} size="sm" />
                <div className="mt-1 font-display text-sm font-bold text-slate-900 group-hover:text-teal-800">
                  {sign.label}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                  {avg !== null ? `Avg ${avg}%` : `+${sign.xpReward} XP`}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
