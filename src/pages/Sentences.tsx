import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Languages,
  Loader2,
  Play,
  Search,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import { SearchedSentencesPanel } from '../components/SearchedSentencesPanel';
import {
  SENTENCE_CATEGORIES,
  SENTENCE_CATEGORY_MAP,
  SENTENCES,
  type SentenceCategoryId,
} from '../data/sentences';
import type { UserProgressState } from '../types/sign';
import {
  loadStudyPacks,
  parseUploadedStudyFile,
  saveStudyPacks,
  splitIntoSentences,
  type UploadedStudyPack,
} from '../utils/documentParser';
import { speakText, stopSpeaking } from '../utils/sound';
import { translateTextToSigns } from '../utils/textToSign';

interface SentencesProps {
  userId?: string | null;
  isAdmin?: boolean;
  progress: UserProgressState;
  onToggleStudied: (sentenceId: string) => void;
  onTeachInSigns: (text: string) => void;
}

const PAGE_SIZE = 24;

export function Sentences({
  userId,
  isAdmin = false,
  progress,
  onToggleStudied,
  onTeachInSigns,
}: SentencesProps) {
  const [tab, setTab] = useState<'library' | 'uploads' | 'searched'>('library');
  const [searchedCount, setSearchedCount] = useState<number | null>(null);
  const [category, setCategory] = useState<SentenceCategoryId | 'all'>('all');
  const [difficulty, setDifficulty] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'studied'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [speechRate, setSpeechRate] = useState<number>(0.92);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Uploaded PDF / Text Study Packs
  const [packs, setPacks] = useState<UploadedStudyPack[]>(() => loadStudyPacks(userId));
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [readingAll, setReadingAll] = useState(false);
  const readingAllRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const loaded = loadStudyPacks(userId);
    setPacks(loaded);
    setActivePackId(loaded[0]?.id ?? null);
  }, [userId]);

  useEffect(() => {
    saveStudyPacks(userId, packs);
  }, [packs, userId]);

  useEffect(() => {
    return () => {
      readingAllRef.current = false;
      stopSpeaking();
    };
  }, []);

  const studiedSet = useMemo(
    () => new Set(progress.studiedSentences ?? []),
    [progress.studiedSentences],
  );

  const builtInStudiedCount = useMemo(
    () => SENTENCES.filter((s) => studiedSet.has(s.id)).length,
    [studiedSet],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SENTENCES.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (difficulty !== 'all' && s.difficulty !== difficulty) return false;
      if (statusFilter === 'studied' && !studiedSet.has(s.id)) return false;
      if (statusFilter === 'todo' && studiedSet.has(s.id)) return false;
      if (q) {
        return (
          s.text.toLowerCase().includes(q) ||
          s.focusNote.toLowerCase().includes(q) ||
          SENTENCE_CATEGORY_MAP[s.category].label.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, difficulty, search, statusFilter, studiedSet]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [category, difficulty, statusFilter, search]);

  const activePack = packs.find((p) => p.id === activePackId) ?? packs[0] ?? null;

  const speakSingle = (id: string, text: string) => {
    readingAllRef.current = false;
    setReadingAll(false);
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakText(text, speechRate, () => {
      setSpeakingId((curr) => (curr === id ? null : curr));
    });
  };

  const stopAllSpeech = () => {
    readingAllRef.current = false;
    setReadingAll(false);
    setSpeakingId(null);
    stopSpeaking();
  };

  const readPackSequentially = (pack: UploadedStudyPack) => {
    if (readingAll) {
      stopAllSpeech();
      return;
    }
    if (pack.sentences.length === 0) return;

    readingAllRef.current = true;
    setReadingAll(true);

    const playAt = (idx: number) => {
      if (!readingAllRef.current || idx >= pack.sentences.length) {
        readingAllRef.current = false;
        setReadingAll(false);
        setSpeakingId(null);
        return;
      }
      const id = `${pack.id}-${idx}`;
      setSpeakingId(id);
      speakText(pack.sentences[idx], speechRate, () => {
        if (!readingAllRef.current) return;
        window.setTimeout(() => playAt(idx + 1), 450);
      });
    };

    playAt(0);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    setUploadError(null);
    try {
      const { sentences, sourceType } = await parseUploadedStudyFile(file);
      const pack: UploadedStudyPack = {
        id: `pack-${Date.now()}`,
        name: file.name,
        sourceType,
        createdAt: new Date().toISOString(),
        sentences,
      };
      setPacks((prev) => [pack, ...prev]);
      setActivePackId(pack.id);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Could not read that file.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddPastedPack = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    const sentences = splitIntoSentences(pasteText);
    if (sentences.length === 0) {
      setUploadError('Please paste at least one sentence to create a study pack.');
      return;
    }
    const pack: UploadedStudyPack = {
      id: `pack-${Date.now()}`,
      name: pasteTitle.trim() || `Study notes (${new Date().toLocaleDateString()})`,
      sourceType: 'paste',
      createdAt: new Date().toISOString(),
      sentences,
    };
    setPacks((prev) => [pack, ...prev]);
    setActivePackId(pack.id);
    setPasteTitle('');
    setPasteText('');
  };

  const deletePack = (packId: string) => {
    stopAllSpeech();
    setPacks((prev) => {
      const next = prev.filter((p) => p.id !== packId);
      if (activePackId === packId) setActivePackId(next[0]?.id ?? null);
      return next;
    });
  };

  const totalUploadedCount = packs.reduce((sum, p) => sum + p.sentences.length, 0);

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            Signify v2.0 • Sentence Library &amp; PDF Study
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            500 Sentences &amp; File Study
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Study 500 curated everyday sentences or upload your own <strong>PDF / TXT</strong> notes to listen aloud and learn every sign in sequence.
          </p>
        </div>

        {/* Speech Speed */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm">
          <Volume2 className="h-3.5 w-3.5 text-teal-600" />
          Voice speed:
          <select
            value={speechRate}
            onChange={(e) => setSpeechRate(Number(e.target.value))}
            className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-900 outline-none"
          >
            <option value={0.68}>Slow</option>
            <option value={0.92}>Normal</option>
            <option value={1.18}>Fast</option>
          </select>
        </div>
      </header>

      {/* Progress Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Library Progress</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900">
            {builtInStudiedCount}
            <span className="ml-1 text-sm font-medium text-slate-400">/ {SENTENCES.length}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.round((builtInStudiedCount / SENTENCES.length) * 100)}%` }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Categories</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900">
            {SENTENCE_CATEGORIES.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">50 unique sentences in each topic</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500">Your Uploaded Study Packs</div>
          <div className="mt-1 font-display text-2xl font-bold text-slate-900">
            {packs.length}
            <span className="ml-1 text-sm font-medium text-slate-400">
              ({totalUploadedCount} sentences)
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Parsed privately in your browser</div>
        </div>
      </section>

      {/* Main Mode Switcher */}
      <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-200/70 p-1 sm:inline-flex sm:w-auto">
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            setTab('library');
          }}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all sm:flex-none ${
            tab === 'library' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          500 Library
        </button>
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            setTab('uploads');
          }}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all sm:flex-none ${
            tab === 'uploads' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Upload className="h-4 w-4" />
          PDF &amp; Text ({packs.length})
        </button>
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            setTab('searched');
          }}
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all sm:flex-none ${
            tab === 'searched' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="h-4 w-4" />
          Top Searched{searchedCount !== null ? ` (${searchedCount})` : ''}
        </button>
      </div>

      {/* ===================== TAB 1: 500 SENTENCE LIBRARY ===================== */}
      {tab === 'library' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search 500 sentences…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                      difficulty === d
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {d === 'all' ? 'All levels' : d}
                  </button>
                ))}
                {(['all', 'todo', 'studied'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      statusFilter === st
                        ? 'bg-teal-700 text-white'
                        : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                    }`}
                  >
                    {st === 'all' ? 'All' : st === 'todo' ? 'To study' : 'Studied'}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Chips */}
            <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === 'all'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({SENTENCES.length})
              </button>
              {SENTENCE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    category === cat.id
                      ? 'text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  style={category === cat.id ? { backgroundColor: cat.accent } : undefined}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Count + Top Pagination */}
          <div className="flex items-center justify-between px-1 text-xs font-medium text-slate-500">
            <span>
              Showing {pageItems.length} of {filtered.length} sentences (page {safePage} / {totalPages})
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Sentence Cards */}
          {pageItems.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              <p>No sentences match your filters.</p>
              {search.trim().length >= 3 && (
                <button
                  type="button"
                  onClick={() => onTeachInSigns(search.trim())}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                >
                  <Languages className="h-3.5 w-3.5" />
                  Translate &ldquo;{search.trim()}&rdquo; in Text to Sign
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {pageItems.map((s) => {
                const cat = SENTENCE_CATEGORY_MAP[s.category];
                const isStudied = studiedSet.has(s.id);
                const isSpeaking = speakingId === s.id;
                const preview = translateTextToSigns(s.text, { glossMode: true });
                return (
                  <article
                    key={s.id}
                    className={`flex flex-col rounded-2xl border bg-white p-4 shadow-sm transition-all ${
                      isStudied ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-slate-400">
                          #{String(s.index).padStart(3, '0')}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: cat.accent }}
                        >
                          {cat.label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-slate-500">
                          {s.difficulty}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleStudied(s.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                          isStudied
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-500 hover:bg-teal-50 hover:text-teal-800'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isStudied ? 'Studied' : 'Mark studied'}
                      </button>
                    </div>

                    <p className="mt-2.5 font-display text-lg font-bold text-slate-900">{s.text}</p>
                    <p className="mt-1 truncate font-mono text-[11px] text-teal-700">
                      {preview.glossSummary}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">{s.focusNote}</p>

                    <div className="mt-3 flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => speakSingle(s.id, s.text)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isSpeaking
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {isSpeaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3.5 w-3.5" />}
                        {isSpeaking ? 'Stop' : 'Speak'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onTeachInSigns(s.text)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
                      >
                        <Languages className="h-3.5 w-3.5" />
                        Teach in Signs
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Bottom Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="px-2 text-xs font-bold text-slate-600">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 2: PDF & TEXT STUDY PACKS ===================== */}
      {tab === 'uploads' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.35fr] lg:items-start">
          {/* Left: Upload & Paste Controls */}
          <div className="space-y-4">
            {/* Upload Zone */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Upload PDF or Text File
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Extracted locally in your browser (`.pdf`, `.txt`, `.md`, `.csv`, max 15 MB) — files never leave your device.
              </p>

              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/40 px-4 py-8 text-center transition-colors hover:border-teal-500 hover:bg-teal-50 disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
                ) : (
                  <Upload className="h-8 w-8 text-teal-600" />
                )}
                <span className="mt-2.5 text-sm font-bold text-teal-900">
                  {uploading ? 'Extracting sentences…' : 'Choose a PDF or Text file'}
                </span>
                <span className="mt-1 text-[11px] text-teal-700/80">
                  Up to 60 pages / 300 sentences per pack
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.csv,application/pdf,text/plain,text/markdown"
                onChange={handleFileChange}
                className="hidden"
              />

              {uploadError && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>

            {/* Paste Text Study Pack */}
            <form
              onSubmit={handleAddPastedPack}
              className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm"
            >
              <h2 className="font-display text-base font-bold text-slate-900">
                Or Paste Study Notes
              </h2>
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder="Pack title (e.g. Exam Speech)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste any paragraph, speech, or list of sentences here…"
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
              >
                Create Study Pack
              </button>
            </form>

            {/* Saved Packs List */}
            {packs.length > 0 && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Saved Packs ({packs.length})
                </div>
                <div className="space-y-1.5">
                  {packs.map((p) => {
                    const active = activePack?.id === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 transition-colors ${
                          active
                            ? 'border-teal-400 bg-teal-50/70'
                            : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            stopAllSpeech();
                            setActivePackId(p.id);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <FileText className="h-4 w-4 shrink-0 text-teal-700" />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-slate-900">
                              {p.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {p.sentences.length} sentences • {p.sourceType.toUpperCase()}
                            </div>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePack(p.id)}
                          aria-label={`Delete ${p.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Active Study Pack Sentences */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            {!activePack ? (
              <div className="py-16 text-center">
                <FileText className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No uploaded study pack yet
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Upload a PDF / text file or paste notes on the left to extract sentences you can listen to and learn in ASL.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-lg font-bold text-slate-900">
                      {activePack.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {activePack.sentences.length} sentences extracted • saved locally
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => readPackSequentially(activePack)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white transition-colors ${
                      readingAll ? 'bg-rose-600 hover:bg-rose-700' : 'bg-teal-700 hover:bg-teal-800'
                    }`}
                  >
                    {readingAll ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                    {readingAll ? 'Stop Reading' : 'Read All Aloud'}
                  </button>
                </div>

                <div className="max-h-[600px] space-y-2.5 overflow-y-auto pr-1">
                  {activePack.sentences.map((text, idx) => {
                    const id = `${activePack.id}-${idx}`;
                    const isSpeaking = speakingId === id;
                    const isStudied = studiedSet.has(id);
                    return (
                      <div
                        key={id}
                        className={`rounded-2xl border p-3.5 transition-all ${
                          isSpeaking
                            ? 'border-amber-400 bg-amber-50/70 ring-2 ring-amber-300/40'
                            : isStudied
                              ? 'border-emerald-200 bg-emerald-50/25'
                              : 'border-slate-200/80 bg-slate-50/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold leading-relaxed text-slate-900">
                            <span className="mr-2 font-mono text-xs text-slate-400">
                              {idx + 1}.
                            </span>
                            {text}
                          </p>
                          <button
                            type="button"
                            onClick={() => onToggleStudied(id)}
                            className={`shrink-0 rounded-full p-1 ${
                              isStudied
                                ? 'text-emerald-600'
                                : 'text-slate-300 hover:text-teal-600'
                            }`}
                            title={isStudied ? 'Studied' : 'Mark studied'}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => speakSingle(id, text)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                              isSpeaking
                                ? 'bg-amber-500 text-white'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {isSpeaking ? <Square className="h-3 w-3 fill-current" /> : <Volume2 className="h-3 w-3" />}
                            {isSpeaking ? 'Stop' : 'Speak'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onTeachInSigns(text)}
                            className="inline-flex items-center gap-1 rounded-lg bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                          >
                            <Languages className="h-3 w-3" />
                            Teach in Signs
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== TAB 3: SEARCHED BY PEOPLE ===================== */}
      {tab === 'searched' && (
        <SearchedSentencesPanel
          isAdmin={isAdmin}
          studiedSet={studiedSet}
          speakingId={speakingId}
          onSpeakSingle={speakSingle}
          onToggleStudied={onToggleStudied}
          onTeachInSigns={onTeachInSigns}
          onCountChange={setSearchedCount}
        />
      )}
    </div>
  );
}
