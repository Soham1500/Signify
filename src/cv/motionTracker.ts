import type { DynamicMotionKind, Landmark3D } from '../types/sign';

export interface TrailSample {
  x: number;
  y: number;
  t: number;
  pinchDist: number;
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

    // Choose tracked joint based on motion kind
    const targetIdx =
      kind === 'trace-j' ? 20 : kind === 'trace-z' ? 8 : kind === 'wave-hello' ? 12 : 9;
    const p = landmarks[targetIdx];
    const pinchDist = Math.hypot(
      landmarks[4].x - (landmarks[8].x + landmarks[12].x) * 0.5,
      landmarks[4].y - (landmarks[8].y + landmarks[12].y) * 0.5,
    );

    this.samples.push({ x: p.x, y: p.y, t: nowMs, pinchDist });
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
      // Pinky goes DOWN then curves sideways and hooks slightly UP
      const lowestIdx = ys.indexOf(maxY);
      const beforeDown = maxY - pts[0].y;
      const hookUp = lowestIdx < pts.length - 2 ? maxY - pts[pts.length - 1].y : 0;
      const progressDown = Math.min(1, Math.max(0, beforeDown / 0.14));
      const progressSide = Math.min(1, Math.max(0, spanX / 0.09));
      const progressHook = Math.min(1, Math.max(0, hookUp / 0.035));
      return progressDown * 0.45 + progressSide * 0.35 + progressHook * 0.2;
    }

    if (kind === 'trace-z') {
      // Horizontal sweep + diagonal drop + horizontal sweep -> strong X & Y coverage with direction reversals
      const totalDist = this.pathLength(pts);
      let xReversals = 0;
      let prevDx = 0;
      for (let i = 2; i < pts.length; i += 2) {
        const dx = pts[i].x - pts[i - 2].x;
        if (Math.abs(dx) < 0.008) continue;
        if (prevDx !== 0 && Math.sign(dx) !== Math.sign(prevDx)) xReversals++;
        prevDx = dx;
      }
      const coverage = Math.min(1, spanX / 0.14) * 0.35 + Math.min(1, spanY / 0.11) * 0.3;
      const pathScore = Math.min(1, totalDist / 0.42) * 0.15;
      const revScore = Math.min(1, xReversals / 2) * 0.2;
      return coverage + pathScore + revScore;
    }

    if (kind === 'wave-hello') {
      // Flat hand sweeping smoothly horizontally/outward
      return Math.min(1, spanX / 0.13) * 0.8 + Math.min(1, this.pathLength(pts) / 0.18) * 0.2;
    }

    if (kind === 'nod-yes') {
      // S-fist nodding up & down (vertical reversals!)
      let yReversals = 0;
      let prevDy = 0;
      for (let i = 2; i < pts.length; i += 2) {
        const dy = pts[i].y - pts[i - 2].y;
        if (Math.abs(dy) < 0.008) continue;
        if (prevDy !== 0 && Math.sign(dy) !== Math.sign(prevDy)) yReversals++;
        prevDy = dy;
      }
      const vertScore = Math.min(1, spanY / 0.09) * 0.55;
      const revScore = Math.min(1, yReversals / 2) * 0.45;
      return vertScore + revScore;
    }

    if (kind === 'pinch-no') {
      // Index+middle tip distance to thumb oscillates (open -> closed pinch)
      const dists = pts.map((p) => p.pinchDist);
      const pinchRange = Math.max(...dists) - Math.min(...dists);
      const latestClosed = dists[dists.length - 1] < 0.09 ? 0.25 : 0;
      return Math.min(1, Math.min(1, pinchRange / 0.075) * 0.85 + latestClosed);
    }

    return 0;
  }

  private pathLength(pts: TrailSample[]): number {
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return total;
  }
}
