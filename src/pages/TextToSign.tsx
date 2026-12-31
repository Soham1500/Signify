import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Hand,
  Info,
  Languages,
  MapPin,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Smile,
  Sparkles,
  Volume2,
  Zap,
} from 'lucide-react';
import { SignIllustration } from '../components/SignIllustration';
import type { UserProgressState } from '../types/sign';
import { speakText } from '../utils/sound';
import { SAMPLE_PHRASES, translateTextToSigns } from '../utils/textToSign';

interface TextToSignProps {
  progress: UserProgressState;
  initialText?: string;
  onPracticeSign: (signId: string) => void;
}

const SPEEDS = [
  { label: 'Slow', ms: 2600 },
  { label: 'Normal', ms: 1700 },
  { label: 'Fast', ms: 1050 },
] as const;

const LOCATION_LABELS: Record<string, string> = {
  neutral: 'Neutral space (front of chest)',
  chest: 'Chest area',
  chin: 'Chin / lower lip',
  forehead: 'Forehead / temple',
  mouth: 'Lips / mouth',
};

export function TextToSign({ progress, initialText, onPracticeSign }: TextToSignProps) {
  const [input, setInput] = useState(initialText || 'Hello friend, thank you!');
  const [glossMode, setGlossMode] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [speedMs, setSpeedMs] = useState<number>(1700);

  useEffect(() => {
    if (initialText && initialText.trim()) {
      setInput(initialText);
    }
  }, [initialText]);

  const translation = useMemo(
    () => translateTextToSigns(input, { glossMode }),
    [input, glossMode],
  );

  // Clamp/reset when input text changes
  useEffect(() => {
    setActiveIndex(0);
    setPlaying(false);
  }, [input, glossMode]);

  // Auto-advance sequence player
  useEffect(() => {
    if (!playing || translation.steps.length === 0) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        if (prev + 1 < translation.steps.length) return prev + 1;
        if (loop) return 0;
        setPlaying(false);
        return prev;
      });
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [loop, playing, speedMs, translation.steps.length]);

  const activeStep = translation.steps[activeIndex] ?? null;

  const togglePlay = () => {
    if (translation.steps.length === 0) return;
    if (!playing && activeIndex >= translation.steps.length - 1) {
      setActiveIndex(0);
    }
    setPlaying((p) => !p);
  };

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            <Languages className="h-3.5 w-3.5" />
            Text → ASL Sequence Tutor
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Text to Sign Language
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Type any word, name, or sentence — Signify builds the step-by-step ASL sign sequence with meanings, location cues, facial grammar, and fingerspelling.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">
          <input
            type="checkbox"
            checked={glossMode}
            onChange={(e) => setGlossMode(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-600"
          />
          ASL Gloss Mode
        </label>
      </header>

      {/* Input Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="tts-input"
            className="text-xs font-bold uppercase tracking-wider text-slate-500"
          >
            Write text to translate &amp; learn
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!input.trim()}
              onClick={() => speakText(input)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100 disabled:opacity-40"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Speak
            </button>
            <button
              type="button"
              disabled={!input}
              onClick={() => setInput('')}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-200 disabled:opacity-40"
            >
              Clear
            </button>
          </div>
        </div>

        <textarea
          id="tts-input"
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Try typing: Hello, what is your name?"
          className="mt-2.5 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50/60 px-4 py-3 text-base font-medium text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
        />

        {/* Quick Examples */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold text-slate-400">Try:</span>
          {SAMPLE_PHRASES.map((s) => (
            <button
              key={s.text}
              type="button"
              onClick={() => setInput(s.text)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                input.trim() === s.text
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-800'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Gloss Sequence Strip + Grammar Notes */}
        {translation.steps.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400">Sequence:</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800">
                {translation.glossSummary}
              </span>
              <span className="ml-auto text-[11px] font-medium text-slate-400">
                {translation.steps.length} {translation.steps.length === 1 ? 'sign' : 'signs'}
              </span>
            </div>

            {translation.skippedWords.length > 0 && (
              <p className="flex items-start gap-1.5 text-xs text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                <span>
                  Skipped English helper {translation.skippedWords.length === 1 ? 'word' : 'words'}:{' '}
                  <strong className="text-slate-700">
                    {translation.skippedWords.map((w) => `"${w}"`).join(', ')}
                  </strong>{' '}
                  — ASL omits words like &ldquo;is/are/the&rdquo; and conveys grammar with word order and eyebrows.
                </span>
              </p>
            )}

            {translation.grammarTip && (
              <div className="inline-flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs font-medium text-amber-900">
                <Smile className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{translation.grammarTip}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Sequence Player */}
      {!activeStep ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Hand className="mx-auto h-10 w-10 text-teal-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            Type a sentence above to see its ASL sign sequence
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Known words show full ASL signs with meanings; names and other words are automatically fingerspelled A–Z.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr] lg:items-start">
            {/* Active Sign Visual Stage */}
            <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Step {activeIndex + 1} of {translation.steps.length}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      activeStep.kind === 'fingerspell'
                        ? 'bg-purple-50 text-purple-700 ring-1 ring-purple-200'
                        : activeStep.kind === 'number'
                          ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
                          : 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                    }`}
                  >
                    {activeStep.kind === 'fingerspell'
                      ? 'Fingerspell'
                      : activeStep.kind === 'number'
                        ? 'Number'
                        : activeStep.kind === 'phrase'
                          ? 'Phrase Sign'
                          : 'Word Sign'}
                  </span>
                  {activeStep.sign.type === 'dynamic' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase text-orange-700 ring-1 ring-orange-200">
                      <Zap className="h-3 w-3" />
                      Motion
                    </span>
                  )}
                  {activeStep.sign.handsRequired === 2 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      2 Hands
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center bg-gradient-to-b from-teal-50/50 via-white to-white px-6 py-6 text-center">
                <SignIllustration signId={activeStep.signId} size="lg" />
                <div className="mt-2 font-display text-3xl font-bold text-slate-900">
                  {activeStep.kind === 'fingerspell'
                    ? `${activeStep.displayToken} (in "${activeStep.groupPosition?.word}")`
                    : activeStep.sign.label}
                </div>
                {activeStep.kind !== 'fingerspell' && (
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    From input: &ldquo;{activeStep.sourceText}&rdquo;
                  </p>
                )}

                {/* Progress Bar */}
                <div className="mt-4 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-teal-600 transition-all duration-300"
                    style={{
                      width: `${((activeIndex + 1) / translation.steps.length) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setActiveIndex(0);
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    title="Restart sequence"
                    aria-label="Restart sequence"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => {
                      setPlaying(false);
                      setActiveIndex((i) => Math.max(0, i - 1));
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    aria-label="Previous sign"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-800"
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                    {playing ? 'Pause' : 'Play Sequence'}
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= translation.steps.length - 1}
                    onClick={() => {
                      setPlaying(false);
                      setActiveIndex((i) => Math.min(translation.steps.length - 1, i + 1));
                    }}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                    aria-label="Next sign"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex rounded-xl border border-slate-200 bg-white p-0.5">
                    {SPEEDS.map((sp) => (
                      <button
                        key={sp.label}
                        type="button"
                        onClick={() => setSpeedMs(sp.ms)}
                        className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                          speedMs === sp.ms
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoop((v) => !v)}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                      loop
                        ? 'border-teal-300 bg-teal-50 text-teal-700'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                    }`}
                    title="Loop sequence"
                    aria-label="Loop sequence"
                  >
                    <Repeat className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Meaning, Location & Step-by-Step Coaching Card */}
            <div className="space-y-4">
              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Meaning &amp; Usage
                </span>
                <p className="mt-2 text-sm leading-relaxed text-slate-800">
                  {activeStep.meaningText}
                </p>
                {activeStep.sign.example && (
                  <p className="mt-2 rounded-xl bg-teal-50/70 px-3 py-2 text-xs font-medium text-teal-900">
                    Example: {activeStep.sign.example}
                  </p>
                )}

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <div>
                      <div className="font-bold text-slate-700">Where to sign</div>
                      <div className="text-slate-500">
                        {LOCATION_LABELS[activeStep.sign.bodyLocation ?? 'neutral']}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs">
                    <Smile className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <div>
                      <div className="font-bold text-slate-700">Expression cue</div>
                      <div className="text-slate-500">
                        {activeStep.sign.facialCue ?? 'Relaxed, clear eye contact'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    How to perform it
                  </span>
                  {progress.signs[activeStep.signId]?.mastered && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Mastered
                    </span>
                  )}
                </div>
                <ol className="mt-3 space-y-2">
                  {activeStep.sign.steps.map((st, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-800">
                        {idx + 1}
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>

                {activeStep.sign.tip && (
                  <p className="mt-3 rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
                    <Sparkles className="mr-1 inline h-3.5 w-3.5 text-sky-600" />
                    {activeStep.sign.tip}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => onPracticeSign(activeStep.signId)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-800"
                >
                  <Camera className="h-4 w-4" />
                  Practice &ldquo;{activeStep.sign.label}&rdquo; on Camera
                </button>
              </div>
            </div>
          </div>

          {/* Clickable Sequence Strip */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Full Sign Sequence ({translation.steps.length} steps)
              </h2>
              <span className="text-[11px] font-medium text-slate-400">
                Click any card to jump directly
              </span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              {translation.steps.map((step, idx) => {
                const isActive = idx === activeIndex;
                const mastered = progress.signs[step.signId]?.mastered;
                return (
                  <button
                    key={step.key}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setActiveIndex(idx);
                    }}
                    className={`relative flex w-28 shrink-0 flex-col items-center rounded-2xl border p-2.5 text-center transition-all ${
                      isActive
                        ? 'border-teal-600 bg-teal-50/80 ring-2 ring-teal-500/20'
                        : 'border-slate-200/80 bg-slate-50/50 hover:border-teal-300 hover:bg-white'
                    }`}
                  >
                    <span className="absolute left-2 top-2 text-[10px] font-bold text-slate-400">
                      {idx + 1}
                    </span>
                    {mastered && (
                      <CheckCircle2 className="absolute right-2 top-2 h-3.5 w-3.5 text-emerald-500" />
                    )}
                    <SignIllustration signId={step.signId} size="sm" className="h-20 w-16" />
                    <div className="mt-1 w-full truncate font-display text-xs font-bold text-slate-900">
                      {step.kind === 'fingerspell' ? step.displayToken : step.sign.label}
                    </div>
                    <div className="w-full truncate text-[10px] font-medium text-slate-500">
                      {step.kind === 'fingerspell'
                        ? `in "${step.groupPosition?.word}"`
                        : step.kind === 'phrase'
                          ? 'phrase'
                          : step.kind}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <p className="px-1 text-center text-[11px] text-slate-400">
            Educational note: True American Sign Language has its own grammar (topic-comment order, spatial referencing, and rich facial cues). This sequence tutor maps known vocabulary to canonical ASL signs and fingerspells names or unmapped words.
          </p>
        </>
      )}
    </div>
  );
}
