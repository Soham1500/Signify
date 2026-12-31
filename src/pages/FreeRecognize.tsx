import { useCallback, useRef, useState } from 'react';
import { Delete, Space, Trash2, Volume2, Sparkles } from 'lucide-react';
import { SignIllustration } from '../components/SignIllustration';
import { WebcamStage } from '../components/WebcamStage';
import { FINGER_NAMES } from '../cv/features';
import type {
  ClassificationCandidate,
  HandFeatures,
  UserSettings,
} from '../types/sign';
import { speakText } from '../utils/sound';

interface FreeRecognizeProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onPracticeSign: (signId: string) => void;
}

export function FreeRecognize({
  settings,
  onUpdateSettings,
  onPracticeSign,
}: FreeRecognizeProps) {
  const [candidates, setCandidates] = useState<ClassificationCandidate[]>([]);
  const [features, setFeatures] = useState<HandFeatures | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [autoType, setAutoType] = useState(true);
  const [transcript, setTranscript] = useState('');

  const stableRef = useRef<{ id: string; since: number; committed: boolean }>({
    id: '',
    since: 0,
    committed: false,
  });

  const handleClassify = useCallback(
    (top: ClassificationCandidate[], feat: HandFeatures | null, detected: boolean) => {
      setCandidates(top);
      setFeatures(feat);
      setHandDetected(detected);

      if (!detected || top.length === 0 || !autoType) {
        stableRef.current = { id: '', since: 0, committed: false };
        return;
      }

      const best = top[0];
      if (best.score < 78) {
        stableRef.current = { id: '', since: 0, committed: false };
        return;
      }

      const now = performance.now();
      if (stableRef.current.id !== best.signId) {
        stableRef.current = { id: best.signId, since: now, committed: false };
      } else if (!stableRef.current.committed && now - stableRef.current.since >= 1100) {
        stableRef.current.committed = true;
        const token = best.signId === 'ILY' ? ' ❤ ' : best.signId;
        setTranscript((prev) => prev + token);
      }
    },
    [autoType],
  );

  const top = candidates[0];

  return (
    <div className="space-y-5 animate-pop-in">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Free Sign Recognition
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Perform any static ASL letter, number, or ILY — Signify predicts your top matches and lets you fingerspell words live.
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm">
          <input
            type="checkbox"
            checked={autoType}
            onChange={(e) => setAutoType(e.target.checked)}
            className="h-4 w-4 rounded accent-teal-600"
          />
          Auto-type held signs
        </label>
      </header>

      {/* Fingerspelling Transcript Bar */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Fingerspelling Output
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTranscript((p) => p + ' ')}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Space className="h-3.5 w-3.5" />
              Space
            </button>
            <button
              type="button"
              onClick={() => setTranscript((p) => p.slice(0, -1))}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Delete className="h-3.5 w-3.5" />
              Backspace
            </button>
            <button
              type="button"
              disabled={!transcript.trim()}
              onClick={() => speakText(transcript.replace(/❤/g, 'I love you'))}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100 disabled:opacity-40"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Speak
            </button>
            <button
              type="button"
              disabled={!transcript}
              onClick={() => setTranscript('')}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>
        <div className="mt-3 min-h-[56px] rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 font-display text-2xl font-bold tracking-[0.14em] text-slate-900">
          {transcript || (
            <span className="font-sans text-sm font-normal tracking-normal text-slate-400">
              Hold a sign steady for 1 second to append it here…
            </span>
          )}
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <WebcamStage
          mode="classify"
          mirror={settings.mirrorCamera}
          showGhost={false}
          showSkeleton={settings.showSkeleton}
          autoStart={true}
          onToggleMirror={() => onUpdateSettings({ mirrorCamera: !settings.mirrorCamera })}
          onToggleSkeleton={() => onUpdateSettings({ showSkeleton: !settings.showSkeleton })}
          onClassify={handleClassify}
        />

        {/* Predictions + Live Finger Telemetry */}
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Top Matches
              </span>
              {handDetected && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                  <Sparkles className="h-3.5 w-3.5" />
                  Live
                </span>
              )}
            </div>

            {top ? (
              <div className="mt-4 space-y-4">
                {/* Best Prediction */}
                <div className="flex items-center gap-4 rounded-2xl border border-teal-200 bg-teal-50/50 p-3">
                  <SignIllustration signId={top.signId} size="sm" />
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-teal-700">Best match</div>
                    <div className="font-display text-3xl font-bold text-slate-900">
                      {top.label}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-bold text-white">
                        {top.score}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onPracticeSign(top.signId)}
                        className="text-xs font-semibold text-teal-800 underline decoration-teal-300 underline-offset-2 hover:text-teal-950"
                      >
                        Open lesson
                      </button>
                    </div>
                  </div>
                </div>

                {/* Top 3 bars */}
                <div className="space-y-2.5">
                  {candidates.map((c, idx) => (
                    <div key={c.signId}>
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                        <span className={idx === 0 ? 'text-slate-900' : 'text-slate-600'}>
                          #{idx + 1} {c.label}
                        </span>
                        <span className="text-slate-500">{c.score}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-150 ${
                            idx === 0 ? 'bg-teal-600' : 'bg-slate-300'
                          }`}
                          style={{ width: `${c.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
                <p className="text-sm font-medium text-slate-600">
                  Start the camera or upload a photo
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Tip: Good lighting and holding your hand near shoulder level give the cleanest readings.
                </p>
              </div>
            )}
          </div>

          {/* Live Finger States */}
          <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Hand Feature Readout
              </span>
              {features && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                  Dir: {features.pointingDir}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-5 gap-1.5">
              {FINGER_NAMES.map((finger) => {
                const st = features?.fingerStates[finger] ?? '—';
                const active = st === 'extended';
                return (
                  <div
                    key={finger}
                    className={`rounded-xl border px-1.5 py-2 text-center transition-colors ${
                      active
                        ? 'border-teal-200 bg-teal-50 text-teal-900'
                        : 'border-slate-100 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wide">
                      {finger.slice(0, 3)}
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold capitalize">{st}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
