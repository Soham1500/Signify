# Signify — AI-Powered ASL Sign Language Learning & Recognition System

**Signify** is an interactive, browser-based **American Sign Language (ASL)** learning tutor that teaches 40 foundational ASL signs and uses real-time computer vision to check whether you are forming them accurately through your webcam.

Everything runs **100% locally in the browser** using **React**, **TypeScript**, **Tailwind CSS**, and **Google MediaPipe Tasks Vision (`HandLandmarker`)**. No backend server is required, and webcam frames never leave your device.

---

## Table of Contents

- [Project Overview & Abstract](#project-overview--abstract)
- [Key Features](#key-features)
- [ASL Curriculum (40 Signs)](#asl-curriculum-40-signs)
- [How Sign Recognition Works](#how-sign-recognition-works)
- [Honest Accuracy Notes & Limitations](#honest-accuracy-notes--limitations)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Offline Assets & Privacy](#offline-assets--privacy)
- [Supabase Auth, Cloud Sync & Admin Users Setup](#supabase-auth-cloud-sync--admin-users-setup)
- [Testing & Verification](#testing--verification)
- [Deploying Online for Free](#deploying-online-for-free)
- [Future Scope & ML Upgrade Path](#future-scope--ml-upgrade-path)

---

## Project Overview & Abstract

### Problem Statement
Most sign language learning tools rely on passive images or videos. Learners can see a demonstration, but without a tutor watching them practice, they rarely know whether their handshape, finger spread, orientation, or thumb placement is actually correct.

### Proposed Solution
**Signify** acts like an interactive personal ASL practice tutor in the browser:
1. Learners browse structured lessons with anatomically clear SVG hand demonstrations and step-by-step instructions.
2. They open **Mirror Practice Studio**, turn on their webcam (or upload a hand photo if no camera is available), and perform the target sign.
3. MediaPipe extracts **21 3D hand landmarks** in real time, a geometric evaluator scores every finger individually, and the interface highlights exactly which fingers are aligned (`green`), close (`amber`), or need adjustment (`rose`) with specific correction hints.
4. Gamified XP, streaks, daily goals, quizzes, and a mastery heatmap keep practice consistent.

---

## Key Features

- **Dashboard:** Daily XP goal ring, streak & level progress, KPI cards (`Signs Mastered`, `Current Streak`, `Total XP`, `Best Challenge`), 4 curriculum module cards, and quick-review recommendations.
- **Interactive Lessons (40 Signs):** Filter by module, mastery status (`All`, `To master`, `Mastered`, `Motion signs`), or search by name/description. Each card uses a custom 21-point procedural SVG hand illustration — including peeking-thumb markers on `T`, `N`, and `M`, side/downward palms on `G`, `H`, `P`, and `Q`, pinch-contact rings on `D`, `F`, `O`, `0`, `6–9`, and animated dashed arrows on motion signs.
- **Mirror Practice Studio:**
  - Mirrored webcam feed with pixel-aligned color-coded **21-landmark skeleton overlay**.
  - Toggleable translucent **Guide** (reference ghost outline overlaid onto your video feed).
  - **Hold-to-confirm** radial mastery ring so brief accidental frames do not count as a match.
  - **Live Finger Coach** with per-finger status (`Thumb`, `Index`, `Middle`, `Ring`, `Pinky`), detected state (`extended`, `half`, `curved`, `curled`, `hooked`), and actionable tips.
  - **Steps & Tips** tab with step-by-step instructions, common mistake callouts, and memory tricks.
  - **Hide to test memory** toggle to practice recall without peeking.
  - **No-camera fallback:** Upload any hand photo (`Photo` / `Test Hand Photo`) to run real MediaPipe `IMAGE` inference and inspect scoring and feedback.
  - Subtle **Web Audio** success chime (muteable).
- **Free Sign Recognition & Fingerspelling Builder:** Continuously predicts the top 3 matching static ASL signs with confidence bars, displays a live 5-finger telemetry readout and pointing direction, auto-types held signs (`>= 78%` for `1.1s`) into an output ribbon, and supports `Space`, `Backspace`, `Clear`, and **Speak** (Web Speech API text-to-speech).
- **Random Sign Challenge (Quiz):** 5- or 10-round recall quiz across `Starter Alphabet`, `Numbers 0–9`, `Complete Alphabet`, or `Mixed Challenge`. Prompts show only the sign name until you request a hint, awarding bonus XP and linking missed signs straight back to Practice Studio.
- **Progress & Analytics:** Persisted locally in `localStorage` (`signify_progress_v1`) with a configurable daily XP goal (`50–250 XP`), 7-day XP activity chart, module completion bars, most challenging signs list, 40-sign mastery heatmap, and inline-confirmed reset.
- **About / Academic Overview:** Built-in project summary covering problem statement, CV pipeline, static vs. dynamic scope, privacy, and roadmap.
- **Responsive Navigation:** Desktop sidebar and mobile top bar + bottom navigation.
- **User Accounts, Cloud Sync & Owner Admin View (Supabase):**
  - Login-required **Sign In / Create Account / Forgot Password** screen with **Email/Password** and **Google Sign-In**.
  - Automatic `profiles` & `user_progress` Postgres records created via database trigger on every signup.
  - Per-user `localStorage` caching + debounced cloud sync for XP, streaks, mastered signs, quiz scores, and settings.
  - Owner-only **Users** Admin tab (protected by Postgres Row Level Security) showing total registered users, active today / 7 days, combined mastered signs, searchable table, and **Export CSV**.

---

## ASL Curriculum (40 Signs)

| Module | Difficulty | Count | Signs Included | Notes |
| --- | --- | :---: | --- | --- |
| **Starter Alphabet** | Beginner | 10 | `A, B, C, D, F, I, L, O, V, Y` | Clearest one-handed static ASL shapes for fast onboarding |
| **Numbers 0–9** | Beginner–Intermediate | 10 | `0, 1, 2, 3, 4, 5, 6, 7, 8, 9` | Uses canonical ASL `3` (thumb + index + middle) and thumb-touch progression `6–9` |
| **Complete Alphabet** | Intermediate | 16 | `E, G, H, J*, K, M, N, P, Q, R, S, T, U, W, X, Z*` | Adds thumb-tuck fist letters (`M, N, S, T`), sideways/downward pairs (`G/Q`, `K/P`), crossed `R`, hooked `X`, and motion letters `J, Z` |
| **Everyday Words** | Beginner–Advanced | 4 | `ILY`, `HELLO*`, `YES*`, `NO*` | Iconic static `I Love You` plus dynamic salute/nod/pinch words |

- `*` **Dynamic / motion signs (`5`):** `J`, `Z`, `HELLO`, `YES`, and `NO` track both the required handshape and movement path over a rolling `2.4s` window.
- **Shared canonical handshapes:** `O` & `0`, `V` & `2`, and `F` & `9` intentionally share identical ASL handshapes and are labeled accordingly (and grouped in Free Sign classification as `O / 0`, `V / 2`, and `F / 9`).

---

## How Sign Recognition Works

Signify uses a **two-stage pipeline** running entirely in the browser:

```mermaid
flowchart LR
    A["Webcam / Uploaded Photo"] --> B["Stage 1: MediaPipe HandLandmarker (float16 neural net)"]
    B --> C["21 3D Hand Landmarks (x, y, z)"]
    C --> D["Stage 2a: Geometric Feature Extractor (features.ts)"]
    C --> E["Stage 2b: Motion Tracker 2.4s Window (motionTracker.ts)"]
    D --> F["Rule-Based Evaluator & Top-3 Classifier (evaluator.ts)"]
    E --> F
    F --> G["Similarity Score %, Finger-by-Finger Coach & Color-Coded Skeleton Overlay"]
```

### Stage 1 — Pre-trained Deep Learning Hand Tracker (`src/cv/handLandmarker.ts`)
- Uses Google's **MediaPipe Tasks Vision `HandLandmarker`** (`hand_landmarker.task`, float16) with WebGL `GPU` delegate and automatic `CPU` fallback.
- Tracks 1 hand (`minHandDetectionConfidence: 0.55`, `minHandPresenceConfidence: 0.5`, `minTrackingConfidence: 0.5`) and outputs 21 normalized 3D landmarks `(x, y, z)`.
- Supports both `VIDEO` mode (live webcam loop via `requestAnimationFrame`) and `IMAGE` mode (uploaded photos).

### Stage 2 — Explainable Geometric Evaluator & Motion Tracker
- **`src/cv/features.ts`:** Normalizes coordinates by palm size (`wrist → middle MCP`) so camera distance does not break scoring, and computes:
  - Per-finger 3D curl angles (MCP/PIP/DIP/IP dot products) and tip-to-wrist ratios → `extended | half | curved | curled | hooked`
  - Pairwise fingertip spreads (`index–middle`, `middle–ring`, `ring–pinky`)
  - Thumb-tip distances to index, middle, ring, and pinky tips
  - Rotation- and handedness-invariant **thumb tuck projection** along the `index MCP → pinky MCP` axis (to separate `A`, `S`, `T`, `N`, `M`, and `K`/`P`)
  - **Index/middle crossing detection** (to separate `R` from `U`/`V`)
  - Dominant pointing direction (`up | down | side`) based on extended non-thumb fingers
- **`src/cv/evaluator.ts`:**
  - Compares extracted features against the target sign's weighted rules in `src/data/signs.ts` to produce a `0–100%` score and actionable coaching message per finger.
  - **Static match threshold:** `score >= 82%` held for `850ms` in Practice Studio (`700ms` in Challenge Quiz).
  - **Dynamic match threshold:** `poseScore >= 68%` and `motionProgress >= 78%` held for `180ms` (final score weighted `45%` handshape + `55%` motion).
- **`src/cv/motionTracker.ts`:** Scores rolling `2.4s` trajectories for `trace-j` (pinky scoop down/side/up), `trace-z` (index horizontal + diagonal reversals), `wave-hello` (flat hand sweep), `nod-yes` (S-fist vertical oscillations), and `pinch-no` (index/middle-to-thumb pinch range).

---

## Honest Accuracy Notes & Limitations

Signify pairs a **real pre-trained CV model** (MediaPipe `HandLandmarker`) with a **rule-based geometric classifier** (not yet a dataset-trained ML classifier for the sign label itself).

- **Why this design works well for an MVP & tutor:**
  - Produces transparent, human-readable **per-finger coaching** (*"Spread your index and middle fingers farther apart"*), whereas a black-box classifier alone only outputs a label.
  - Works immediately with zero training dataset, zero backend, and supports both left and right hands.
- **Where real-world accuracy is limited:**
  - **Thumb-tuck fist letters (`A, S, T, N, M`):** From a single 2D webcam, curled fingers can partially occlude the thumb, making subtle slot differences sensitive to lighting and camera angle.
  - **Depth-heavy / side-angle signs (`C, E, K, O, P, Q, G, H, R`):** Individual hand proportions and slight wrist tilts can cross fixed geometric thresholds.
  - **Dynamic expressions (`HELLO, YES, NO`):** Currently evaluated with handshape + path heuristics only — body/face location (`HELLO` starting near the forehead) and non-manual facial grammar are not yet tracked.
  - **Real-world dataset validation:** The included Vitest suite checks synthetic ideal and mirrored 3D fixtures, not accuracy metrics across diverse human signers.

See [Future Scope & ML Upgrade Path](#future-scope--ml-upgrade-path) for how to combine this coach with a trained ML classifier.

---

## Technology Stack

| Component | Technology | Version |
| --- | --- | --- |
| UI Framework | React + React DOM | `^19.3.1` |
| Language | TypeScript (`strict: true`) | `~7.1.2` |
| Build Tool | Vite (`@vitejs/plugin-react`) | `^8.4.5` (`^6.4.0`) |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` |
| Icons | Lucide React | `^1.98.0` |
| Computer Vision | Google MediaPipe Tasks Vision (`HandLandmarker`) | `^1.5.0` |
| Unit Testing | Vitest | `^5.1.2` |
| Camera / Audio / Speech | Browser MediaDevices (WebRTC), Web Audio API, Web Speech API | Built-in |
| Persistence | Supabase Postgres (`profiles`, `user_progress`) + per-user `localStorage` | `@supabase/supabase-js` |

---

## Project Structure

```text
signify/
├── index.html                        # App title, inline SVG favicon, Outfit + Plus Jakarta Sans fonts
├── package.json                      # Dependencies & npm scripts
├── tsconfig.json                     # Strict TypeScript config
├── vite.config.ts                    # Vite + React + Tailwind v4 plugin config
├── public/
│   ├── mediapipe/wasm/               # Local MediaPipe WASM runtimes
│   └── models/hand_landmarker.task   # Local float16 HandLandmarker model (7.46 MB)
├── src/
│   ├── main.tsx                      # React entry point
│   ├── App.tsx                       # Route state & page shell wiring
│   ├── index.css                     # Tailwind v4 theme tokens & keyframe animations
│   ├── vite-env.d.ts                 # Vite client type declarations
│   ├── types/sign.ts                 # Core TypeScript interfaces
│   ├── data/
│   │   ├── modules.ts                # 4 structured learning modules
│   │   ├── signs.ts                  # 40 ASL sign definitions, rules, steps & mistakes
│   │   └── signPoses.ts              # 21-point 2D poses, thumb-peek markers & motion SVG paths
│   ├── cv/
│   │   ├── handLandmarker.ts         # MediaPipe singleton loader (local first + CDN fallback)
│   │   ├── features.ts               # Scale- & handedness-invariant 3D geometric extractor
│   │   ├── evaluator.ts              # Weighted rule scorer, finger coach & top-3 classifier
│   │   ├── motionTracker.ts          # 2.4s trajectory scorer for J, Z, HELLO, YES, NO
│   │   └── overlay.ts                # Mirrored canvas skeleton & trail renderer
│   ├── store/
│   │   └── progress.ts               # localStorage hook: XP, levels, streaks, daily logs & settings
│   ├── utils/
│   │   └── sound.ts                  # Web Audio chimes & Web Speech synthesis
│   ├── components/
│   │   ├── Layout.tsx                # Sidebar, mobile header & bottom nav
│   │   ├── SignIllustration.tsx      # Procedural anatomical SVG hand renderer (card + ghost modes)
│   │   ├── WebcamStage.tsx           # Camera stream, photo upload tester, ghost & hold ring
│   │   ├── FingerCoach.tsx           # Live 5-finger coaching panel
│   │   └── ProgressRing.tsx          # Reusable SVG radial progress ring
│   └── pages/
│       ├── Dashboard.tsx             # Home dashboard & daily goal
│       ├── Learn.tsx                 # Searchable/filterable 40-sign grid
│       ├── Practice.tsx              # Mirror Practice Studio
│       ├── FreeRecognize.tsx         # Live top-3 recognition & fingerspelling output
│       ├── Quiz.tsx                  # Random Sign Challenge
│       ├── Progress.tsx              # Analytics, 7-day chart & 40-sign heatmap
│       └── About.tsx                 # Academic overview & roadmap
└── tests/
    └── evaluator.test.ts             # 43 Vitest tests for evaluator, mirroring & MotionTracker
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (tested with Node `v22.17.1`) and **npm**
- A modern desktop or mobile browser (Chrome, Edge, Firefox, Safari)
- Optional: A webcam for live sign tracking (without a webcam, you can still test using **Photo** upload)

### Install & Run

```powershell
cd signify
npm install
npx vite --port 5173 --strictPort
```

Open **http://localhost:5173/** in your browser.

> **Windows PowerShell tip:** Run `npx vite --port 5173 --strictPort` (or plain `npm run dev`) instead of `npm run dev -- --port 5173`, because PowerShell can strip `--port` flags when forwarding through `npm` and cause Vite to treat `5173` as a subfolder path.

### Available Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite development server (default port `5173`) |
| `npx vite --port 5173 --strictPort` | Start dev server strictly on port `5173` |
| `npx tsc --noEmit` | Run strict TypeScript type check |
| `npx vitest run` | Run the 43-test unit test suite |
| `npm run build` | Type-check and build the production bundle to `dist/` |
| `npm run preview` | Locally serve the built `dist/` bundle |

---

## Offline Assets & Privacy

- **Zero video uploads:** Webcam video is processed entirely in client-side WebAssembly/WebGL. No frames, audio, or photos are sent to any server.
- **Local progress only:** XP, streaks, daily logs, quiz stats, and settings are stored solely in your browser's `localStorage` under `signify_progress_v1`.
- **Bundled offline CV assets:** `handLandmarker.task` (`7.46 MB`) and MediaPipe's WASM files live in `public/` so the app works without external downloads. If any local asset is missing or unavailable, `src/cv/handLandmarker.ts` automatically falls back to MediaPipe's official CDN URLs.
  *(Note: Google Fonts in `index.html` load when online and fall back cleanly to system sans-serif fonts offline.)*

---

## Supabase Auth, Cloud Sync & Admin Users Setup

Signify uses **Supabase Auth + Postgres** (free tier: up to 50,000 monthly active users) so you can see **every signed-up learner and the total count** in both the Supabase Dashboard and Signify's owner-only **Users** tab.

### 1. Create a Supabase Project & Database Schema
1. Sign up free at **https://supabase.com** and click **New Project**.
2. Open **SQL Editor → New query**, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
   - Creates `public.profiles`, `public.user_progress`, automatic signup triggers (`handle_new_user`), privilege-escalation protection, Row Level Security (RLS) policies, and a safe `get_total_user_count()` RPC (returns only the integer count, zero emails).

### 2. Add Your Environment Variables
Copy `.env.example` to `.env` inside `signify/` (already gitignored!):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

Find both values in **Supabase Dashboard → Project Settings → API Keys** (use only the public `sb_publishable_...` key — legacy `VITE_SUPABASE_ANON_KEY` also works, and **never** put `sb_secret_...` / `service_role` in frontend code).

Restart `npx vite --port 5173 --strictPort` after creating `.env`.

### 3. Enable Google Sign-In *(Optional)*
1. In **Supabase → Authentication → Providers → Google**, toggle **Enable**.
2. Add your Google OAuth Client ID & Secret (Google Cloud Console) and register Supabase's callback URL.
3. Under **Authentication → URL Configuration**, add your local (`http://localhost:5173`) and deployed URLs (e.g., `https://your-app.pages.dev`) to **Site URL** & **Redirect URLs**.

*(Tip: While developing, you can optionally disable **Confirm email** under **Authentication → Providers → Email** so new signups enter instantly without clicking an inbox link.)*

### 4. Promote Yourself to Admin
After signing up in Signify with your own email, run this **once** in Supabase **SQL Editor**:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

Refresh Signify — the owner-only **Users** tab will appear in the sidebar with live counts, sign-up dates, XP/mastery stats, and 1-click **Export CSV**.

*(When deploying to Cloudflare Pages or Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's Environment Variables settings and redeploy.)*

---

## Testing & Verification

Run the automated suite with:

```powershell
npx vitest run
```

**Current status: 43 / 43 tests passing** ([tests/evaluator.test.ts](file:///c:/Users/ASUS/Downloads/Sub1/signify/tests/evaluator.test.ts)):
- Confirms all 40 signs are defined and every static sign (`35` definitions) scores `>= 85%` (`isMatch: true`) on its ideal 3D landmark fixture.
- Confirms left/right symmetry under horizontal mirroring across 16 sample signs (including `A, S, T, N, M, R, U, V, W, 3, 6, ILY`).
- Confirms key confusable ASL pairs score higher on the true sign than its neighbor (`A` vs `S`, `T` vs `M`, `N` vs `A`, `U` vs `V` vs `R`, `K` vs `V`, `G` vs `L` vs `Q`, `P` vs `K`, `C` vs `O`, `W` vs `3`, `I` vs `Y`, `4` vs `5`, `B` vs `4`).
- Confirms top-1 classification in Free Sign mode on 9 distinct handshapes.
- Confirms `MotionTracker` scores `>= 0.8` on synthetic `trace-j`, `trace-z`, `nod-yes`, and `pinch-no` sequences.

Also verified: `npx tsc --noEmit` (0 errors), `npm run build` (clean production build), and visual browser checks across all 7 views and all 40 SVG hand illustrations (`0` console errors, `0` failed requests). Live webcam lighting/angle accuracy should be tested manually with your camera via **Start Camera**.

---

## Deploying Online for Free

Because Signify is a static frontend app, it can be deployed for **\$0/month** with automatic **HTTPS** (required by browsers for `getUserMedia` webcam access):

1. **Cloudflare Pages *(Recommended)*:** Unlimited free bandwidth, fast global CDN, 25 MB per-file limit, works out of the box at `/`.
   - Framework preset: `Vite` | Build command: `npm run build` | Output directory: `dist`
2. **Vercel:** Fast GitHub auto-deploys (`100 GB/month` Hobby tier), works out of the box at `/`.
3. **Netlify:** Supports drag-and-drop `dist/` deploys or GitHub integration (`100 GB/month` free tier).
4. **GitHub Pages:** Subpath hosting (`username.github.io/<repo>/`) requires setting `base: '/<repo>/'` in `vite.config.ts` **and** updating `/mediapipe/wasm` and `/models/hand_landmarker.task` in `src/cv/handLandmarker.ts` to use `import.meta.env.BASE_URL`.

> **Bundle Size Optimization Before Publishing:** The raw `dist/` folder is currently **`70.79 MB`** because `public/mediapipe/wasm/` contains unused `mask_tracker_wasm*` files (`35.14 MB`) and `vision_wasm_module_internal.*` (`13.48 MB`). Keeping only `vision_wasm_internal.*` + `hand_landmarker.task` shrinks your deployed site to **`~21.5 MB`**, making first-load downloads much faster.

Make sure to push **only** the `signify/` directory as its own repository if `signify/` sits inside a parent folder containing other projects.

---

## Future Scope & ML Upgrade Path

1. **Hybrid ML Sign Classifier (Best Accuracy Upgrade):** Keep MediaPipe for 21-landmark detection and keep the rule-based coach for finger-level hints, while adding a trained classifier (e.g., Scikit-learn Random Forest / MLP exported to ONNX, or TensorFlow.js MLP trained on real multi-signer ASL landmark datasets) for label prediction.
2. **In-Browser Dataset Recorder & Trainer:** Record custom webcam landmark samples, train a lightweight k-NN / MLP model right in the browser, and display validation accuracy + a confusion matrix.
3. **Sequence Models for Dynamic Signs & Sentences:** Train an LSTM / GRU / 1D-CNN over 30-frame windows for fluid fingerspelling, continuous phrases, and motion signs.
4. **Non-Manual Markers (Face & Pose):** Add MediaPipe Pose/Face landmarks so body location (e.g., `HELLO` at forehead level) and facial grammar are evaluated alongside hand shapes.
5. **Two-Hand Support & Indian Sign Language (ISL):** Upgrade `numHands: 2` to support ISL's two-handed manual alphabet and multi-sign vocabulary.
6. **Cloud Sync & Educator Mode:** Optional authentication, cloud progress sync, and teacher dashboards to track class mastery.
