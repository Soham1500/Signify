import { Camera, Cpu, Hand, HelpCircle, Mail, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { SignIllustration } from '../components/SignIllustration';

interface AboutProps {
  onReplayGuide?: () => void;
  onOpenContact?: () => void;
}

export function About({ onReplayGuide, onOpenContact }: AboutProps) {
  return (
    <div className="space-y-6 animate-pop-in">
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
          <Sparkles className="h-3.5 w-3.5" />
          Academic Project Overview
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
          Signify — AI-Powered Sign Language Learning & Recognition System
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Most sign language apps only show static pictures or videos — learners never know if their handshape is actually right. Signify acts like an interactive personal tutor: it watches your hand locally through your webcam using MediaPipe&apos;s 21-landmark 3D tracker, scores each finger against canonical American Sign Language (ASL) geometry, and tells you exactly what to adjust.
        </p>

        {(onReplayGuide || onOpenContact) && (
          <div className="mt-5 flex flex-wrap gap-2.5">
            {onReplayGuide && (
              <button
                type="button"
                onClick={onReplayGuide}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-teal-800"
              >
                <HelpCircle className="h-4 w-4" />
                Replay Quick Guide
              </button>
            )}
            {onOpenContact && (
              <button
                type="button"
                onClick={onOpenContact}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Mail className="h-4 w-4 text-teal-700" />
                Contact Us
              </button>
            )}
          </div>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <Camera className="h-5 w-5 text-teal-700" />
            <h2 className="mt-2 font-display text-sm font-bold text-slate-900">1. Webcam Capture</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Runs mirrored WebRTC video right in the browser, or analyzes any uploaded hand photo if no webcam is connected.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <Cpu className="h-5 w-5 text-teal-700" />
            <h2 className="mt-2 font-display text-sm font-bold text-slate-900">2. 21-Landmark Extraction</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              MediaPipe Tasks Vision (<code>HandLandmarker</code>) extracts 3D coordinates for every knuckle and fingertip. Features are palm-scale and handedness normalized.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <Hand className="h-5 w-5 text-teal-700" />
            <h2 className="mt-2 font-display text-sm font-bold text-slate-900">3. Finger-by-Finger Coach</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Evaluates curl angles, spread/crossing (U/V/R), thumb-tuck slots (A/S/T/N/M), pinch contact (F/6–9), orientation (G/Q, K/P), and motion trails (J, Z, Hello, Yes, No).
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold text-slate-900">Scope & Accuracy Notes</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>
                <strong className="text-slate-800">66 ASL signs &amp; Text-to-Sign tutor:</strong> Full A–Z manual alphabet (24 static + J &amp; Z motion), digits 0–9, 30 everyday words/pronouns/phrases (greetings, politeness, WH-questions, needs, feelings, actions), plus a step-by-step Text-to-Sign sequence translator with meanings and fingerspelling.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>
                <strong className="text-slate-800">Honest static vs. dynamic split:</strong> Shared canonical handshapes (O/0, V/2, F/9) are explicitly labeled, and movement signs require tracing the real path.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>
                <strong className="text-slate-800">Privacy first:</strong> Video frames never leave your phone or laptop — MediaPipe runs locally in your browser, while account progress syncs securely to Supabase.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
              <span>
                <strong className="text-slate-800">ASL vs. ISL (Indian learners note):</strong> Signify currently teaches verified <strong>American Sign Language (ASL)</strong> (with Lifeprint / ASL University cross-checks). <strong>Indian Sign Language (ISL)</strong> is a separate language — mostly two-handed for A–Z — and is planned as a dedicated future track with two-hand tracking.
              </span>
            </li>
          </ul>
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>
              All MediaPipe WASM runtimes and the float16 HandLandmarker model are bundled locally under <code>public/</code> with automatic CDN fallback.
            </span>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-teal-700" />
            <h2 className="font-display text-lg font-bold text-slate-900">Future Roadmap</h2>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <SignIllustration signId="ILY" size="sm" className="shrink-0" />
            <ul className="space-y-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              <li>• Two-hand tracking for Indian Sign Language (ISL) and compound ASL vocabulary.</li>
              <li>• Sequence models (LSTM / Transformer) trained on real signer landmark datasets for fluid sentence signing.</li>
              <li>• Facial expression &amp; head-tilt cues (critical non-manual markers in real sign languages).</li>
              <li>• Cloud accounts &amp; teacher classrooms for tracking student cohorts.</li>
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
