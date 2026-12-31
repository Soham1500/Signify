import type { DynamicMotionKind, Landmark3D } from '../types/sign';

export interface TrailSample {
  x: number;
  y: number;
  t: number;
  pinchDist: number;
  spreadAvg: number;
}

const WINDOW_MS = 2400;

export class MotionTracker {
  private samples: TrailSample[] = [];
  private activeKind: DynamicMotionKind | null = null;

  reset(kind: DynamicMotionKind | null = null): void {
    this.samples = [];
    this.activeKind = kind;
  }

  getTrail(): { x: number; y: number }[] {
    return this.samples.map((s) => ({ x: s.x, y: s.y }));
  }

  push(kind: DynamicMotionKind, landmarks: Landmark3D[], nowMs = performance.now()): number {
    if (this.activeKind !== kind) {
      this.reset(kind);
    }

    const targetIdx =
      kind === 'trace-j'
        ? 20
        : kind === 'trace-z'
          ? 8
          : kind === 'wave-hello' || kind === 'move-out' || kind === 'move-down' || kind === 'move-up'
            ? 12
            : 9;
    const p = landmarks[targetIdx];
    const pinchDist = Math.hypot(
      landmarks[4].x - (landmarks[8].x + landmarks[12].x) * 0.5,
      landmarks[4].y - (landmarks[8].y + landmarks[12].y) * 0.5,
    );
    const spreadAvg =
      (Math.hypot(landmarks[8].x - landmarks[0].x, landmarks[8].y - landmarks[0].y) +
        Math.hypot(landmarks[12].x - landmarks[0].x, landmarks[12].y - landmarks[0].y)) *
      0.5;

    this.samples.push({ x: p.x, y: p.y, t: nowMs, pinchDist, spreadAvg });
    this.samples = this.samples.filter((s) => nowMs - s.t <= WINDOW_MS);

    if (this.samples.length < 6) return 0;

    return this.scoreMotion(kind);
  }

  private scoreMotion(kind: DynamicMotionKind): number {
    const pts = this.samples;
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = maxX - minX;
    const spanY = maxY - minY;

    if (kind === 'trace-j') {
      const lowestIdx = ys.indexOf(maxY);
      const beforeDown = maxY - pts[0].y;
      const hookUp = lowestIdx < pts.length - 2 ? maxY - pts[pts.length - 1].y : 0;
      const progressDown = Math.min(1, Math.max(0, beforeDown / 0.14));
      const progressSide = Math.min(1, Math.max(0, spanX / 0.09));
      const progressHook = Math.min(1, Math.max(0, hookUp / 0.035));
      return progressDown * 0.45 + progressSide * 0.35 + progressHook * 0.2;
    }

    if (kind === 'trace-z') {
      const totalDist = this.pathLength(pts);
      const xReversals = this.countReversals(xs, 0.008);
      const coverage = Math.min(1, spanX / 0.14) * 0.35 + Math.min(1, spanY / 0.11) * 0.3;
      const pathScore = Math.min(1, totalDist / 0.42) * 0.15;
      const revScore = Math.min(1, xReversals / 2) * 0.2;
      return coverage + pathScore + revScore;
    }

    if (kind === 'wave-hello' || kind === 'move-out') {
      return Math.min(1, spanX / 0.12) * 0.7 + Math.min(1, this.pathLength(pts) / 0.16) * 0.3;
    }

    if (kind === 'nod-yes') {
      const yReversals = this.countReversals(ys, 0.008);
      const vertScore = Math.min(1, spanY / 0.09) * 0.55;
      const revScore = Math.min(1, yReversals / 2) * 0.45;
      return vertScore + revScore;
    }

    if (kind === 'pinch-no') {
      const dists = pts.map((p) => p.pinchDist);
      const pinchRange = Math.max(...dists) - Math.min(...dists);
      const latestClosed = dists[dists.length - 1] < 0.09 ? 0.25 : 0;
      return Math.min(1, Math.min(1, pinchRange / 0.075) * 0.85 + latestClosed);
    }

    if (kind === 'circle-chest') {
      const xRev = this.countReversals(xs, 0.007);
      const yRev = this.countReversals(ys, 0.007);
      const coverage = Math.min(1, spanX / 0.08) * 0.3 + Math.min(1, spanY / 0.08) * 0.3;
      const loop = Math.min(1, (xRev + yRev) / 2) * 0.25;
      const travel = Math.min(1, this.pathLength(pts) / 0.24) * 0.15;
      return coverage + loop + travel;
    }

    if (kind === 'move-up') {
      const upward = Math.max(0, pts[0].y - minY);
      return Math.min(1, upward / 0.11) * 0.75 + Math.min(1, spanY / 0.12) * 0.25;
    }

    if (kind === 'move-down') {
      const downward = Math.max(0, maxY - pts[0].y);
      return Math.min(1, downward / 0.11) * 0.75 + Math.min(1, spanY / 0.12) * 0.25;
    }

    if (kind === 'shake-side') {
      const xRev = this.countReversals(xs, 0.007);
      return Math.min(1, spanX / 0.09) * 0.5 + Math.min(1, xRev / 2) * 0.5;
    }

    if (kind === 'tap-twice') {
      const travel = this.pathLength(pts);
      const yRev = this.countReversals(ys, 0.005);
      const xRev = this.countReversals(xs, 0.005);
      return Math.min(1, travel / 0.14) * 0.55 + Math.min(1, (yRev + xRev) / 2) * 0.45;
    }

    if (kind === 'wave-fingers') {
      const spreads = pts.map((p) => p.spreadAvg);
      const range = Math.max(...spreads) - Math.min(...spreads);
      const travel = this.pathLength(pts);
      return Math.min(1, Math.max(range / 0.055, travel / 0.18));
    }

    return 0;
  }

  private countReversals(values: number[], threshold: number): number {
    let reversals = 0;
    let prevDelta = 0;
    for (let i = 2; i < values.length; i += 2) {
      const d = values[i] - values[i - 2];
      if (Math.abs(d) < threshold) continue;
      if (prevDelta !== 0 && Math.sign(d) !== Math.sign(prevDelta)) reversals++;
      prevDelta = d;
    }
    return reversals;
  }

  private pathLength(pts: TrailSample[]): number {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return total;
  }
}
