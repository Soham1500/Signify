import { useMemo, useState } from 'react';
import { CheckCircle2, Search, Sparkles, Zap } from 'lucide-react';
import { SignIllustration } from '../components/SignIllustration';
import { MODULE_MAP, MODULES } from '../data/modules';
import { SIGNS } from '../data/signs';
import type { UserProgressState } from '../types/sign';

interface LearnProps {
  progress: UserProgressState;
  initialModuleFilter: string;
  onChangeModuleFilter: (modId: string) => void;
  onPracticeSign: (signId: string) => void;
}

export function Learn({
  progress,
  initialModuleFilter,
  onChangeModuleFilter,
  onPracticeSign,
}: LearnProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'mastered' | 'new' | 'dynamic'>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SIGNS.filter((sign) => {
      if (initialModuleFilter !== 'all' && sign.moduleId !== initialModuleFilter) return false;
      const p = progress.signs[sign.id];
      if (statusFilter === 'mastered' && !p?.mastered) return false;
      if (statusFilter === 'new' && p?.mastered) return false;
      if (statusFilter === 'dynamic' && sign.type !== 'dynamic') return false;
      if (q) {
        return (
          sign.label.toLowerCase().includes(q) ||
          sign.id.toLowerCase().includes(q) ||
          sign.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [initialModuleFilter, progress.signs, search, statusFilter]);

  return (
    <div className="space-y-5 animate-pop-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            ASL Lessons
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pick any sign to open Mirror Practice Studio and get live finger-by-finger AI feedback.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search letters, numbers…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
          />
        </div>
      </header>

      {/* Module Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => onChangeModuleFilter('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
            initialModuleFilter === 'all'
              ? 'bg-teal-700 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          All ({SIGNS.length})
        </button>
        {MODULES.map((mod) => {
          const active = initialModuleFilter === mod.id;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onChangeModuleFilter(mod.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {mod.title} ({mod.signIds.length})
            </button>
          );
        })}
      </div>

      {/* Status Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'All statuses' },
            { id: 'new', label: 'To master' },
            { id: 'mastered', label: 'Mastered' },
            { id: 'dynamic', label: 'Motion signs' },
          ] as const
        ).map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setStatusFilter(chip.id)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              statusFilter === chip.id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {chip.label}
          </button>
        ))}
        <span className="ml-auto text-xs font-medium text-slate-400">
          {filtered.length} shown
        </span>
      </div>

      {/* Sign Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-sm font-semibold text-slate-700">No signs match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
              onChangeModuleFilter('all');
            }}
            className="mt-3 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filtered.map((sign) => {
            const p = progress.signs[sign.id];
            const mod = MODULE_MAP[sign.moduleId];
            return (
              <button
                key={sign.id}
                type="button"
                onClick={() => onPracticeSign(sign.id)}
                className={`group relative flex flex-col rounded-2xl border bg-white p-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  p?.mastered
                    ? 'border-emerald-200 hover:border-emerald-400'
                    : 'border-slate-200/80 hover:border-teal-300'
                }`}
              >
                {/* Top Badges */}
                <div className="flex w-full items-center justify-between gap-1">
                  <span
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                    style={{ backgroundColor: mod?.accent ?? '#0F766E' }}
                  >
                    {sign.displayGlyph}
                  </span>
                  {p?.mastered ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : sign.type === 'dynamic' ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-orange-200">
                      <Zap className="h-2.5 w-2.5" />
                      Move
                    </span>
                  ) : null}
                </div>

                {/* Illustration */}
                <div className="my-1 flex justify-center">
                  <SignIllustration
                    signId={sign.id}
                    size="sm"
                    className="transition-transform duration-200 group-hover:scale-105"
                  />
                </div>

                {/* Label & Stats */}
                <div className="mt-auto">
                  <div className="font-display text-sm font-bold text-slate-900 group-hover:text-teal-800">
                    {sign.label}
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[11px] font-medium text-slate-500">
                    {p && p.bestScore > 0 ? (
                      <span className={p.bestScore >= 82 ? 'text-emerald-600' : 'text-amber-600'}>
                        Best {p.bestScore}%
                      </span>
                    ) : (
                      <span>{sign.difficulty}</span>
                    )}
                    <span className="inline-flex items-center gap-0.5 text-teal-700">
                      <Sparkles className="h-2.5 w-2.5" />
                      {sign.xpReward}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
