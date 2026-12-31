# Signify — AI-Powered ASL Sign Language Learning & Recognition System

Interactive browser-based **American Sign Language (ASL)** learning studio powered by **React**, **TypeScript**, **Tailwind CSS**, and **MediaPipe Tasks Vision (`HandLandmarker`)**.

Everything runs **100% locally in the browser** — no Python backend required, and your webcam frames never leave your device.

## Quick Start

```powershell
cd signify
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

### Commands

- `npm run dev` — Start the development server
- `npm run build` — Type-check and build production bundle to `dist/`
- `npm run preview` — Preview the production build locally
- `npx vitest run` — Run the 43-test unit suite verifying ASL evaluation, mirroring, confusable pairs, classification, and dynamic motion tracking

## What's Included

- **40 curated ASL signs** across 4 modules:
  - **Starter Alphabet** (10 clearest signs): `A, B, C, D, F, I, L, O, V, Y`
  - **Numbers 0–9**: including ASL `3` (thumb + index + middle) and `6–9` thumb-touch progression
  - **Complete Alphabet** (16 remaining letters): `E, G, H, J, K, M, N, P, Q, R, S, T, U, W, X, Z`
  - **Everyday Words**: `I Love You (ILY)`, `Hello`, `Yes`, `No`
- **Mirror Practice Studio**: Side-by-side live webcam feed with color-coded 21-landmark skeleton overlay, translucent target **Guide** ghost overlay, radial hold-to-confirm mastery ring, real-time **5-finger coach**, and a **Hide to test memory** toggle.
- **No-Webcam Photo Testing**: Upload any hand photo to run real MediaPipe inference and inspect scoring & coaching feedback even on desktops without a camera.
- **Free Sign Recognition & Fingerspelling Builder**: Real-time top-3 classification across static ASL signs, auto-type fingerspelling output ribbon, and Text-to-Speech **Speak** button.
- **Random Sign Challenge (Quiz)**: 5- or 10-round recall challenge with optional hints, streak bonus XP, and review shortcuts.
- **Progress & Analytics**: Local persistence (`localStorage`) for XP, levels, streaks, 7-day activity chart, per-module completion bars, hardest signs, and a 40-sign mastery heatmap.
- **About / Academic Overview**: Project abstract, pipeline breakdown, honest static vs. dynamic sign notes, and future roadmap.

## Local Offline Assets

MediaPipe's WASM runtimes and `hand_landmarker.task` float16 model are bundled inside `public/mediapipe/wasm/` and `public/models/hand_landmarker.task` (with automatic CDN fallback if removed).

## Architecture

```text
src/
├── cv/
│   ├── features.ts        # Palm-scale & handedness-invariant 3D geometric features
│   ├── evaluator.ts       # Per-finger scorer, coaching hints & top-N classifier
│   ├── motionTracker.ts   # Sliding-window trail scorer for J, Z, HELLO, YES, NO
│   ├── handLandmarker.ts  # MediaPipe HandLandmarker loader (local + CDN fallback)
│   └── overlay.ts         # Mirrored canvas skeleton & dynamic motion trail renderer
├── data/
│   ├── modules.ts         # 4 structured learning modules
│   ├── signs.ts           # 40 ASL sign definitions, rules & coaching copy
│   └── signPoses.ts       # Anatomical 21-point 2D poses for SVG hand illustrations
├── components/            # Layout, SignIllustration, WebcamStage, FingerCoach, ProgressRing
├── pages/                 # Dashboard, Learn, Practice, FreeRecognize, Quiz, Progress, About
├── store/progress.ts      # localStorage progress, XP, streaks & settings hook
└── utils/sound.ts         # Web Audio success chime & Web Speech synthesis
```
