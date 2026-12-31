import { Camera, CheckCircle2, Loader2, ShieldCheck, X } from 'lucide-react';
import { useSharedCamera } from '../store/camera';

export const CAMERA_PROMPT_STORAGE_PREFIX = 'signify_cam_prompted_';

export function isCameraPrompted(userId: string | null): boolean {
  if (!userId || typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(`${CAMERA_PROMPT_STORAGE_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function markCameraPrompted(userId: string | null): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CAMERA_PROMPT_STORAGE_PREFIX}${userId}`, '1');
  } catch {
    // ignore storage errors
  }
}

interface FirstLoginCameraPromptProps {
  userId: string | null;
  onboardingOpen: boolean;
  dismissedFor: string | null;
  onDone: () => void;
}

/**
 * Prompts existing or new-device users once after login when camera permission
 * has not been granted yet (skipped while OnboardingModal is open to avoid double modals).
 */
export function FirstLoginCameraPrompt({
  userId,
  onboardingOpen,
  dismissedFor,
  onDone,
}: FirstLoginCameraPromptProps) {
  const sharedCamera = useSharedCamera();

  const shouldOpen =
    Boolean(userId) &&
    !onboardingOpen &&
    dismissedFor !== userId &&
    sharedCamera.permissionChecked &&
    !sharedCamera.stream &&
    sharedCamera.permissionState !== 'granted' &&
    !isCameraPrompted(userId);

  if (!shouldOpen) return null;

  const handleEnable = async () => {
    const result = await sharedCamera.ensureStream();
    if (result) {
      markCameraPrompted(userId);
      onDone();
    }
  };

  const handleSkip = () => {
    markCameraPrompted(userId);
    onDone();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Enable camera permission"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl animate-pop-in">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSkip}
            aria-label="Close camera prompt"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
          {sharedCamera.permissionState === 'granted' ? (
            <CheckCircle2 className="h-7 w-7 text-emerald-600" />
          ) : (
            <Camera className="h-7 w-7" />
          )}
        </div>

        <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
          Allow Camera Once
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Grant camera access once to practice every lesson, sentence, Free Sign, and quiz without being asked again.
        </p>

        <div className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900 ring-1 ring-emerald-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          100% private — video never leaves your device.
        </div>

        {sharedCamera.error && (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
            {sharedCamera.error}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={sharedCamera.requesting}
            onClick={handleEnable}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-teal-800 disabled:opacity-60"
          >
            {sharedCamera.requesting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
            {sharedCamera.requesting ? 'Requesting permission…' : 'Enable Camera'}
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          >
            Not now (I&apos;ll upload photos or enable later)
          </button>
        </div>
      </div>
    </div>
  );
}
