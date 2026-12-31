import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Languages,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  deleteSearchedSentence,
  fetchSearchedSentences,
  recordSearchedSentence,
  type DailySearchedSentence,
  type SearchedSentence,
} from '../utils/searchedSentences';
import { translateTextToSigns } from '../utils/textToSign';

interface SearchedSentencesPanelProps {
  isAdmin?: boolean;
  studiedSet: Set<string>;
  speakingId: string | null;
  onSpeakSingle: (id: string, text: string) => void;
  onToggleStudied: (sentenceId: string) => void;
  onTeachInSigns: (text: string) => void;
  onCountChange?: (count: number) => void;
}

function formatRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return 'now';
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return `${Math.floor(hrs / 24)}d`;
}

export function SearchedSentencesPanel({
  isAdmin = false,
  studiedSet,
  speakingId,
  onSpeakSingle,
  onToggleStudied,
  onTeachInSigns,
  onCountChange,
}: SearchedSentencesPanelProps) {
  const [items, setItems] = useState<SearchedSentence[]>([]);
  const [todayItems, setTodayItems] = useState<DailySearchedSentence[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'cloud' | 'local'>('cloud');
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'today' | 'popular' | 'recent'>('today');
  const [filterText, setFilterText] = useState('');
  const [newSentence, setNewSentence] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchSearchedSentences();
    setItems(res.items);
    setTodayItems(res.todayItems);
    setSource(res.source);
    setSetupNeeded(res.setupNeeded);
    setError(res.error);
    onCountChange?.(res.items.length);
    setLoading(false);
  }, [onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  const topToday = todayItems[0] ?? null;
  const topAllTime = items[0] ?? null;
  const spotlight = topToday
    ? { text: topToday.text, count: topToday.search_count, isToday: true }
    : topAllTime
      ? { text: topAllTime.text, count: topAllTime.search_count, isToday: false }
      : null;

  const visibleEntries = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (view === 'today') {
      const list = todayItems.map((d) => {
        const match = items.find((i) => i.normalized_text === d.normalized_text);
        return {
          id: match?.id ?? `local-daily-${d.normalized_text}`,
          normalized_text: d.normalized_text,
          text: d.text,
          search_count: d.search_count,
          last_searched_at: d.last_searched_at,
          canDelete: Boolean(match?.id),
        };
      });
      return q ? list.filter((item) => item.text.toLowerCase().includes(q)) : list;
    }

    const list = (q ? items.filter((item) => item.text.toLowerCase().includes(q)) : [...items]).map(
      (i) => ({
        id: i.id,
        normalized_text: i.normalized_text,
        text: i.text,
        search_count: i.search_count,
        last_searched_at: i.last_searched_at,
        canDelete: true,
      }),
    );

    list.sort((a, b) => {
      if (view === 'popular' && b.search_count !== a.search_count) {
        return b.search_count - a.search_count;
      }
      return new Date(b.last_searched_at).getTime() - new Date(a.last_searched_at).getTime();
    });
    return list;
  }, [filterText, items, todayItems, view]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    if (!newSentence.trim()) return;
    setAdding(true);
    const res = await recordSearchedSentence(newSentence);
    setAdding(false);
    if (!res.ok) {
      setAddError(res.error ?? 'Could not save.');
      return;
    }
    setNewSentence('');
    await load();
  };

  const handleDelete = async (id: string, normalizedText: string) => {
    const res = await deleteSearchedSentence(id, normalizedText);
    if (res.ok) {
      setItems((prev) => {
        const next = prev.filter((item) => item.normalized_text !== normalizedText);
        onCountChange?.(next.length);
        return next;
      });
      setTodayItems((prev) => prev.filter((item) => item.normalized_text !== normalizedText));
    }
  };

  return (
    <div className="space-y-4">
      {/* Minimal 1-row "Today's #1" bar */}
      {spotlight && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Flame className="h-3 w-3" />
              {spotlight.isToday ? "Today's #1" : 'Top'}
            </span>
            <span className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
              &ldquo;{spotlight.text}&rdquo;
            </span>
            <span className="shrink-0 text-xs font-medium text-teal-800/80">
              · {spotlight.count} {spotlight.isToday ? 'today' : 'total'}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSpeakSingle('spotlight-top', spotlight.text)}
              aria-label="Speak top sentence"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                speakingId === 'spotlight-top'
                  ? 'bg-amber-500 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {speakingId === 'spotlight-top' ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onTeachInSigns(spotlight.text)}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-800"
            >
              <Languages className="h-3.5 w-3.5" />
              Learn
            </button>
          </div>
        </div>
      )}

      {/* Single Unified Toolbar Card */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            maxLength={220}
            value={newSentence}
            onChange={(e) => {
              setNewSentence(e.target.value);
              if (addError) setAddError(null);
            }}
            placeholder="Add a word or sentence (anonymous)…"
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
          />
          <button
            type="submit"
            disabled={adding || newSentence.trim().length < 2}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {adding ? '…' : 'Add'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
            {(
              [
                { id: 'today', label: `Today (${todayItems.length})` },
                { id: 'popular', label: 'All-Time' },
                { id: 'recent', label: 'Recent' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setView(opt.id)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                  view === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
            <div className="relative w-full max-w-[200px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter…"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-teal-500 focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              aria-label="Refresh list"
              title={source === 'cloud' ? 'Refresh shared list' : 'Refresh local list'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {(addError || error || setupNeeded) && (
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>
              {addError ||
                error ||
                'Local mode — run the updated supabase/schema.sql to share across all users.'}
            </span>
          </p>
        )}
      </div>

      {/* Clean Spacious Grid */}
      {loading && items.length === 0 && todayItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-400">
          Loading…
        </div>
      ) : visibleEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          {filterText.trim()
            ? 'No matches found.'
            : view === 'today'
              ? 'No searches today yet — add a word or sentence above.'
              : 'No searched words or sentences yet.'}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {visibleEntries.map((item) => {
            const studiedKey = `searched-${item.normalized_text}`;
            const isStudied = studiedSet.has(studiedKey);
            const speakKey = `srch-${view}-${item.normalized_text}`;
            const isSpeaking = speakingId === speakKey;
            const gloss = translateTextToSigns(item.text, { glossMode: true }).glossSummary;

            return (
              <article
                key={`${view}-${item.normalized_text}`}
                className={`flex flex-col rounded-2xl border bg-white p-4 shadow-2xs transition-colors ${
                  isStudied ? 'border-emerald-200 bg-emerald-50/15' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug text-slate-900">
                      {item.text}
                    </p>
                    {gloss && (
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                        {gloss}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleStudied(studiedKey)}
                      aria-label={isStudied ? 'Studied' : 'Mark studied'}
                      title={isStudied ? 'Studied' : 'Mark studied (+5 XP)'}
                      className={`rounded-full p-1 transition-colors ${
                        isStudied ? 'text-emerald-600' : 'text-slate-300 hover:text-teal-600'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    {isAdmin && item.canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id, item.normalized_text)}
                        aria-label="Delete"
                        title="Delete (Admin)"
                        className="rounded-full p-1 text-slate-300 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                  <span className="text-[11px] font-medium text-slate-400">
                    {item.search_count} {item.search_count === 1 ? 'search' : 'searches'}
                    {view === 'today' ? ' today' : ''} · {formatRelative(item.last_searched_at)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSpeakSingle(speakKey, item.text)}
                      aria-label={isSpeaking ? 'Stop speaking' : 'Speak'}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                        isSpeaking
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {isSpeaking ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTeachInSigns(item.text)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Learn
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
