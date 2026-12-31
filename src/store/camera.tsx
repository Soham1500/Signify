import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

type CameraPermissionState = 'prompt' | 'granted' | 'denied' | 'unknown';

interface CameraContextValue {
  stream: MediaStream | null;
  permissionState: CameraPermissionState;
  permissionChecked: boolean;
  requesting: boolean;
  error: string | null;
  userStopped: boolean;
  /** Requests webcam permission ONCE (or reuses the already-live stream) for the entire session. */
  ensureStream: () => Promise<MediaStream | null>;
  /** Explicitly releases the webcam tracks (when user clicks Stop or signs out). */
  stopStream: () => void;
}

const CameraContext = createContext<CameraContextValue | null>(null);

function isStreamLive(s: MediaStream | null): boolean {
  return Boolean(s && s.getVideoTracks().some((t) => t.readyState === 'live'));
}

export function CameraProvider({ children }: { children: React.ReactNode }) {
  const streamRef = useRef<MediaStream | null>(null);
  const pendingRef = useRef<Promise<MediaStream | null> | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [permissionState, setPermissionState] = useState<CameraPermissionState>('unknown');
  const [permissionChecked, setPermissionChecked] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userStopped, setUserStopped] = useState(false);

  const ensureStream = useCallback(async (): Promise<MediaStream | null> => {
    // Reuse existing live stream immediately (zero permission prompt, zero flicker!)
    if (isStreamLive(streamRef.current)) {
      setUserStopped(false);
      setError(null);
      return streamRef.current;
    }

    // Deduplicate concurrent calls so only ONE permission prompt can ever open
    if (pendingRef.current) {
      return pendingRef.current;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Your browser does not support webcam access here. Try uploading a hand photo instead.');
      return null;
    }

    setUserStopped(false);
    setError(null);
    setRequesting(true);

    const promise = navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      })
      .then((newStream) => {
        streamRef.current = newStream;
        setStream(newStream);
        setPermissionState('granted');
        // Clean up if user revokes permission or unplugs camera
        newStream.getVideoTracks().forEach((track) => {
          track.onended = () => {
            if (streamRef.current === newStream) {
              streamRef.current = null;
              setStream(null);
            }
          };
        });
        return newStream;
      })
      .catch((err: unknown) => {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setPermissionState('denied');
          setError('Camera permission was denied. Allow webcam access in your browser bar, or upload a hand photo below.');
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          setError('No webcam detected on this device. Connect a camera or upload a hand photo to test AI evaluation.');
        } else {
          setError('Could not start the webcam. You can still test Signify by uploading a hand photo below.');
        }
        return null;
      })
      .finally(() => {
        pendingRef.current = null;
        setRequesting(false);
      });

    pendingRef.current = promise;
    return promise;
  }, []);

  const stopStream = useCallback(() => {
    setUserStopped(true);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  // Check existing browser camera permission once on mount so returning users start instantly
  useEffect(() => {
    let active = true;
    let permStatus: PermissionStatus | null = null;

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((status) => {
          if (!active) return;
          permStatus = status;
          setPermissionState(status.state as CameraPermissionState);
          status.onchange = () => {
            if (!active) return;
            setPermissionState(status.state as CameraPermissionState);
            if (status.state === 'denied') stopStream();
          };
          // If permission was ALREADY granted previously, warm up the stream silently once
          if (status.state === 'granted' && !isStreamLive(streamRef.current)) {
            ensureStream();
          }
          setPermissionChecked(true);
        })
        .catch(() => {
          // Safari/older browsers don't support permissions.query for 'camera'
          if (active) setPermissionChecked(true);
        });
    } else {
      setPermissionChecked(true);
    }

    return () => {
      active = false;
      if (permStatus) permStatus.onchange = null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [ensureStream, stopStream]);

  return (
    <CameraContext.Provider
      value={{
        stream,
        permissionState,
        permissionChecked,
        requesting,
        error,
        userStopped,
        ensureStream,
        stopStream,
      }}
    >
      {children}
    </CameraContext.Provider>
  );
}

export function useSharedCamera(): CameraContextValue {
  const ctx = useContext(CameraContext);
  if (!ctx) {
    throw new Error('useSharedCamera must be used inside <CameraProvider>.');
  }
  return ctx;
}
