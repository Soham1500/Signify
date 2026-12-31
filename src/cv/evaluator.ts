import { STATIC_SIGNS, SIGN_MAP } from '../data/signs';
import type {
  ClassificationCandidate,
  EvaluationResult,
  FingerEvaluation,
  FingerName,
  FingerState,
  HandFeatures,
  SignDefinition,
  ThumbSlot,
} from '../types/sign';
import { FINGER_NAMES } from './features';

const STATE_ORDER: Record<FingerState, number> = {
  curled: 0,
  hooked: 1,
  curved: 2,
  half: 3,
  extended: 4,
};

function stateMatchScore(detected: FingerState, expected: FingerState[]): number {
  if (expected.includes(detected)) return 1.0;

  let minDiff = 4;
  for (const exp of expected) {
    const d = Math.abs(STATE_ORDER[detected] - STATE_ORDER[exp]);
    if (d < minDiff) minDiff = d;
  }
  if (minDiff === 1) return 0.55;
  if (minDiff === 2) return 0.25;
  return 0.0;
}

function evaluateThumbSlot(features: HandFeatures, slot: ThumbSlot): number {
  const { thumbPos, thumbTipTo } = features;
  const r = thumbPos.tuckIndexRatio;

  switch (slot) {
    case 'any':
      return 1;
    case 'side-index':
      if (thumbPos.sideOfIndex) return 1;
      if (r < 0.52 && thumbPos.thumbTipAboveMcp) return 0.65;
      return 0.15;
    case 'across-front':
      if (thumbPos.betweenIM && thumbPos.thumbTipAboveMcp) return 0.25;
      if (thumbPos.acrossFront || r >= 0.45) return 1;
      if (r >= 0.2) return 0.55;
      return 0.2;
    case 'under-index': // T: between index & middle (0.15..0.9)
      if (r >= 0.1 && r <= 0.92) return 1;
      if (r >= -0.1 && r <= 1.25) return 0.55;
      return 0.15;
    case 'under-middle': // N: between middle & ring (0.9..1.85)
      if (r > 0.85 && r <= 1.88) return 1;
      if (r >= 0.5 && r <= 2.2) return 0.55;
      return 0.15;
    case 'under-ring': // M: between ring & pinky (> 1.85)
      if (r > 1.82) return 1;
      if (r >= 1.45) return 0.55;
      return 0.15;
    case 'between-im': // K, P: thumb tucked up between index & middle
      if (thumbPos.betweenIM) return 1;
      if (r >= -0.15 && r <= 1.35) return 0.55;
      return 0.15;
    case 'out-open':
      return features.fingerStates.thumb === 'extended' ? 1 : features.fingerStates.thumb === 'half' ? 0.65 : 0.2;
    case 'touch-index':
      return thumbTipTo.index <= 0.45 ? 1 : thumbTipTo.index <= 0.65 ? 0.55 : 0.1;
    case 'touch-middle':
      return thumbTipTo.middle <= 0.52 ? 1 : thumbTipTo.middle <= 0.72 ? 0.55 : 0.1;
    case 'touch-ring':
      return thumbTipTo.ring <= 0.5 ? 1 : thumbTipTo.ring <= 0.7 ? 0.55 : 0.1;
    case 'touch-pinky':
      return thumbTipTo.pinky <= 0.5 ? 1 : thumbTipTo.pinky <= 0.72 ? 0.55 : 0.1;
    case 'curved-oppose':
      return thumbTipTo.index >= 0.42 && thumbTipTo.index <= 1.45 ? 1 : 0.35;
    default:
      return 1;
  }
}

export function evaluateSign(
  features: HandFeatures,
  sign: SignDefinition,
  motionProgress?: number,
): EvaluationResult {
  let weightedSum = 0;
  let totalWeight = 0;
  const fingerFeedback: FingerEvaluation[] = [];
  const globalTips: string[] = [];

  for (const finger of FINGER_NAMES) {
    const rule = sign.rules.fingers[finger];
    const w = rule.weight ?? 1.0;
    const detected = features.fingerStates[finger];
    let s = stateMatchScore(detected, rule.states);

    // Subtle extra nudge for thumb-tuck letters (A, S, T, N, M)
    if (finger === 'thumb' && sign.rules.thumbSlot && sign.rules.thumbSlot !== 'any') {
      const slotScore = evaluateThumbSlot(features, sign.rules.thumbSlot);
      if (slotScore < s) {
        s = s * 0.45 + slotScore * 0.55;
      }
    }

    weightedSum += s * w;
    totalWeight += w;

    const status = s >= 0.85 ? 'ok' : s >= 0.5 ? 'warn' : 'fix';
    const message =
      status === 'ok'
        ? `Great ${finger} position`
        : status === 'warn'
          ? `Almost — ${rule.fixHint.charAt(0).toLowerCase()}${rule.fixHint.slice(1)}`
          : rule.fixHint;

    fingerFeedback.push({
      finger,
      status,
      detectedState: detected,
      expectedStates: rule.states,
      message,
    });
  }

  // Hand orientation check
  if (sign.rules.orientation !== 'any') {
    const oriWeight = 1.25;
    const match = features.pointingDir === sign.rules.orientation;
    const oriScore = match ? 1.0 : 0.15;
    weightedSum += oriScore * oriWeight;
    totalWeight += oriWeight;
    if (!match) {
      globalTips.push(
        sign.rules.orientationHint ??
          `Rotate your hand so it points ${sign.rules.orientation === 'side' ? 'horizontally sideways' : sign.rules.orientation === 'down' ? 'downward' : 'upright'}.`,
      );
    }
  }

  // Thumb slot dedicated weight (crucial for A/S/T/N/M & K/V!)
  if (sign.rules.thumbSlot && sign.rules.thumbSlot !== 'any') {
    const slotW =
      sign.rules.thumbSlot === 'under-index' ||
      sign.rules.thumbSlot === 'under-middle' ||
      sign.rules.thumbSlot === 'under-ring' ||
      sign.rules.thumbSlot === 'between-im' ||
      sign.rules.thumbSlot === 'side-index'
        ? 1.7
        : 1.0;
    const slotScore = evaluateThumbSlot(features, sign.rules.thumbSlot);
    weightedSum += slotScore * slotW;
    totalWeight += slotW;
    if (slotScore < 0.7 && sign.rules.thumbSlotHint) {
      globalTips.push(sign.rules.thumbSlotHint);
      const tRow = fingerFeedback.find((f) => f.finger === 'thumb');
      if (tRow && tRow.status === 'ok') {
        tRow.status = slotScore >= 0.45 ? 'warn' : 'fix';
        tRow.message = sign.rules.thumbSlotHint;
      }
    }
  }

  // Spread / Crossing rules (V vs U vs R, B vs 4)
  if (sign.rules.spreads) {
    for (const sp of sign.rules.spreads) {
      const w = sp.weight ?? 1.2;
      const key = `${sp.fingers[0]}-${sp.fingers[1]}`;
      const d = features.pairDist[key] ?? 0.3;
      let score = 1;

      if (sp.mode === 'apart') {
        score = d >= 0.36 ? 1 : d >= 0.25 ? 0.55 : 0.1;
      } else if (sp.mode === 'together') {
        score = d <= 0.30 && !(key === 'index-middle' && features.indexMiddleCrossed) ? 1 : d <= 0.40 ? 0.55 : 0.15;
      } else if (sp.mode === 'crossed') {
        score = features.indexMiddleCrossed ? 1 : d <= 0.22 ? 0.5 : 0.08;
      }

      weightedSum += score * w;
      totalWeight += w;

      if (score < 0.75) {
        globalTips.push(sp.fixHint);
        const fA = fingerFeedback.find((f) => f.finger === sp.fingers[0]);
        const fB = fingerFeedback.find((f) => f.finger === sp.fingers[1]);
        for (const row of [fA, fB]) {
          if (row && row.status === 'ok') {
            row.status = score >= 0.45 ? 'warn' : 'fix';
            row.message = sp.fixHint;
          }
        }
      }
    }
  }

  // Touch / Gap rules (F/9, O/0, C, D, 6, 7, 8)
  if (sign.rules.touches) {
    for (const tr of sign.rules.touches) {
      const w = tr.weight ?? 1.5;
      const targetFinger = tr.a === 'thumb' ? tr.b : tr.a;
      const dist =
        targetFinger === 'thumb'
          ? 0
          : features.thumbTipTo[targetFinger as Exclude<FingerName, 'thumb'>];

      let score = 1;
      if (tr.invert) {
        const minD = tr.minDist ?? 0.42;
        score = dist >= minD ? 1 : dist >= minD - 0.14 ? 0.5 : 0.12;
      } else {
        score = dist <= tr.maxDist ? 1 : dist <= tr.maxDist + 0.18 ? 0.5 : 0.12;
      }

      weightedSum += score * w;
      totalWeight += w;

      if (score < 0.75) {
        globalTips.push(tr.fixHint);
        const row = fingerFeedback.find((f) => f.finger === targetFinger);
        if (row && row.status === 'ok') {
          row.status = score >= 0.45 ? 'warn' : 'fix';
          row.message = tr.fixHint;
        }
      }
    }
  }

  let poseScore = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;
  poseScore = Math.max(0, Math.min(100, poseScore));

  // Combine handshape score + dynamic motion progress for motion signs (J, Z, HELLO, YES, NO)
  let finalScore = poseScore;
  if (sign.type === 'dynamic' && typeof motionProgress === 'number') {
    const motionPct = Math.round(Math.max(0, Math.min(1, motionProgress)) * 100);
    finalScore = Math.round(poseScore * 0.45 + motionPct * 0.55);
    if (motionPct < 85 && sign.rules.motionHint) {
      globalTips.unshift(sign.rules.motionHint);
    }
  }

  const threshold = sign.type === 'dynamic' ? 78 : 82;
  const isMatch =
    sign.type === 'dynamic'
      ? poseScore >= 68 && (motionProgress ?? 0) >= 0.78
      : finalScore >= threshold;

  return {
    signId: sign.id,
    score: finalScore,
    isMatch,
    fingerFeedback,
    globalTips: [...new Set(globalTips)].slice(0, 3),
    motionProgress,
    motionHint: sign.rules.motionHint,
  };
}

export function evaluateSignById(
  features: HandFeatures,
  signId: string,
  motionProgress?: number,
): EvaluationResult | null {
  const sign = SIGN_MAP[signId];
  if (!sign) return null;
  return evaluateSign(features, sign, motionProgress);
}

/**
 * Classifies a live hand pose across all static ASL signs (collapsing identical pairs like
 * O/0, V/2, F/9 into clean combined labels so users aren't confused by duplicate ties).
 */
export function classifyTopSigns(features: HandFeatures, topN = 3): ClassificationCandidate[] {
  const scored: ClassificationCandidate[] = [];
  const seenShared = new Set<string>();
  const sharedLabels: Record<string, string> = {
    O: 'O / 0',
    '0': 'O / 0',
    V: 'V / 2',
    '2': 'V / 2',
    F: 'F / 9',
    '9': 'F / 9',
  };

  for (const sign of STATIC_SIGNS) {
    // Keep Free Sign focused on unambiguous single-hand alphabet, numbers & ILY (exclude body-location pronouns ME/YOU/MY/YOUR)
    if (sign.id === 'ME' || sign.id === 'YOU' || sign.id === 'MY' || sign.id === 'YOUR') continue;
    const canonical = sharedLabels[sign.id] ?? sign.id;
    if (seenShared.has(canonical)) continue;
    seenShared.add(canonical);

    const res = evaluateSign(features, sign);
    scored.push({
      signId: sign.id,
      label: sharedLabels[sign.id] ? `${sharedLabels[sign.id]}` : sign.label.replace(/^Letter |^Number /, ''),
      score: res.score,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topN);
}
