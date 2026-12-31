import type { FingerName, FingerState, HandFeatures, Landmark3D } from '../types/sign';

export const FINGER_NAMES: FingerName[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

export const FINGER_INDICES: Record<FingerName, [number, number, number, number]> = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
};

function sub(a: Landmark3D, b: Landmark3D): Landmark3D {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function dot(a: Landmark3D, b: Landmark3D): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function len3(v: Landmark3D): number {
  return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
}

export function dist3(a: Landmark3D, b: Landmark3D): number {
  return len3(sub(a, b));
}

function dist2(a: Landmark3D, b: Landmark3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function unit2(x: number, y: number): { x: number; y: number } {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Returns angle at vertex B in degrees (0..180). */
export function angle3(a: Landmark3D, b: Landmark3D, c: Landmark3D): number {
  const ba = sub(a, b);
  const bc = sub(c, b);
  const denom = (len3(ba) * len3(bc)) || 1e-6;
  const cos = clamp(dot(ba, bc) / denom, -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

function classifyFinger(
  finger: FingerName,
  lm: Landmark3D[],
  palmSize: number,
  pipAngle: number,
  dipAngle: number,
): { state: FingerState; straightness: number; tipRatio: number } {
  const wrist = lm[0];
  const [i0, i1, i2, i3] = FINGER_INDICES[finger];
  const tipRatio = dist3(lm[i3], wrist) / palmSize;
  const pipRatio = dist3(lm[i1], wrist) / palmSize;
  const mcpRatio = dist3(lm[i0], wrist) / palmSize;

  if (finger === 'thumb') {
    const ipAngle = angle3(lm[i1], lm[i2], lm[i3]);
    const mcpAngle = angle3(lm[i0], lm[i1], lm[i2]);
    const distToIndexMcp = dist3(lm[4], lm[5]) / palmSize;
    const distToPinkyMcp = dist3(lm[4], lm[17]) / palmSize;
    const distToMiddleMcp = dist3(lm[4], lm[9]) / palmSize;
    const straightness = clamp((ipAngle - 105) / 70 * 0.65 + (mcpAngle - 115) / 60 * 0.35, 0, 1);

    // Thumb is extended when straight and pushed clear of palm center
    const clearOfPalm = distToMiddleMcp > 0.52 || distToIndexMcp > 0.58 || tipRatio > 1.24;
    if (ipAngle >= 146 && mcpAngle >= 136 && clearOfPalm && distToPinkyMcp > 0.72) {
      return { state: 'extended', straightness, tipRatio };
    }
    if (distToMiddleMcp < 0.42 || (distToPinkyMcp < 0.75 && distToIndexMcp > 0.48)) {
      return { state: 'curled', straightness: Math.min(straightness, 0.35), tipRatio };
    }
    if (ipAngle >= 130 && tipRatio >= 1.05 && distToIndexMcp > 0.4) {
      return { state: 'half', straightness, tipRatio };
    }
    if (ipAngle < 145) {
      return { state: 'curved', straightness, tipRatio };
    }
    return { state: tipRatio >= 1.15 ? 'half' : 'curved', straightness, tipRatio };
  }

  const extMinRatio = finger === 'pinky' ? 1.32 : finger === 'middle' ? 1.62 : 1.48;
  const curlMaxRatio = finger === 'pinky' ? 1.08 : finger === 'middle' ? 1.22 : 1.16;
  const distTipToMcp = dist3(lm[i3], lm[i0]) / palmSize;
  const distPipToMcp = dist3(lm[i1], lm[i0]) / palmSize;
  const distDipToMcp = dist3(lm[i2], lm[i0]) / palmSize;

  const straightness = clamp(
    ((pipAngle - 75) / 100) * 0.48 +
      ((dipAngle - 85) / 90) * 0.27 +
      ((tipRatio - mcpRatio) / (extMinRatio - mcpRatio + 0.25)) * 0.25,
    0,
    1,
  );

  // Extended: straight joints and tip clearly past PIP/MCP
  if (pipAngle >= 148 && dipAngle >= 142 && tipRatio >= extMinRatio && tipRatio > pipRatio + 0.18) {
    return { state: 'extended', straightness, tipRatio };
  }

  // Hooked (classic ASL X shape): knuckle raised away from wrist, PIP bent sharply, tip curled back toward knuckle
  const pipRaised = pipRatio >= mcpRatio + 0.24;
  if (pipRaised && pipAngle < 138 && dipAngle < 152 && distTipToMcp < distPipToMcp + 0.28 && tipRatio >= curlMaxRatio - 0.06) {
    // Differentiate tight fist vs raised hook: in a fist, tip sits right at palm / PIP drops near MCP
    if (distDipToMcp > 0.34 && tipRatio <= pipRatio + 0.14) {
      return { state: 'hooked', straightness: clamp(straightness, 0.25, 0.58), tipRatio };
    }
  }

  // Curled into palm/fist
  if (tipRatio <= curlMaxRatio || (distTipToMcp < 0.52 && pipAngle < 118)) {
    return { state: 'curled', straightness, tipRatio };
  }

  // Half-extended (almost straight)
  if (pipAngle >= 132 && tipRatio >= extMinRatio - 0.22) {
    return { state: 'half', straightness, tipRatio };
  }

  return { state: 'curved', straightness, tipRatio };
}

export function extractHandFeatures(
  landmarks: Landmark3D[],
  handedness: 'Left' | 'Right' = 'Right',
): HandFeatures {
  const wrist = landmarks[0];
  const palmSize = Math.max(dist3(wrist, landmarks[9]), 1e-4);

  const norm: Landmark3D[] = landmarks.map((p) => ({
    x: (p.x - wrist.x) / palmSize,
    y: (p.y - wrist.y) / palmSize,
    z: (p.z - wrist.z) / palmSize,
  }));

  const fingerStates = {} as Record<FingerName, FingerState>;
  const straightness = {} as Record<FingerName, number>;
  const tipToWrist = {} as Record<FingerName, number>;
  const curlAngles = {} as Record<FingerName, number>;

  for (const finger of FINGER_NAMES) {
    const [i0, i1, i2, i3] = FINGER_INDICES[finger];
    const pipAngle = finger === 'thumb'
      ? angle3(landmarks[i0], landmarks[i1], landmarks[i2])
      : angle3(landmarks[i0], landmarks[i1], landmarks[i2]);
    const dipAngle = angle3(landmarks[i1], landmarks[i2], landmarks[i3]);
    curlAngles[finger] = finger === 'thumb' ? dipAngle : pipAngle;

    const res = classifyFinger(finger, landmarks, palmSize, pipAngle, dipAngle);
    fingerStates[finger] = res.state;
    straightness[finger] = res.straightness;
    tipToWrist[finger] = res.tipRatio;
  }

  const thumbTip = landmarks[4];
  const thumbTipTo: Record<Exclude<FingerName, 'thumb'>, number> = {
    index: dist3(thumbTip, landmarks[8]) / palmSize,
    middle: dist3(thumbTip, landmarks[12]) / palmSize,
    ring: dist3(thumbTip, landmarks[16]) / palmSize,
    pinky: dist3(thumbTip, landmarks[20]) / palmSize,
  };

  const pairDist: Record<string, number> = {
    'index-middle': dist2(landmarks[8], landmarks[12]) / palmSize,
    'middle-ring': dist2(landmarks[12], landmarks[16]) / palmSize,
    'ring-pinky': dist2(landmarks[16], landmarks[20]) / palmSize,
    'thumb-index': dist2(landmarks[4], landmarks[8]) / palmSize,
  };

  // Palm axis vector (wrist -> middle MCP) in 2D image coordinates
  const handDir = unit2(landmarks[9].x - wrist.x, landmarks[9].y - wrist.y);
  const absHy = Math.abs(handDir.y);
  const absHx = Math.abs(handDir.x);
  const orientation: 'up' | 'down' | 'side' =
    absHy >= absHx * 0.85 ? (handDir.y < 0 ? 'up' : 'down') : 'side';

  // Pointing direction uses extended non-thumb fingers when available (more accurate for G, H, P, Q!)
  const extNonThumb = (['index', 'middle', 'ring', 'pinky'] as const).filter(
    (f) => fingerStates[f] === 'extended' || fingerStates[f] === 'half',
  );
  let px = handDir.x;
  let py = handDir.y;
  if (extNonThumb.length > 0) {
    let sx = 0;
    let sy = 0;
    for (const f of extNonThumb) {
      const [mcp, , , tip] = FINGER_INDICES[f];
      sx += landmarks[tip].x - landmarks[mcp].x;
      sy += landmarks[tip].y - landmarks[mcp].y;
    }
    const u = unit2(sx, sy);
    px = u.x;
    py = u.y;
  }
  const pointingDir: 'up' | 'down' | 'side' =
    Math.abs(py) >= Math.abs(px) * 0.85 ? (py < 0 ? 'up' : 'down') : 'side';

  // Axis from index MCP (5) -> pinky MCP (17) in 2D (rotation + handedness invariant!)
  const ax = landmarks[17].x - landmarks[5].x;
  const ay = landmarks[17].y - landmarks[5].y;
  const axisLen2 = ax * ax + ay * ay || 1e-6;
  const axisUnit = unit2(ax, ay);

  const tx = thumbTip.x - landmarks[5].x;
  const ty = thumbTip.y - landmarks[5].y;
  const tuckIndexRatio = ((tx * ax + ty * ay) / axisLen2) * 3; // 0 = index, 1 = middle, 2 = ring, 3 = pinky

  // Signed projection along wrist -> middle MCP (positive = toward fingertips)
  const thumbHeight = tx * handDir.x + ty * handDir.y;
  const thumbTipAboveMcp = thumbHeight / palmSize > -0.05;

  const sideOfIndex = tuckIndexRatio <= 0.34 && thumbTipAboveMcp;
  const acrossFront = tuckIndexRatio >= 0.42 && dist3(thumbTip, landmarks[9]) / palmSize < 0.72;
  const betweenIM =
    tuckIndexRatio >= -0.05 &&
    tuckIndexRatio <= 1.25 &&
    thumbHeight / palmSize > -0.18 &&
    dist3(thumbTip, landmarks[6]) / palmSize < 0.78;

  // Detect index-middle crossing (ASL R vs U/V):
  // Normally indexTip is closer to indexMCP (t=0) and middleTip is closer to pinkyMCP (t=1),
  // so (indexTip - middleTip) · axisUnit < 0. When crossed, it flips >= -0.04!
  const imDelta =
    ((landmarks[8].x - landmarks[12].x) * axisUnit.x +
      (landmarks[8].y - landmarks[12].y) * axisUnit.y) /
    palmSize;
  const indexMiddleCrossed = imDelta >= -0.06;

  // Approximate palm normal Z using cross product of (indexMCP - wrist) and (pinkyMCP - wrist)
  const v1 = sub(landmarks[5], wrist);
  const v2 = sub(landmarks[17], wrist);
  const palmNormalZ = v1.x * v2.y - v1.y * v2.x;

  return {
    handedness,
    palmSize,
    fingerStates,
    straightness,
    tipToWrist,
    curlAngles,
    thumbTipTo,
    pairDist,
    handDir,
    orientation,
    pointingDir,
    thumbPos: {
      sideOfIndex,
      acrossFront,
      betweenIM,
      tuckIndexRatio,
      thumbTipAboveMcp,
    },
    indexMiddleCrossed,
    palmNormalZ,
    norm,
  };
}
