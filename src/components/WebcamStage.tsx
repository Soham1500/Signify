import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  FlipHorizontal2,
  Ghost,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { classifyTopSigns, evaluateSign } from '../cv/evaluator';
import { extractHandFeatures } from '../cv/features';
import { getImageHandLandmarker, getVideoHandLandmarker } from '../cv/handLandmarker';
import { MotionTracker } from '../cv/motionTracker';
import { drawHandOverlay } from '../cv/overlay';
import type {
  ClassificationCandidate,
  EvaluationResult,
  HandFeatures,
  Landmark3D,
  SignDefinition,
} from '../types/sign';
import { ProgressRing } from './ProgressRing';
import { SignIllustration } from './SignIllustration';
import { SIGN_POSES } from '../data/signPoses';
import { useSharedCamera } from '../store/camera';

interface WebcamStageProps {
  mode: 'practice' | 'classify';
  targetSign?: SignDefinition;
  /** Optional unique key per sequence step so consecutive identical signs (e.g. "L-L") reset cleanly without restarting the camera. */
  stepKey?: string | number;
  mirror: boolean;
  showGhost: boolean;
  showSkeleton: boolean;
  onToggleMirror: () => void;
  onToggleGhost?: () => void;
  onToggleSkeleton: () => void;
  onEvaluation?: (result: EvaluationResult | null, handDetected: boolean) => void;
  onClassify?: (
    candidates: ClassificationCandidate[],
    features: HandFeatures | null,
    handDetected: boolean,
  ) => void;
  onHoldComplete?: (score: number) => void;
  holdDurationMs?: number;
  autoStart?: boolean;
}

export function WebcamStage({
  mode,
  targetSign,
  stepKey,
  mirror,
  showGhost,
  showSkeleton,
  onToggleMirror,
  onToggleGhost,
  onToggleSkeleton,
  onEvaluation,
  onClassify,
  onHoldComplete,
  holdDurationMs = 850,
  autoStart = true,
}: WebcamStageProps) {
  const sharedCamera = useSharedCamera();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastUiEmitRef = useRef(0);
  const holdStartRef = useRef<number | null>(null);
  const holdCompletedRef = useRef(false);
  const motionTrackerRef = useRef(new MotionTracker());

  const [cameraActive, setCameraActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [liveScore, setLiveScore] = useState<number | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);
  const [motionPct, setMotionPct] = useState(0);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState('4 / 3');

  // Keep latest callbacks/props in refs so the RAF loop never restarts unnecessarily
  const propsRef = useRef({
    mode,
    targetSign,
    mirror,
    showSkeleton,
    onEvaluation,
    onClassify,
    onHoldComplete,
    holdDurationMs,
  });
  propsRef.current = {
    mode,
    targetSign,
    mirror,
    showSkeleton,
    onEvaluation,
    onClassify,
    onHoldComplete,
    holdDurationMs,
  };

  // Reset hold & motion tracker whenever target sign or sequence step changes
  useEffect(() => {
    holdStartRef.current = null;
    holdCompletedRef.current = false;
    setHoldProgress(0);
    setLiveScore(null);
    setMotionPct(0);
    motionTrackerRef.current.reset(targetSign?.rules.motion ?? null);
  }, [targetSign?.id, targetSign?.rules.motion, stepKey]);

  // Detach this view's RAF loop & video element WITHOUT killing the shared app-wide MediaStream
  const detachView = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    holdStartRef.current = null;
    setHoldProgress(0);
    setHandDetected(false);
    setCameraActive(false);
  }, []);

  // Explicit Stop button releases the real hardware camera light
  const stopCamera = useCallback(() => {
    detachView();
    sharedCamera.stopStream();
    setStatus('idle');
  }, [detachView, sharedCamera]);

  const runLoop = useCallback(async () => {
    let landmarker;
    try {
      landmarker = await getVideoHandLandmarker();
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof Error
          ? `Could not load AI hand model: ${err.message}`
          : 'Could not load AI hand model. Check your connection and retry.',
      );
      return;
    }

    setStatus('ready');

    const tick = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || !streamRef.current) return;

      if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
        lastVideoTimeRef.current = video.currentTime;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            setAspectRatio(`${w} / ${h}`);
          }

          const ctx = canvas.getContext('2d');
          const now = performance.now();
          const result = landmarker.detectForVideo(video, now);

          if (ctx) ctx.clearRect(0, 0, w, h);

          const rawLandmarks = result.landmarks?.[0] as Landmark3D[] | undefined;
          const {
            mode: curMode,
            targetSign: curTarget,
            mirror: curMirror,
            showSkeleton: curSkel,
            onEvaluation: evalCb,
            onClassify: classCb,
            onHoldComplete: holdCb,
            holdDurationMs: curHoldMs,
          } = propsRef.current;

          if (rawLandmarks && rawLandmarks.length === 21) {
            const rawHand = result.handedness?.[0]?.[0]?.categoryName;
            const handedness: 'Left' | 'Right' = rawHand === 'Left' ? 'Left' : 'Right';
            const features = extractHandFeatures(rawLandmarks, handedness);

            if (curMode === 'practice' && curTarget) {
              let mProgress: number | undefined;
              let trail: { x: number; y: number }[] | undefined;
              if (curTarget.type === 'dynamic' && curTarget.rules.motion) {
                mProgress = motionTrackerRef.current.push(
                  curTarget.rules.motion,
                  rawLandmarks,
                  now,
                );
                trail = motionTrackerRef.current.getTrail();
              }

              const ev = evaluateSign(features, curTarget, mProgress);
              if (ctx && curSkel) {
                drawHandOverlay(ctx, w, h, rawLandmarks, {
                  mirror: curMirror,
                  fingerFeedback: ev.fingerFeedback,
                  trail,
                });
              }

              // Hold detection so fleeting frames never count as mastery
              if (ev.isMatch && !holdCompletedRef.current) {
                if (holdStartRef.current === null) holdStartRef.current = now;
                const needed = curTarget.type === 'dynamic' ? 180 : curHoldMs;
                const pct = Math.min(1, (now - holdStartRef.current) / needed);
                setHoldProgress(pct);
                if (pct >= 1) {
                  holdCompletedRef.current = true;
                  holdCb?.(ev.score);
                }
              } else if (!ev.isMatch) {
                holdStartRef.current = null;
                if (!holdCompletedRef.current) setHoldProgress(0);
              }

              if (now - lastUiEmitRef.current > 85) {
                lastUiEmitRef.current = now;
                setHandDetected(true);
                setLiveScore(ev.score);
                if (typeof mProgress === 'number') setMotionPct(Math.round(mProgress * 100));
                evalCb?.(ev, true);
              }
            } else if (curMode === 'classify') {
              const candidates = classifyTopSigns(features, 3);
              if (ctx && curSkel) {
                drawHandOverlay(ctx, w, h, rawLandmarks, {
                  mirror: curMirror,
                });
              }
              if (now - lastUiEmitRef.current > 100) {
                lastUiEmitRef.current = now;
                setHandDetected(true);
                setLiveScore(candidates[0]?.score ?? null);
                classCb?.(candidates, features, true);
              }
            }
          } else {
            holdStartRef.current = null;
            if (now - lastUiEmitRef.current > 120) {
              lastUiEmitRef.current = now;
              setHandDetected(false);
              setLiveScore(null);
              if (!holdCompletedRef.current) setHoldProgress(0);
              if (curMode === 'practice') evalCb?.(null, false);
              if (curMode === 'classify') classCb?.([], null, false);
            }
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const attachStream = useCallback(
    async (liveStream: MediaStream) => {
      if (streamRef.current === liveStream && rafRef.current !== null) return;
      detachView();
      setErrorMsg(null);
      setUploadedPreview(null);
      setStatus('loading');
      streamRef.current = liveStream;
      if (videoRef.current) {
        videoRef.current.srcObject = liveStream;
        try {
          await videoRef.current.play();
        } catch {
          // autoplay rejection can happen silently; video starts once user interacts
        }
      }
      setCameraActive(true);
      await runLoop();
    },
    [detachView, runLoop],
  );

  const startCamera = useCallback(async () => {
    setErrorMsg(null);
    setUploadedPreview(null);
    setStatus('loading');

    const liveStream = await sharedCamera.ensureStream();
    if (!liveStream) {
      detachView();
      setStatus('error');
      setErrorMsg(
        sharedCamera.error ??
          'Camera permission was denied. Allow webcam access in your browser bar, or upload a hand photo below.',
      );
      return;
    }

    await attachStream(liveStream);
  }, [attachStream, detachView, sharedCamera]);

  // Allow users without a camera to upload a photo and run real MediaPipe inference!
  const handlePhotoUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    detachView();
    setErrorMsg(null);
    setStatus('loading');

    const url = URL.createObjectURL(file);
    setUploadedPreview(url);

    try {
      const img = new Image();
      img.src = url;
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('Invalid image file'));
      });

      const landmarker = await getImageHandLandmarker();
      const result = landmarker.detect(img);
      const raw = result.landmarks?.[0] as Landmark3D[] | undefined;

      setAspectRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);

        if (raw && raw.length === 21) {
          const handedness: 'Left' | 'Right' =
            result.handedness?.[0]?.[0]?.categoryName === 'Left' ? 'Left' : 'Right';
          const features = extractHandFeatures(raw, handedness);
          setHandDetected(true);

          if (mode === 'practice' && targetSign) {
            const ev = evaluateSign(features, targetSign, targetSign.type === 'dynamic' ? 0.5 : undefined);
            if (ctx && showSkeleton) {
              drawHandOverlay(ctx, canvas.width, canvas.height, raw, {
                mirror: false,
                fingerFeedback: ev.fingerFeedback,
              });
            }
            setLiveScore(ev.score);
            onEvaluation?.(ev, true);
          } else {
            const candidates = classifyTopSigns(features, 3);
            if (ctx && showSkeleton) {
              drawHandOverlay(ctx, canvas.width, canvas.height, raw, { mirror: false });
            }
            setLiveScore(candidates[0]?.score ?? null);
            onClassify?.(candidates, features, true);
          }
          setStatus('ready');
        } else {
          setHandDetected(false);
          setLiveScore(null);
          setStatus('error');
          setErrorMsg('No hand detected in that photo. Try a well-lit photo with your hand clearly visible.');
        }
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Failed to analyze image.');
    }
    e.target.value = '';
  }, [detachView, mode, onClassify, onEvaluation, showSkeleton, targetSign]);

  // Attach shared live stream automatically whenever entering any camera exercise (asks permission ONCE!)
  useEffect(() => {
    if (sharedCamera.stream && !uploadedPreview) {
      attachStream(sharedCamera.stream);
      return;
    }
    if (
      autoStart &&
      !sharedCamera.userStopped &&
      sharedCamera.permissionState !== 'denied' &&
      !uploadedPreview
    ) {
      sharedCamera.ensureStream().then((s) => {
        if (s) attachStream(s);
        else setStatus('idle');
      });
    }
  }, [
    attachStream,
    autoStart,
    sharedCamera.ensureStream,
    sharedCamera.permissionState,
    sharedCamera.stream,
    sharedCamera.userStopped,
    uploadedPreview,
  ]);

  // Keep error message synced if permission fails in the shared provider
  useEffect(() => {
    if (sharedCamera.error && !cameraActive && !uploadedPreview) {
      setErrorMsg(sharedCamera.error);
      setStatus('error');
    }
  }, [cameraActive, sharedCamera.error, uploadedPreview]);

  // Clean up only this view's RAF loop on unmount — keep the shared stream warm!
  useEffect(() => {
    return () => {
      detachView();
    };
  }, [detachView]);

  const scoreTone =
    liveScore === null
      ? 'bg-slate-900/75 text-white'
      : liveScore >= 82
        ? 'bg-emerald-600/95 text-white'
        : liveScore >= 58
          ? 'bg-amber-500/95 text-white'
          : 'bg-rose-600/95 text-white';

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
      {/* Dark video stage */}
      <div className="relative flex min-h-[340px] items-center justify-center bg-slate-950 sm:min-h-[420px]">
        {/* Inner aspect-matched wrapper so canvas landmarks align 1:1 with pixels */}
        <div
          className="relative w-full max-w-full overflow-hidden"
          style={{ aspectRatio }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-contain ${mirror ? '-scale-x-100' : ''} ${
              cameraActive ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {uploadedPreview && !cameraActive && (
            <img
              src={uploadedPreview}
              alt="Uploaded hand analysis preview"
              className="absolute inset-0 h-full w-full object-contain"
            />
          )}

          {/* Landmark skeleton canvas */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Translucent Reference Ghost Overlay */}
          {showGhost && mode === 'practice' && targetSign && (cameraActive || uploadedPreview) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-70">
              <SignIllustration
                signId={targetSign.id}
                size="full"
                variant="ghost"
                mirror={mirror}
                className="drop-shadow-[0_0_12px_rgba(20,184,166,0.35)]"
              />
            </div>
          )}
        </div>

        {/* Live Status & Score Badges */}
        {(cameraActive || uploadedPreview) && (
          <div className="pointer-events-none absolute inset-x-4 top-4 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-900/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              <span
                className={`h-2 w-2 rounded-full ${
                  status === 'loading'
                    ? 'animate-pulse bg-amber-400'
                    : handDetected
                      ? 'bg-emerald-400'
                      : 'bg-slate-400'
                }`}
              />
              {status === 'loading'
                ? 'Loading MediaPipe AI…'
                : handDetected
                  ? 'Hand detected'
                  : 'Place hand in frame'}
            </div>

            {liveScore !== null && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold shadow-lg backdrop-blur transition-colors ${scoreTone}`}
              >
                {liveScore >= 82 && <CheckCircle2 className="h-4 w-4" />}
                {liveScore}%
              </div>
            )}
          </div>
        )}

        {/* Dynamic action cue & motion progress pill */}
        {cameraActive && mode === 'practice' && targetSign?.type === 'dynamic' && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4">
            <div className="mx-auto max-w-sm rounded-2xl bg-slate-900/82 px-4 py-2.5 backdrop-blur">
              {(SIGN_POSES[targetSign.id]?.motionPath?.label || targetSign.rules.motionHint) && (
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                  <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-amber-300 animate-pulse" />
                  <span className="truncate">
                    Action: {SIGN_POSES[targetSign.id]?.motionPath?.label ?? targetSign.rules.motionHint}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Motion path</span>
                <span className="text-teal-300">{motionPct}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-teal-400 transition-all duration-150"
                  style={{ width: `${motionPct}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Hold-to-confirm Radial Ring */}
        {cameraActive && holdProgress > 0.04 && (
          <div className="pointer-events-none absolute bottom-5 right-5 rounded-full bg-slate-950/75 p-1.5 backdrop-blur">
            <ProgressRing
              value={holdProgress}
              size={68}
              strokeWidth={6}
              color="#10B981"
              trackColor="rgba(255,255,255,0.2)"
            >
              <span className="text-[11px] font-bold text-white">
                {holdProgress >= 1 ? 'Done!' : 'Hold'}
              </span>
            </ProgressRing>
          </div>
        )}

        {/* Idle / Empty State */}
        {!cameraActive && !uploadedPreview && (
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30">
              {status === 'loading' ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : (
                <Camera className="h-8 w-8" />
              )}
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-white">
              {status === 'loading' ? 'Starting camera & AI model…' : 'Ready to check your sign'}
            </h3>
            <p className="mt-1.5 max-w-sm text-sm text-slate-300">
              All 21 hand landmarks run locally in your browser — your video never leaves this device.
            </p>
            {errorMsg && (
              <div className="mt-3 max-w-md rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-100">
                {errorMsg}
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startCamera}
                disabled={status === 'loading'}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-teal-900/40 transition-all hover:bg-teal-400 disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
                Start Camera
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Upload className="h-4 w-4" />
                Test Hand Photo
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoUpload}
          className="hidden"
        />
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition-colors hover:bg-rose-100"
            >
              <CameraOff className="h-3.5 w-3.5" />
              Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <Camera className="h-3.5 w-3.5" />
              Start Camera
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
          >
            <Upload className="h-3.5 w-3.5" />
            Photo
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMirror}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              mirror
                ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title="Mirror webcam feed"
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            Mirror
          </button>
          <button
            type="button"
            onClick={onToggleSkeleton}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              showSkeleton
                ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
            title="Show 21 hand landmarks"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Landmarks
          </button>
          {mode === 'practice' && onToggleGhost && (
            <button
              type="button"
              onClick={onToggleGhost}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                showGhost
                  ? 'bg-teal-50 text-teal-800 ring-1 ring-teal-200'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
              title="Overlay target hand outline on webcam"
            >
              <Ghost className="h-3.5 w-3.5" />
              Guide
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
