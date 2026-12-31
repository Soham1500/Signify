# Antigravity Handoff — Signify (ASL AI Tutor)

> **Purpose:** Concise technical pickup guide so a new Antigravity session can continue working on **Signify** immediately without re-discovering architecture, decisions, verification status, or gotchas.
> For public-facing documentation, see [`README.md`](./README.md).

---

## 1. Quick Snapshot (Where We Left Off)

- **Project path:** `c:\Users\ASUS\Downloads\Sub1\signify`
  *(Note: parent directory `c:\Users\ASUS\Downloads\Sub1` holds a separate, unrelated project — leave parent files untouched!)*
- **Current decisions locked in by user:**
  - **Language:** American Sign Language (`ASL`) — 40 signs (all 26 letters `A–Z`, digits `0–9`, `ILY`, `HELLO`, `YES`, `NO`).
  - **Architecture:** Pure browser React + TypeScript + Tailwind v4 + `@mediapipe/tasks-vision` (`HandLandmarker`), no Python backend.
  - **Auth & User Tracking:** **Supabase Auth + Postgres** (`@supabase/supabase-js`), login **required** before entering app (no guest bypass), **Email/Password + Google OAuth**, **cloud progress sync**, and **owner-only `Users` Admin tab** protected by Postgres RLS.
- **Git state:**
  - Latest commit: `56aa1d1 Initial Signify ASL app`
  - **Uncommitted working-tree changes** (entire Supabase Auth + Admin feature):
    - Modified: `.gitignore`, `README.md`, `package.json`, `package-lock.json`, `src/App.tsx`, `src/components/Layout.tsx`, `src/store/progress.ts`
    - Untracked: `.env.example`, `src/lib/supabase.ts`, `src/pages/AdminUsers.tsx`, `src/pages/AuthPage.tsx`, `src/store/auth.ts`, `src/types/auth.ts`, `supabase/schema.sql`, `HANDOFF.md`
- **Environment state:**
  - `.env` **IS configured** and wired to the live Supabase project **Signify** (`lcfstxeehmfzlwouebfb`, `https://lcfstxeehmfzlwouebfb.supabase.co`, region `eu-west-1`, Postgres `17.12`) using the modern `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`, gitignored).
  - Live Auth check: Email Auth is enabled (`mailer_autoconfirm: false`, email confirmation required). **Google OAuth is currently disabled** (`google: false`).
  - Live DB check: `public.get_total_user_count()` returned `0`; `profiles`/`user_progress` returned `42501 permission denied` for `anon` (expected; opt-in Data API defaults). **Re-run hardened `supabase/schema.sql` in SQL Editor** so `authenticated` has explicit least-privilege `SELECT, INSERT, UPDATE` grants and `private` schema triggers/helpers clear the Supabase security advisor warnings.
- **Last verified build/test status:**
  - `npx tsc --noEmit` → **0 errors**
  - `npx vitest run` → **43 / 43 passed** (`tests/evaluator.test.ts`)
  - `npm run build` → **succeeded** (`dist/` is **70.83 MB**, see bundle trim note below)
  - Visual browser verification passed on all 7 app views + all 40 SVG hand illustrations + `AuthPage` (desktop `Create Account`, `Sign In`, `Forgot password?`, and `390×844` mobile) with `0` console errors and `0` failed requests.

---

## 2. File Map (Key Files to Know)

| Area | Files | Notes |
| --- | --- | --- |
| Entry & routing | `src/main.tsx`, `src/App.tsx`, `src/components/Layout.tsx` | State-based routing (`dashboard`, `learn`, `practice`, `recognize`, `quiz`, `progress`, `admin`, `about`). `App.tsx` gates behind `useAuth()`; `admin` route double-gated by `auth.isAdmin` + Postgres RLS. |
| Auth & DB | `src/lib/supabase.ts`, `src/store/auth.ts`, `src/types/auth.ts`, `supabase/schema.sql`, `.env.example` | Safe null client when `.env` missing. `schema.sql` creates `public.profiles`, `public.user_progress`, `is_current_user_admin()`, `protect_profile_privileged_fields()` trigger (blocks self-escalation to admin), `handle_new_user()` trigger, RLS policies, and `get_total_user_count()` RPC (integer only, no PII). |
| Auth & Admin UI | `src/pages/AuthPage.tsx`, `src/pages/AdminUsers.tsx` | Split-screen Login/Sign Up/Forgot Password + Google OAuth. `AdminUsers` shows KPIs, search/filter chips, user table, and CSV export. |
| Progress Sync | `src/store/progress.ts` | Per-user `localStorage` (`signify_progress_v1_<userId>`) + debounced (`900ms`) cloud upsert to `user_progress` and summary stats (`xp`, `streak`, `best_streak`, `mastered_count`, `quizzes_completed`, `quiz_high_score`, `last_seen_at`) on `profiles`. |
| CV / AI Engine | `src/cv/handLandmarker.ts`, `src/cv/features.ts`, `src/cv/evaluator.ts`, `src/cv/motionTracker.ts`, `src/cv/overlay.ts` | Stage 1: MediaPipe `HandLandmarker` (local `public/` first, CDN fallback, GPU→CPU fallback). Stage 2: rule-based geometric evaluator & top-3 classifier (**not** a trained ML classifier yet). |
| ASL Data & SVG | `src/data/modules.ts`, `src/data/signs.ts`, `src/data/signPoses.ts`, `src/components/SignIllustration.tsx` | 40 signs (`35` static definitions incl. shared `O/0`, `V/2`, `F/9`; `5` dynamic: `J, Z, HELLO, YES, NO`). Procedural 21-point SVG hand renderer supporting `card` and `ghost` modes. |
| Core UI Pages | `src/pages/Dashboard.tsx`, `Learn.tsx`, `Practice.tsx`, `FreeRecognize.tsx`, `Quiz.tsx`, `Progress.tsx`, `About.tsx` | Core learning studio, webcam/photo stage (`WebcamStage.tsx`), per-finger coach (`FingerCoach.tsx`), `ProgressRing.tsx`, `utils/sound.ts` (Web Audio + Web Speech). |
| Tests | `tests/evaluator.test.ts` | 43 Vitest tests on synthetic 3D hand fixtures (all 35 static signs ≥ 85%, mirroring, confusable pairs incl. `K` vs `V`, Free Sign top-1, `MotionTracker`). |

---

## 3. Exact Pending Tasks (Recommended Next Steps)

1. **Connect a real Supabase project *(user action required)*:**
   - Create a project at https://supabase.com and run `supabase/schema.sql` in **SQL Editor**.
   - Copy `.env.example` → `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (never `service_role`).
   - *(Optional)* Enable Google OAuth provider + add `http://localhost:5173` and deployed URL to **Authentication → URL Configuration**.
   - Restart dev server, sign up with owner email, then run once in SQL Editor:
     ```sql
     update public.profiles set is_admin = true where email = 'you@example.com';
     ```
   - **Verify live end-to-end:** Email sign-up, email sign-in, password reset, Google OAuth, `profiles` & `user_progress` writes, cloud sync across reload/sign-out, non-admin blocked from reading other users via RLS, and admin `Users` tab + CSV export.
   - *(Note: If the user connects the Antigravity Supabase plugin, MCP tools can apply `schema.sql` and inspect tables directly.)*

2. **Commit pending Supabase Auth changes:**
   - After verifying (or whenever user approves), commit the working-tree changes currently sitting on top of `56aa1d1`.

3. **Trim `dist/` before deploying online (`70.83 MB` → `~21.5 MB`):**
   - `public/mediapipe/wasm/` currently contains unused files:
     - `mask_tracker_wasm_internal.wasm` (`17.57 MB`) + `.js` (`0.31 MB`)
     - `mask_tracker_wasm_module_internal.wasm` (`17.57 MB`) + `.js` (`0.31 MB`)
     - `vision_wasm_module_internal.wasm` (`13.15 MB`) + `.js` (`0.33 MB`) — verify whether `@mediapipe/tasks-vision` loads `vision_wasm_internal.*` cleanly without it before deleting.
   - Keep `vision_wasm_internal.wasm` (`13.15 MB`), `vision_wasm_internal.js` (`0.33 MB`), and `public/models/hand_landmarker.task` (`7.46 MB`).
   - Optionally add `public/_headers` (Cloudflare Pages / Netlify) or `vercel.json` immutable cache headers for `/mediapipe/*` and `/models/*`.

4. **Deploy for free (user preferred Cloudflare Pages or Vercel):**
   - **Cloudflare Pages** (best for unlimited free bandwidth serving ~21.5 MB WASM/model): Framework `Vite`, Build `npm run build`, Output `dist`, plus `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` env vars.
   - **Vercel**: same root/output settings + env vars.
   - **GitHub Pages**: requires `base: '/<repo>/'` in `vite.config.ts` **and** switching `/mediapipe/wasm` and `/models/hand_landmarker.task` in `src/cv/handLandmarker.ts` to use `import.meta.env.BASE_URL`.

5. **Real webcam calibration & optional ML upgrade:**
   - Test Signify with a physical webcam (live tracking has only been verified with synthetic fixtures + empty/photo UI states so far).
   - Biggest accuracy upgrade if requested: **hybrid approach** — keep MediaPipe `HandLandmarker` + rule-based `FingerCoach` for readable hints, and add a trained classifier (e.g., in-browser TF.js MLP / k-NN dataset recorder + confusion matrix, or Python-trained model exported to ONNX).

---

## 4. Known Gotchas & Design Details (Don't Break These!)

- **Windows PowerShell Vite flag bug:** Running `npm run dev -- --port 5173` drops `--port` in PowerShell and passes bare `5173` as Vite's root folder (causing HTTP 404s). Always run:
  ```powershell
  npx vite --port 5173 --strictPort
  ```
- **SVG gradient bug already fixed:** `SignIllustration.tsx` uses `gradientUnits="userSpaceOnUse"` on `skinGrad` and `palmGrad`. Do **not** revert to default `objectBoundingBox` or strictly vertical/horizontal fingers (`B`, `D`, `F`, `G`, `H`, `K`, `P`, `Q`, `U`, `W`, `1`, `4–9`, `HELLO`) will render dark/blackened.
- **`Letter C` view:** Keep `C` set to `view: 'front'` in `signPoses.ts` (`side` is strictly for left-wrist signs `G` and `H`).
- **`T`, `N`, `M` thumb peek:** Rendered via `thumbPeek?: Point2D` in `signPoses.ts` so learners can visually tell 1-, 2-, and 3-finger thumb tucks apart.
- **Confusable pair `K` vs `V`:** `evaluateThumbSlot` checks `if (thumbPos.betweenIM && thumbPos.thumbTipAboveMcp) return 0.25;` for `across-front` — covered by `tests/evaluator.test.ts`.
- **No `service_role` key in client code:** Frontend only uses `VITE_SUPABASE_ANON_KEY`. Admin access is strictly enforced via `is_current_user_admin()` + RLS + `trg_protect_profile_fields`.
- **Unused local files:** `public/favicon.svg` and `public/icons.svg` exist from initial Vite scaffold (`index.html` uses an inline SVG favicon). Safe to remove later if desired.

---

## 5. Prompt to Paste Into a New Antigravity Session

```text
Read c:\Users\ASUS\Downloads\Sub1\signify\HANDOFF.md and continue from there.
First verify git status and whether .env exists, then help me with: <next task, e.g., connecting Supabase / trimming unused WASM & deploying to Cloudflare Pages / adding an in-browser ML trainer>.
```
