import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const LOCAL_WASM = '/mediapipe/wasm';
const CDN_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const LOCAL_MODEL = '/models/hand_landmarker.task';
const CDN_MODEL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

let videoInstancePromise: Promise<HandLandmarker> | null = null;
let imageInstancePromise: Promise<HandLandmarker> | null = null;

async function assetExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok && !res.headers.get('content-type')?.includes('text/html');
  } catch {
    return false;
  }
}

async function createLandmarker(runningMode: 'VIDEO' | 'IMAGE'): Promise<HandLandmarker> {
  const hasLocalWasm = await assetExists(`${LOCAL_WASM}/vision_wasm_internal.js`);
  const wasmPath = hasLocalWasm ? LOCAL_WASM : CDN_WASM;
  const vision = await FilesetResolver.forVisionTasks(wasmPath);

  const hasLocalModel = await assetExists(LOCAL_MODEL);
  const modelAssetPath = hasLocalModel ? LOCAL_MODEL : CDN_MODEL;

  try {
    return await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath,
        delegate: 'GPU',
      },
      runningMode,
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  } catch {
    // Graceful CPU fallback when WebGL GPU delegate isn't available
    return await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath,
        delegate: 'CPU',
      },
      runningMode,
      numHands: 1,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }
}

export function getVideoHandLandmarker(): Promise<HandLandmarker> {
  if (!videoInstancePromise) {
    videoInstancePromise = createLandmarker('VIDEO').catch((err) => {
      videoInstancePromise = null;
      throw err;
    });
  }
  return videoInstancePromise;
}

export function getImageHandLandmarker(): Promise<HandLandmarker> {
  if (!imageInstancePromise) {
    imageInstancePromise = createLandmarker('IMAGE').catch((err) => {
      imageInstancePromise = null;
      throw err;
    });
  }
  return imageInstancePromise;
}
