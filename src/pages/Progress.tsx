import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { MODULES } from '../data/modules';
import { SIGNS } from '../data/signs';
import { getLevelInfo, todayKey } from '../store/progress';
import type { UserProgressState, UserSettings } from '../types/sign';

interface ProgressProps {
  progress: UserProgressState;
  onPracticeSign: (signId: string) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetProgress: () => void;
}

export function Progress({
  progress,
  onPracticeSign,
  onUpdateSettings,
  onResetProgress,
}: ProgressProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const levelInfo = getLevelInfo(progress.xp);
  const masteredCount = SIGNS.filter((s) => progress.signs[s.id]?.mastered).length;
  const practicedSigns = SIGNS.filter((s) => (progress.signs[s.id]?.attempts ?? 0) > 0);
  const totalAttempts = practicedSigns.reduce((sum, s) => sum + progress.signs[s.id].attempts, 0);
  const avgAccuracy =
    totalAttempts > 0
      ? Math.round(
          practicedSigns.reduce((sum, s) => sum + progress.signs[s.id].totalScore, 0) /
            totalAttempts,
        )
      : 0;

  // Build last 7 days bar data
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = todayKey(d);
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });
    return {
      key,
      label,
      xp: progress.dailyLog[key]?.xp ?? 0,
      practices: progress.dailyLog[key]?.practices ?? 0,
    };
  });
  const maxDayXp = Math.max(progress.settings.dailyGoalXp, ...last7.map((d) => d.xp), 50);

  const hardest = practicedSigns
    .map((sign) => {
      const p = progress.signs[sign.id];
      return { sign, avg: Math.round(p.totalScore / p.attempts), attempts: p.attempts };
    })
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 6);

  return (
    <div className="space-y-6 animate-pop-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Progress & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Stored locally in your browser. Track mastery, accuracy trends, and tricky signs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
            <Target className="h-3.5 w-3.5 text-teal-600" />
            Daily goal:
            <select
              value={progress.settings.dailyGoalXp}
              onChange={(e) => onUpdateSettings({ dailyGoalXp: Number(e.target.value) })}
              className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-900 outline-none"
            >
              <option value={50}>50 XP</option>
              <option value={100}>100 XP</option>
              <option value={150}>150 XP</option>
              <option value={250}>250 XP</option>
            </select>
          </label>
        </div>
      </header>

      {/* Summary Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Mastered <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {masteredCount}/{SIGNS.length}
          </div>
          <div className="text-xs text-slate-500">
            {Math.round((masteredCount / SIGNS.length) * 100)}% of curriculum
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Avg Accuracy <Sparkles className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {avgAccuracy}%
          </div>
          <div className="text-xs text-slate-500">{totalAttempts} total checks</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Streak <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            {progress.streak}d
          </div>
          <div className="text-xs text-slate-500">Best: {progress.bestStreak}d</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            Level <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            Lv. {levelInfo.level}
          </div>
          <div className="text-xs text-slate-500">{progress.xp} XP total</div>
        </div>
      </section>

      {/* Weekly Chart + Module Breakdown */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">Last 7 Days XP</h2>
            <span className="text-xs font-medium text-slate-400">
              Goal: {progress.settings.dailyGoalXp} XP/day
            </span>
          </div>
          <div className="mt-6 flex h-44 items-end justify-between gap-2">
            {last7.map((d) => {
              const pct = Math.max(4, Math.round((d.xp / maxDayXp) * 100));
              const metGoal = d.xp >= progress.settings.dailyGoalXp;
              return (
                <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-500">
                    {d.xp > 0 ? d.xp : ''}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center">
                    <div
                      className={`w-full max-w-[36px] rounded-t-xl transition-all duration-500 ${
                        d.xp === 0
                          ? 'bg-slate-100'
                          : metGoal
                            ? 'bg-emerald-500'
                            : 'bg-teal-600'
                      }`}
                      style={{ height: `${d.xp === 0 ? 6 : pct}%` }}
                      title={`${d.key}: ${d.xp} XP`}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{d.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900">Module Mastery</h2>
          <div className="mt-4 space-y-4">
            {MODULES.map((mod) => {
              const done = mod.signIds.filter((id) => progress.signs[id]?.mastered).length;
              const pct = Math.round((done / mod.signIds.length) * 100);
              return (
                <div key={mod.id}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-800">{mod.title}</span>
                    <span className="text-xs font-bold text-slate-500">
                      {done}/{mod.signIds.length} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: mod.accent }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Mastery Heatmap */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-slate-900">
            All {SIGNS.length} Signs Mastery Map
          </h2>
          <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-slate-100 ring-1 ring-slate-200" /> New
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-amber-300" /> Practiced
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Mastered
            </span>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {SIGNS.map((s) => {
            const p = progress.signs[s.id];
            const tileClass = p?.mastered
              ? 'bg-emerald-500 text-white hover:bg-emerald-600'
              : p && p.attempts > 0
                ? 'bg-amber-200 text-amber-950 hover:bg-amber-300'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onPracticeSign(s.id)}
                title={`${s.label}${p ? ` — Best ${p.bestScore}%` : ''}`}
                className={`flex h-10 min-w-[2.5rem] items-center justify-center rounded-xl px-2 font-display text-xs font-bold transition-colors ${tileClass}`}
              >
                {s.displayGlyph}
              </button>
            );
          })}
        </div>
      </section>

      {/* Hardest Signs */}
      {hardest.length > 0 && (
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="font-display text-lg font-bold text-slate-900">Most Challenging Signs</h2>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {hardest.map(({ sign, avg, attempts }) => (
              <button
                key={sign.id}
                type="button"
                onClick={() => onPracticeSign(sign.id)}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-colors hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div>
                  <div className="font-display text-sm font-bold text-slate-900">{sign.label}</div>
                  <div className="text-[11px] text-slate-500">{attempts} attempts</div>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-amber-200">
                  {avg}%
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Danger Zone: Reset */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <div className="text-sm font-semibold text-slate-800">Reset local learning data</div>
          <div className="text-xs text-slate-500">Clears XP, streaks, quiz history, and mastered signs.</div>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
              className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Progress
          </button>
        )}
      </section>
    </div>
  );
}
