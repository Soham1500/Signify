import type { FingerEvaluation, FingerFeedbackStatus, FingerName, Landmark3D } from '../types/sign';

const CONNECTIONS: { a: number; b: number; finger: FingerName | 'palm' }[] = [
  // Palm frame
  { a: 0, b: 1, finger: 'palm' },
  { a: 0, b: 5, finger: 'palm' },
  { a: 5, b: 9, finger: 'palm' },
  { a: 9, b: 13, finger: 'palm' },
  { a: 13, b: 17, finger: 'palm' },
  { a: 0, b: 17, finger: 'palm' },
  // Thumb
  { a: 1, b: 2, finger: 'thumb' },
  { a: 2, b: 3, finger: 'thumb' },
  { a: 3, b: 4, finger: 'thumb' },
  // Index
  { a: 5, b: 6, finger: 'index' },
  { a: 6, b: 7, finger: 'index' },
  { a: 7, b: 8, finger: 'index' },
  // Middle
  { a: 9, b: 10, finger: 'middle' },
  { a: 10, b: 11, finger: 'middle' },
  { a: 11, b: 12, finger: 'middle' },
  // Ring
  { a: 13, b: 14, finger: 'ring' },
  { a: 14, b: 15, finger: 'ring' },
  { a: 15, b: 16, finger: 'ring' },
  // Pinky
  { a: 17, b: 18, finger: 'pinky' },
  { a: 18, b: 19, finger: 'pinky' },
  { a: 19, b: 20, finger: 'pinky' },
];

const LANDMARK_FINGER: (FingerName | 'palm')[] = [
  'palm',
  'thumb', 'thumb', 'thumb', 'thumb',
  'index', 'index', 'index', 'index',
  'middle', 'middle', 'middle', 'middle',
  'ring', 'ring', 'ring', 'ring',
  'pinky', 'pinky', 'pinky', 'pinky',
];

const STATUS_COLORS: Record<FingerFeedbackStatus | 'neutral', string> = {
  ok: '#10B981',
  warn: '#F59E0B',
  fix: '#F43F5E',
  neutral: '#14B8A6',
};

export function drawHandOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  landmarks: Landmark3D[],
  options: {
    mirror?: boolean;
    fingerFeedback?: FingerEvaluation[];
    trail?: { x: number; y: number }[];
  } = {},
): void {
  const { mirror = true, fingerFeedback, trail } = options;
  const mapX = (x: number) => (mirror ? (1 - x) * width : x * width);
  const mapY = (y: number) => y * height;

  const statusByFinger = new Map<FingerName, FingerFeedbackStatus>();
  if (fingerFeedback) {
    for (const f of fingerFeedback) {
      statusByFinger.set(f.finger, f.status);
    }
  }

  // Draw dynamic motion trail if present
  if (trail && trail.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      const alpha = (i / trail.length) * 0.85;
      ctx.strokeStyle = `rgba(20, 184, 166, ${alpha})`;
      ctx.lineWidth = 3 + (i / trail.length) * 5;
      ctx.beginPath();
      ctx.moveTo(mapX(trail[i - 1].x), mapY(trail[i - 1].y));
      ctx.lineTo(mapX(trail[i].x), mapY(trail[i].y));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draw bones
  ctx.save();
  ctx.lineCap = 'round';
  for (const conn of CONNECTIONS) {
    const pA = landmarks[conn.a];
    const pB = landmarks[conn.b];
    const color =
      conn.finger === 'palm'
        ? 'rgba(255, 255, 255, 0.72)'
        : STATUS_COLORS[statusByFinger.get(conn.finger) ?? 'neutral'];

    // subtle dark halo so lines remain legible on bright skin tones / backgrounds
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(mapX(pA.x), mapY(pA.y));
    ctx.lineTo(mapX(pB.x), mapY(pB.y));
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = conn.finger === 'palm' ? 3 : 4.2;
    ctx.beginPath();
    ctx.moveTo(mapX(pA.x), mapY(pA.y));
    ctx.lineTo(mapX(pB.x), mapY(pB.y));
    ctx.stroke();
  }

  // Draw joints
  const tipSet = new Set([4, 8, 12, 16, 20]);
  landmarks.forEach((p, idx) => {
    const f = LANDMARK_FINGER[idx];
    const color =
      f === 'palm' ? '#FFFFFF' : STATUS_COLORS[statusByFinger.get(f) ?? 'neutral'];
    const r = tipSet.has(idx) ? 6.5 : 4.2;

    ctx.beginPath();
    ctx.arc(mapX(p.x), mapY(p.y), r + 1.8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(mapX(p.x), mapY(p.y), r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    if (tipSet.has(idx)) {
      ctx.beginPath();
      ctx.arc(mapX(p.x), mapY(p.y), 2.3, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
  });
  ctx.restore();
}
