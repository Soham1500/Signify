import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { FingerCoach } from '../components/FingerCoach';
import { SignIllustration } from '../components/SignIllustration';
import { WebcamStage } from '../components/WebcamStage';
import { MODULES } from '../data/modules';
import { SIGN_MAP, STATIC_SIGNS } from '../data/signs';
import type { EvaluationResult, UserProgressState, UserSettings } from '../types/sign';
import { playSuccessChime } from '../utils/sound';

interface QuizProps {
  progress: UserProgressState;
  onPracticeSign: (signId: string) => void;
  onRecordPractice: (signId: string, score: number, masteredNow: boolean, xp: number) => void;
  onRecordQuizCompletion: (correct: number, total: number, bonusXp: number) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

interface RoundOutcome {
  signId: string;
  passed: boolean;
  usedHint: boolean;
  score: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function Quiz({
  progress,
  onPracticeSign,
  onRecordPractice,
  onRecordQuizCompletion,
  onUpdateSettings,
}: QuizProps) {
  const [pool, setPool] = useState<'starter-alpha' | 'numbers' | 'full-alpha' | 'mixed'>('starter-alpha');
  const [roundCount, setRoundCount] = useState<5 | 10>(5);
  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [deck, setDeck] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [roundPassedScore, setRoundPassedScore] = useState<number | null>(null);
  const [autoNext, setAutoNext] = useState(true);
  const autoNextTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current !== null) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  const currentSign = deck[index] ? SIGN_MAP[deck[index]] : null;

  const poolCounts = useMemo(() => {
    const map: Record<string, number> = { mixed: STATIC_SIGNS.length };
    for (const m of MODULES) {
      map[m.id] = m.signIds.filter((id) => SIGN_MAP[id]?.type === 'static').length;
    }
    return map;
  }, []);

  const startQuiz = () => {
    const source =
      pool === 'mixed'
        ? STATIC_SIGNS.map((s) => s.id)
        : (MODULES.find((m) => m.id === pool)?.signIds ?? []).filter(
            (id) => SIGN_MAP[id]?.type === 'static',
          );
    const picked = shuffle(source).slice(0, Math.min(roundCount, source.length));
    setDeck(picked);
    setIndex(0);
    setOutcomes([]);
    setShowHint(false);
    setEvaluation(null);
    setRoundPassedScore(null);
    setPhase('active');
  };

  const advance = useCallback(
    (outcome: RoundOutcome) => {
      const nextOutcomes = [...outcomes, outcome];
      setOutcomes(nextOutcomes);

      if (index + 1 >= deck.length) {
        const correct = nextOutcomes.filter((o) => o.passed).length;
        const bonusXp = correct * 15 + (correct === deck.length ? 30 : 0);
        onRecordQuizCompletion(correct, deck.length, bonusXp);
        setPhase('summary');
      } else {
        setIndex((i) => i + 1);
        setShowHint(false);
        setEvaluation(null);
        setRoundPassedScore(null);
      }
    },
    [deck.length, index, onRecordQuizCompletion, outcomes],
  );

  const handleHoldComplete = useCallback(
    (score: number) => {
      if (!currentSign || roundPassedScore !== null) return;
      setRoundPassedScore(score);
      playSuccessChime(progress.settings.soundEnabled);
      onRecordPractice(currentSign.id, score, true, showHint ? 10 : currentSign.xpReward);

      if (autoNext) {
        if (autoNextTimerRef.current !== null) {
          window.clearTimeout(autoNextTimerRef.current);
        }
        autoNextTimerRef.current = window.setTimeout(() => {
          advance({
            signId: currentSign.id,
            passed: true,
            usedHint: showHint,
            score,
          });
        }, 950);
      }
    },
    [advance, autoNext, currentSign, onRecordPractice, progress.settings.soundEnabled, roundPassedScore, showHint],
  );

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-pop-in">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
            <Trophy className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Random Sign Challenge
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Signify calls out an ASL sign name with <span className="font-semibold">no diagram shown</span>. Perform it in front of your webcam from memory to score points and boost your streak!
          </p>

          <div className="mt-6 space-y-5">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Sign Pool
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2.5">
                {(
                  [
                    { id: 'starter-alpha', label: 'Starter Alphabet' },
                    { id: 'numbers', label: 'Numbers 0–9' },
                    { id: 'full-alpha', label: 'Complete Alphabet' },
                    { id: 'mixed', label: 'Mixed Challenge' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPool(opt.id)}
                    className={`rounded-2xl border p-3 text-left transition-all ${
                      pool === opt.id
                        ? 'border-teal-500 bg-teal-50 text-teal-950 ring-1 ring-teal-500/30'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-bold">{opt.label}</div>
                    <div className="text-xs text-slate-500">{poolCounts[opt.id]} static signs</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Rounds
              </label>
              <div className="mt-2 flex gap-2.5">
                {([5, 10] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRoundCount(n)}
                    className={`flex-1 rounded-xl border py-2.5 text-sm font-bold transition-all ${
                      roundCount === n
                        ? 'border-teal-500 bg-teal-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {n} signs
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-teal-800"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Challenge
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const correct = outcomes.filter((o) => o.passed).length;
    const pct = deck.length > 0 ? Math.round((correct / deck.length) * 100) : 0;
    const bonusXp = correct * 15 + (correct === deck.length ? 30 : 0);

    return (
      <div className="mx-auto max-w-2xl space-y-6 animate-pop-in">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold text-slate-900">
            {pct >= 80 ? 'Awesome recall!' : pct >= 50 ? 'Solid progress!' : 'Keep practicing!'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You got <span className="font-bold text-slate-900">{correct} of {deck.length}</span> signs right ({pct}%).
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-4 py-1.5 text-sm font-bold text-teal-800 ring-1 ring-teal-200">
            <Sparkles className="h-4 w-4" />+{bonusXp} Bonus XP earned
          </div>

          <div className="mt-6 space-y-2 text-left">
            {outcomes.map((o) => {
              const s = SIGN_MAP[o.signId];
              return (
                <div
                  key={o.signId}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    {o.passed ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-rose-500" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-900">{s?.label}</div>
                      <div className="text-[11px] text-slate-500">
                        {o.passed
                          ? o.usedHint
                            ? `Passed with hint • ${o.score}%`
                            : `Passed from memory • ${o.score}%`
                          : 'Skipped — practice this sign next!'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPracticeSign(o.signId)}
                    className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-slate-200 hover:bg-teal-50"
                  >
                    Review
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800"
            >
              <RotateCcw className="h-4 w-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Change Pool
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Quiz Phase
  return (
    <div className="space-y-5 animate-pop-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Round {index + 1} of {deck.length}
          </span>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Show: {currentSign?.label}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={autoNext}
              onChange={(e) => setAutoNext(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-teal-600"
            />
            Auto-next
          </label>
          <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${((index + (roundPassedScore !== null ? 1 : 0)) / deck.length) * 100}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Quit
          </button>
        </div>
      </div>

      {roundPassedScore !== null && currentSign && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 animate-pop-in">
          <div className="flex items-center gap-2.5 text-sm font-bold text-emerald-900">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Correct! {currentSign.label} matched at {roundPassedScore}%
            {autoNext ? (index + 1 >= deck.length ? ' — opening results…' : ' — next sign…') : ''}
          </div>
          <button
            type="button"
            onClick={() =>
              advance({
                signId: currentSign.id,
                passed: true,
                usedHint: showHint,
                score: roundPassedScore,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            {index + 1 >= deck.length ? 'See Results' : 'Next Sign'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        {currentSign && (
          <WebcamStage
            mode="practice"
            targetSign={currentSign}
            stepKey={`${currentSign.id}-${index}`}
            mirror={progress.settings.mirrorCamera}
            autoStart={true}
            showGhost={showHint && progress.settings.showGhost}
            showSkeleton={progress.settings.showSkeleton}
            onToggleMirror={() =>
              onUpdateSettings({ mirrorCamera: !progress.settings.mirrorCamera })
            }
            onToggleSkeleton={() =>
              onUpdateSettings({ showSkeleton: !progress.settings.showSkeleton })
            }
            onEvaluation={(ev) => setEvaluation(ev)}
            onHoldComplete={handleHoldComplete}
            holdDurationMs={700}
          />
        )}

        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="text-center">
              <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 font-display text-3xl font-bold text-teal-800 ring-1 ring-teal-200">
                {currentSign?.displayGlyph}
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                {currentSign?.label}
              </h2>
            </div>

            {showHint && currentSign ? (
              <div className="mt-4 flex flex-col items-center rounded-2xl bg-teal-50/50 p-3 text-center">
                <SignIllustration signId={currentSign.id} size="sm" />
                <p className="mt-2 text-xs text-slate-600">{currentSign.summary}</p>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center">
                <p className="text-xs text-slate-500">
                  Perform this sign from memory without peeking!
                </p>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setShowHint(true)}
                disabled={showHint}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                {showHint ? 'Hint shown' : 'Show Hint'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentSign) return;
                  if (roundPassedScore !== null) {
                    advance({
                      signId: currentSign.id,
                      passed: true,
                      usedHint: showHint,
                      score: roundPassedScore,
                    });
                  } else {
                    advance({
                      signId: currentSign.id,
                      passed: false,
                      usedHint: showHint,
                      score: evaluation?.score ?? 0,
                    });
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <SkipForward className="h-3.5 w-3.5" />
                {roundPassedScore !== null ? 'Next' : 'Skip'}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Live Check</span>
              <span className="font-display text-lg font-bold text-slate-900">
                {evaluation ? `${evaluation.score}%` : '—'}
              </span>
            </div>
            <FingerCoach
              feedback={evaluation?.fingerFeedback ?? null}
              globalTips={evaluation?.globalTips}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
