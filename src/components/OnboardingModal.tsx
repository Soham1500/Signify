import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Cpu,
  FileText,
  Hand,
  Languages,
  Lightbulb,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { useSharedCamera } from '../store/camera';
import { SignIllustration } from './SignIllustration';

interface OnboardingModalProps {
  open: boolean;
  userName?: string | null;
  onComplete: (nextAction?: 'learn' | 'contact') => void;
}

const TOTAL_STEPS = 5;

export function OnboardingModal({ open, userName, onComplete }: OnboardingModalProps) {
  const sharedCamera = useSharedCamera();
  const [step, setStep] = useState(0);
  const [cameraNote, setCameraNote] = useState<string | null>(null);

  if (!open) return null;

  const firstName = userName?.trim().split(/\s+/)[0] || '';
  const isLast = step === TOTAL_STEPS - 1;

  const finish = (nextAction?: 'learn' | 'contact') => {
    setStep(0);
    setCameraNote(null);
    onComplete(nextAction);
  };

  const handleEnableCameraAndStart = async () => {
    setCameraNote(null);
    const s = await sharedCamera.ensureStream();
    if (s) {
      finish('learn');
    } else {
      setCameraNote(
        'Camera was not enabled right now — you can still start and upload photos or enable it anytime from the banner.',
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Signify guide"
    >
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl animate-pop-in">
        {/* Top Progress Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Hand className="h-4 w-4" />
            </div>
            <span className="font-display text-sm font-bold text-slate-900">
              How Signify Works
            </span>
            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 ring-1 ring-teal-200">
              {step + 1} / {TOTAL_STEPS}
            </span>
          </div>
          <button
            type="button"
            onClick={() => finish()}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-800"
          >
            Skip
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {step === 0 && (
            <div className="space-y-5 text-center">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                <Sparkles className="h-3.5 w-3.5" />
                {firstName ? `Welcome, ${firstName}!` : 'Welcome to Signify!'}
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Learn ASL with live AI feedback
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                  Signify doesn&apos;t just show pictures — it watches your hands through your camera, checks each finger, and coaches you until you nail the sign. Here&apos;s a quick 30-second tour.
                </p>
              </div>
              <div className="mx-auto grid max-w-sm grid-cols-3 gap-2.5">
                {[
                  { id: 'A', label: 'Letter A' },
                  { id: 'ILY', label: 'I Love You' },
                  { id: 'V', label: 'Letter V' },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50 p-2.5"
                  >
                    <div className="flex h-20 w-18 items-center justify-center rounded-xl bg-white p-1 shadow-xs">
                      <SignIllustration signId={item.id} size="sm" className="h-18 w-16" />
                    </div>
                    <span className="mt-1.5 text-[11px] font-bold text-slate-700">{item.label}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Works on both the website and the Android app — your XP, streak, and progress stay synced automatically.
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Everything you can practice
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Use the sidebar (or bottom tabs on phone) to jump between modes:
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-teal-100 bg-teal-50/60 p-4">
                  <BookOpen className="h-5 w-5 text-teal-700" />
                  <h3 className="mt-2 font-display text-sm font-bold text-slate-900">
                    Lessons (66 ASL Signs)
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Alphabet A–Z, numbers 0–9, greetings, pronouns, questions, feelings &amp; actions with step-by-step coaching.
                  </p>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
                  <FileText className="h-5 w-5 text-emerald-700" />
                  <h3 className="mt-2 font-display text-sm font-bold text-slate-900">
                    500 Sentences + PDF/TXT
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Study 10 everyday categories with Read Aloud speech, or upload your own PDF/text file to practice custom lines.
                  </p>
                </div>
                <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
                  <Languages className="h-5 w-5 text-sky-700" />
                  <h3 className="mt-2 font-display text-sm font-bold text-slate-900">
                    Text to Sign Tutor
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Type any sentence to see the sign sequence, meanings, ASL Gloss order, and practice it live step by step.
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4">
                  <Trophy className="h-5 w-5 text-amber-700" />
                  <h3 className="mt-2 font-display text-sm font-bold text-slate-900">
                    Free Sign &amp; Challenge
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Hold up any sign for live top-3 guessing, or take timed Challenge quizzes to lock in muscle memory.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  How the AI checks your hands
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Behind the scenes, Signify uses a fast 2-stage computer vision engine right inside your device:
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold text-white">
                    1
                  </div>
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                      <Cpu className="h-4 w-4 text-teal-700" />
                      21 Hand Landmarks Detected
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      MediaPipe tracks your wrist, knuckles, and fingertips in real time to build a 3D skeleton overlay.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-bold text-white">
                    2
                  </div>
                  <div>
                    <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Finger-by-Finger Scoring
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Signify checks curl, spread, thumb position, palm angle, and motion paths — telling you the exact finger to tweak to reach a match.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs leading-relaxed text-emerald-950">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                <span>
                  <strong>100% private camera:</strong> All tracking runs locally on your phone or laptop. Video frames are never recorded or uploaded to any server.
                </span>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Key things to know for best results
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  A few quick tips make sign recognition dramatically faster and smoother:
                </p>
              </div>
              <ul className="space-y-2.5 text-sm text-slate-700">
                <li className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <Sun className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
                  <div>
                    <strong className="text-slate-900">Good front lighting &amp; clear frame:</strong> Keep one hand visible around chest height with light facing you (avoid bright windows directly behind you).
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <Camera className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                  <div>
                    <strong className="text-slate-900">Allow camera once:</strong> Signify shares one camera stream across Lessons, Sentences, Free Sign, and Quizzes — so you won&apos;t get prompted before every sign.
                  </div>
                </li>
                <li className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <strong className="text-slate-900">Static vs. Motion &amp; Auto-Next:</strong> Hold static signs (like A, B, L) steady briefly; for moving signs (like J, Z, Hello), follow the <strong>animated arrow &amp; ghost hand</strong>. Once matched, Auto-Next advances automatically!
                  </div>
                </li>
              </ul>
              <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                <strong>Honest note:</strong> Some ASL signs share identical handshapes (like <code>O / 0</code>, <code>V / 2</code>, <code>F / 9</code>) and real-world signing also uses facial cues and both hands — watch the lesson notes for those cues.
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  You&apos;re ready to start signing!
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                  Track your streaks and weak signs in <strong>Progress</strong>, grab the Android APK or installable Web App in <strong>Get App</strong>, and reach out anytime via <strong>Contact Us</strong>.
                </p>
              </div>
              <div className="flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  disabled={sharedCamera.requesting}
                  onClick={handleEnableCameraAndStart}
                  className="inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-teal-700 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
                >
                  {sharedCamera.requesting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  {sharedCamera.stream
                    ? 'Start First Lesson'
                    : sharedCamera.requesting
                      ? 'Requesting Camera…'
                      : 'Allow Camera Once & Start'}
                </button>
                {cameraNote && (
                  <p className="max-w-md rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {cameraNote}
                  </p>
                )}
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => finish('learn')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Skip Camera &amp; Explore
                  </button>
                  <button
                    type="button"
                    onClick={() => finish('contact')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <Mail className="h-3.5 w-3.5 text-teal-700" />
                    Contact Us
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                You can replay this guide anytime from the About or Contact page.
              </p>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 disabled:invisible"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          {/* Dots */}
          <div className="flex items-center gap-1.5" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Go to step ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === step ? 'w-6 bg-teal-700' : 'w-2 bg-slate-300 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          {isLast ? (
            <button
              type="button"
              onClick={() => finish()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-slate-800"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-teal-800"
            >
              Next
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
