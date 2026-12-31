import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  MapPin,
  RotateCcw,
  Smile,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { FingerCoach } from '../components/FingerCoach';
import { SignIllustration } from '../components/SignIllustration';
import { WebcamStage } from '../components/WebcamStage';
import { MODULE_MAP } from '../data/modules';
import { SIGN_MAP, SIGNS } from '../data/signs';
import type { EvaluationResult, FingerName, UserProgressState, UserSettings } from '../types/sign';
import { playSuccessChime } from '../utils/sound';

interface PracticeProps {
  signId: string;
  progress: UserProgressState;
  onSelectSign: (signId: string) => void;
  onBack: () => void;
  onRecordPractice: (signId: string, score: number, masteredNow: boolean, xp: number) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

export function Practice({
  signId,
  progress,
  onSelectSign,
  onBack,
  onRecordPractice,
  onUpdateSettings,
}: PracticeProps) {
  const sign = SIGN_MAP[signId] ?? SIGNS[0];
  const mod = MODULE_MAP[sign.moduleId];
  const currentIdx = SIGNS.findIndex((s) => s.id === sign.id);
  const prevSign = currentIdx > 0 ? SIGNS[currentIdx - 1] : null;
  const nextSign = currentIdx < SIGNS.length - 1 ? SIGNS[currentIdx + 1] : null;

  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [matchedScore, setMatchedScore] = useState<number | null>(null);
  const [hideDemo, setHideDemo] = useState(false);
  const [activeTab, setActiveTab] = useState<'coach' | 'guide'>('coach');
  const [attemptKey, setAttemptKey] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const autoNextTimerRef = useRef<number | null>(null);

  // Reset UI when switching signs
  useEffect(() => {
    if (autoNextTimerRef.current !== null) {
      window.clearTimeout(autoNextTimerRef.current);
      autoNextTimerRef.current = null;
    }
    setEvaluation(null);
    setMatchedScore(null);
    setHideDemo(false);
  }, [sign.id]);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current !== null) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, []);

  const handleEval = useCallback((ev: EvaluationResult | null) => {
    setEvaluation(ev);
  }, []);

  const handleHoldComplete = useCallback(
    (score: number) => {
      setMatchedScore(score);
      playSuccessChime(progress.settings.soundEnabled);
      onRecordPractice(sign.id, score, true, sign.xpReward);
      if (autoNext && nextSign) {
        autoNextTimerRef.current = window.setTimeout(() => {
          onSelectSign(nextSign.id);
        }, 1000);
      }
    },
    [autoNext, nextSign, onRecordPractice, onSelectSign, progress.settings.soundEnabled, sign.id, sign.xpReward],
  );

  const retry = () => {
    setMatchedScore(null);
    setEvaluation(null);
    setAttemptKey((k) => k + 1);
  };

  const fingerHighlights: Partial<Record<FingerName, 'ok' | 'warn' | 'fix'>> | undefined = evaluation
    ? Object.fromEntries(evaluation.fingerFeedback.map((f) => [f.finger, f.status]))
    : undefined;

  const sp = progress.signs[sign.id];

  return (
    <div className="space-y-5 animate-pop-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
            aria-label="Back to lessons"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: mod?.accent ?? '#0F766E' }}
              >
                {mod?.title}
              </span>
              {sign.type === 'dynamic' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-700 ring-1 ring-orange-200">
                  <Zap className="h-3 w-3" />
                  Motion Sign
                </span>
              )}
              {sign.handsRequired === 2 && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  2 Hands in ASL
                </span>
              )}
              {sp?.mastered && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-3 w-3" />
                  Mastered
                </span>
              )}
            </div>
            <h1 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-slate-900">
              {sign.label}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-600">
            <input
              type="checkbox"
              checked={autoNext}
              onChange={(e) => setAutoNext(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-teal-600"
            />
            Auto-next
          </label>
          <button
            type="button"
            onClick={() => onUpdateSettings({ soundEnabled: !progress.settings.soundEnabled })}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title={progress.settings.soundEnabled ? 'Mute sound chimes' : 'Enable sound chimes'}
          >
            {progress.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
          <button
            type="button"
            disabled={!prevSign}
            onClick={() => prevSign && onSelectSign(prevSign.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {prevSign?.displayGlyph ?? 'Prev'}
          </button>
          <button
            type="button"
            disabled={!nextSign}
            onClick={() => nextSign && onSelectSign(nextSign.id)}
            className="inline-flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-40"
          >
            {nextSign?.displayGlyph ?? 'Next'}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mastery Banner */}
      {matchedScore !== null && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-5 shadow-sm sm:flex-row sm:items-center animate-pop-in">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-sm">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-bold text-emerald-950">
                  Nice! You nailed {sign.label}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-200/70 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                  <Sparkles className="h-3 w-3" />+{sp?.mastered ? Math.max(5, Math.round(sign.xpReward * 0.25)) : sign.xpReward} XP
                </span>
              </div>
              <p className="text-xs text-emerald-800">
                Similarity score: <span className="font-bold">{matchedScore}%</span> • Your best: {Math.max(matchedScore, sp?.bestScore ?? 0)}%
                {autoNext && nextSign ? ` • Moving to ${nextSign.label}…` : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Practice Again
            </button>
            {nextSign && (
              <button
                type="button"
                onClick={() => onSelectSign(nextSign.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Next: {nextSign.label}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mirror Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        {/* Left: Live Webcam Stage */}
        <div className="space-y-3">
          <WebcamStage
            mode="practice"
            targetSign={sign}
            stepKey={`${sign.id}-${attemptKey}`}
            mirror={progress.settings.mirrorCamera}
            autoStart={true}
            showGhost={progress.settings.showGhost && !hideDemo}
            showSkeleton={progress.settings.showSkeleton}
            onToggleMirror={() =>
              onUpdateSettings({ mirrorCamera: !progress.settings.mirrorCamera })
            }
            onToggleGhost={() => onUpdateSettings({ showGhost: !progress.settings.showGhost })}
            onToggleSkeleton={() =>
              onUpdateSettings({ showSkeleton: !progress.settings.showSkeleton })
            }
            onEvaluation={handleEval}
            onHoldComplete={handleHoldComplete}
          />
          <p className="px-1 text-xs text-slate-500">
            Hold the sign steady at <span className="font-semibold text-slate-700">82%+ similarity</span> until the green ring completes to mark it mastered.
          </p>
        </div>

        {/* Right: Reference Hand & Live Finger Coach */}
        <div className="space-y-4">
          {/* Reference Demonstration Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Reference Demo
              </span>
              <button
                type="button"
                onClick={() => setHideDemo((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-200"
              >
                {hideDemo ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {hideDemo ? 'Reveal' : 'Hide to test memory'}
              </button>
            </div>

            {hideDemo ? (
              <div className="flex h-48 flex-col items-center justify-center bg-slate-50 px-6 text-center">
                <EyeOff className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700">Memory Mode Active</p>
                <p className="mt-1 text-xs text-slate-500">
                  Perform <span className="font-bold">{sign.label}</span> from memory! Click Reveal anytime for a hint.
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center bg-gradient-to-b from-teal-50/50 to-white px-4 py-4 sm:flex-row sm:items-center sm:gap-4">
                <div className="shrink-0">
                  <SignIllustration
                    signId={sign.id}
                    size="md"
                    animateMotion={true}
                    highlightFingers={fingerHighlights}
                  />
                </div>
                <div className="mt-3 flex-1 space-y-2 sm:mt-0">
                  {sign.meaning && (
                    <div className="rounded-xl bg-teal-50/70 px-3 py-2 text-xs leading-relaxed text-teal-950 ring-1 ring-teal-100">
                      <span className="font-bold text-teal-800">Meaning: </span>
                      {sign.meaning}
                    </div>
                  )}
                  <div className="rounded-xl bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 ring-1 ring-slate-200/80">
                    <span className="font-bold text-slate-900">Handshape: </span>
                    {sign.summary}
                  </div>
                  <div className="rounded-xl bg-white px-3 py-2 text-xs leading-relaxed text-slate-700 ring-1 ring-slate-200/80">
                    <span className="font-bold text-slate-900">Movement: </span>
                    {sign.rules.motionHint ?? 'Hold steady in front of the camera until the green ring fills.'}
                  </div>
                  {(sign.bodyLocation || sign.facialCue) && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {sign.bodyLocation && sign.bodyLocation !== 'neutral' && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-semibold capitalize text-teal-800 ring-1 ring-teal-200">
                          <MapPin className="h-3 w-3" />
                          {sign.bodyLocation}
                        </span>
                      )}
                      {sign.facialCue && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                          <Smile className="h-3 w-3 shrink-0" />
                          {sign.facialCue}
                        </span>
                      )}
                    </div>
                  )}
                  {sign.sharedWith && (
                    <p className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-600">
                      {sign.sharedWith}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Live Feedback / Step-by-Step Guide Switcher */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('coach')}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'coach'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Live Finger Coach
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guide')}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-all ${
                  activeTab === 'guide'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Steps & Tips
              </button>
            </div>

            {activeTab === 'coach' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Match Score</span>
                  <span
                    className={`font-display text-2xl font-bold ${
                      !evaluation
                        ? 'text-slate-300'
                        : evaluation.score >= 82
                          ? 'text-emerald-600'
                          : evaluation.score >= 58
                            ? 'text-amber-500'
                            : 'text-rose-500'
                    }`}
                  >
                    {evaluation ? `${evaluation.score}%` : '—'}
                  </span>
                </div>
                <FingerCoach
                  feedback={evaluation?.fingerFeedback ?? null}
                  globalTips={evaluation?.globalTips}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <ol className="space-y-2">
                  {sign.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-800">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Common mistake
                  </div>
                  <p className="mt-1 leading-relaxed">{sign.commonMistake}</p>
                </div>
                {sign.tip && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-900">
                    <div className="flex items-center gap-1.5 font-semibold text-sky-800">
                      <Lightbulb className="h-3.5 w-3.5" />
                      Pro tip
                    </div>
                    <p className="mt-1 leading-relaxed">{sign.tip}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
