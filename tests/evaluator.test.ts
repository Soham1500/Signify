import { describe, expect, it } from 'vitest';
import { classifyTopSigns, evaluateSign } from '../src/cv/evaluator';
import { extractHandFeatures } from '../src/cv/features';
import { MotionTracker } from '../src/cv/motionTracker';
import { SIGN_POSES } from '../src/data/signPoses';
import { SIGN_MAP, SIGNS, STATIC_SIGNS } from '../src/data/signs';
import { SENTENCE_CATEGORIES, SENTENCES } from '../src/data/sentences';
import type { Landmark3D } from '../src/types/sign';
import { splitIntoSentences } from '../src/utils/documentParser';
import { translateTextToSigns } from '../src/utils/textToSign';

// Realistic anatomical 3D hand generator (wrist at (0.5, 0.8), palmSize = 0.2 -> middle MCP at (0.5, 0.6))
function makeHand(opts: {
  thumb?: [number, number, number][]; // 2 or 3 pts relative to palm (mcp, ip, tip)
  index: 'ext' | 'curl' | 'curve' | 'hook';
  middle: 'ext' | 'curl' | 'curve';
  ring: 'ext' | 'curl' | 'curve';
  pinky: 'ext' | 'curl' | 'curve';
  indexDx?: number;
  middleDx?: number;
  ringDx?: number;
  pinkyDx?: number;
  thumbTip?: [number, number, number];
  thumbMode?: 'out' | 'side-index' | 'across' | 't' | 'n' | 'm' | 'k' | 'c' | 'touch-index' | 'touch-middle' | 'touch-ring' | 'touch-pinky';
  rotate?: 'none' | 'side' | 'down';
  mirrorX?: boolean;
}): Landmark3D[] {
  const S = 0.2;
  const W: Landmark3D = { x: 0.5, y: 0.8, z: 0 };
  const p = (dx: number, dy: number, dz = 0): Landmark3D => ({
    x: W.x + dx * S,
    y: W.y + dy * S,
    z: dz * S,
  });

  // Base MCP knuckles: index at -0.34, middle at -0.1, ring at +0.16, pinky at +0.42 (right hand palm facing viewer -> index left? mirror invariant!)
  // Let's keep index=x:-0.32, middle=x:-0.08, ring=x:+0.16, pinky=x:+0.38 (so axis 5->17 runs +X!)
  const iMcp = p(-0.32, -0.96);
  const mMcp = p(-0.08, -1.0);
  const rMcp = p(0.16, -0.95);
  const pMcp = p(0.38, -0.84);

  function buildFinger(
    mcp: Landmark3D,
    mode: 'ext' | 'curl' | 'curve' | 'hook',
    baseLen: number,
    spreadDx = 0,
  ): [Landmark3D, Landmark3D, Landmark3D, Landmark3D] {
    if (mode === 'ext') {
      return [
        mcp,
        { x: mcp.x + spreadDx * 0.35 * S, y: mcp.y - baseLen * 0.42 * S, z: mcp.z },
        { x: mcp.x + spreadDx * 0.7 * S, y: mcp.y - baseLen * 0.74 * S, z: mcp.z },
        { x: mcp.x + spreadDx * S, y: mcp.y - baseLen * S, z: mcp.z },
      ];
    }
    if (mode === 'curl') {
      return [
        mcp,
        { x: mcp.x, y: mcp.y - baseLen * 0.14 * S, z: mcp.z - 0.18 * S },
        { x: mcp.x, y: mcp.y + baseLen * 0.14 * S, z: mcp.z - 0.24 * S },
        { x: mcp.x, y: mcp.y + baseLen * 0.24 * S, z: mcp.z - 0.08 * S },
      ];
    }
    if (mode === 'hook') {
      // ASL X: PIP raised high above MCP, DIP & TIP bent back downward
      return [
        mcp,
        { x: mcp.x, y: mcp.y - baseLen * 0.44 * S, z: mcp.z - 0.06 * S },
        { x: mcp.x, y: mcp.y - baseLen * 0.32 * S, z: mcp.z - 0.32 * S },
        { x: mcp.x, y: mcp.y - baseLen * 0.06 * S, z: mcp.z - 0.26 * S },
      ];
    }
    // curve (C / O / D / F / 6 / 7 / 8 / 9)
    return [
      mcp,
      { x: mcp.x + spreadDx * 0.2 * S, y: mcp.y - baseLen * 0.36 * S, z: mcp.z - 0.16 * S },
      { x: mcp.x + spreadDx * 0.3 * S, y: mcp.y - baseLen * 0.44 * S, z: mcp.z - 0.46 * S },
      { x: mcp.x + spreadDx * 0.3 * S, y: mcp.y - baseLen * 0.28 * S, z: mcp.z - 0.62 * S },
    ];
  }

  const idx = buildFinger(iMcp, opts.index, 0.92, opts.indexDx ?? 0);
  const mid = buildFinger(mMcp, opts.middle, 1.02, opts.middleDx ?? 0);
  const rng = buildFinger(rMcp, opts.ring, 0.93, opts.ringDx ?? 0);
  const pnk = buildFinger(pMcp, opts.pinky, 0.78, opts.pinkyDx ?? 0);

  // Thumb base
  const tCmc = p(-0.34, -0.32);
  let tMcp = p(-0.56, -0.62);
  let tIp = p(-0.74, -0.88);
  let tTip = p(-0.92, -1.1);

  switch (opts.thumbMode ?? 'across') {
    case 'out':
      tMcp = p(-0.58, -0.58);
      tIp = p(-0.88, -0.78);
      tTip = p(-1.16, -0.98);
      break;
    case 'side-index':
      tMcp = p(-0.54, -0.62);
      tIp = p(-0.50, -0.94);
      tTip = p(-0.46, -1.24);
      break;
    case 'across':
      tMcp = p(-0.42, -0.68);
      tIp = p(-0.18, -0.78, -0.18);
      tTip = p(0.08, -0.80, -0.22);
      break;
    case 't': // between index (-0.32) & middle (-0.08) -> ratio ~0.45
      tMcp = p(-0.42, -0.68);
      tIp = p(-0.30, -0.82, -0.1);
      tTip = p(-0.20, -0.92, -0.16);
      break;
    case 'n': // between middle (-0.08) & ring (+0.16) -> ratio ~1.4
      tMcp = p(-0.40, -0.66);
      tIp = p(-0.16, -0.78, -0.1);
      tTip = p(0.02, -0.88, -0.16);
      break;
    case 'm': // between ring (+0.16) & pinky (+0.38) -> ratio ~2.4
      tMcp = p(-0.38, -0.66);
      tIp = p(-0.04, -0.76, -0.1);
      tTip = p(0.24, -0.84, -0.16);
      break;
    case 'k': // thumb tucked up between index & middle
      tMcp = p(-0.42, -0.72);
      tIp = p(-0.32, -0.96, -0.12);
      tTip = p(-0.20, -1.20, -0.16);
      break;
    case 'c': // thumb curved opposing fingers with wide gap
      tMcp = p(-0.50, -0.58);
      tIp = p(-0.58, -0.76, -0.28);
      tTip = p(-0.48, -0.70, -0.54);
      break;
    case 'touch-index':
      tMcp = p(-0.50, -0.64);
      tIp = p(-0.48, -0.90, -0.28);
      tTip = { x: idx[3].x - 0.02 * S, y: idx[3].y + 0.08 * S, z: idx[3].z };
      break;
    case 'touch-middle':
      tMcp = p(-0.48, -0.64);
      tIp = p(-0.32, -0.90, -0.28);
      tTip = { x: mid[3].x, y: mid[3].y + 0.08 * S, z: mid[3].z };
      break;
    case 'touch-ring':
      tMcp = p(-0.46, -0.64);
      tIp = p(-0.14, -0.88, -0.28);
      tTip = { x: rng[3].x, y: rng[3].y + 0.08 * S, z: rng[3].z };
      break;
    case 'touch-pinky':
      tMcp = p(-0.44, -0.64);
      tIp = p(0.04, -0.86, -0.28);
      tTip = { x: pnk[3].x, y: pnk[3].y + 0.08 * S, z: pnk[3].z };
      break;
  }

  let lm: Landmark3D[] = [W, tCmc, tMcp, tIp, tTip, ...idx, ...mid, ...rng, ...pnk];

  if (opts.rotate === 'side') {
    lm = lm.map((pt) => {
      const dx = pt.x - 0.5;
      const dy = pt.y - 0.65;
      return { x: 0.5 - dy, y: 0.65 + dx, z: pt.z };
    });
  } else if (opts.rotate === 'down') {
    lm = lm.map((pt) => {
      const dx = pt.x - 0.5;
      const dy = pt.y - 0.65;
      return { x: 0.5 - dx, y: 0.65 - dy, z: pt.z };
    });
  }

  if (opts.mirrorX) {
    lm = lm.map((pt) => ({ x: 1 - pt.x, y: pt.y, z: pt.z }));
  }

  return lm;
}

const FIXTURES: Record<string, Landmark3D[]> = {
  A: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'side-index' }),
  B: makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'ext', thumbMode: 'across' }),
  C: makeHand({ index: 'curve', middle: 'curve', ring: 'curve', pinky: 'curve', thumbMode: 'c' }),
  D: makeHand({ index: 'ext', middle: 'curve', ring: 'curve', pinky: 'curve', thumbMode: 'touch-middle' }),
  E: makeHand({ index: 'hook', middle: 'hook', ring: 'hook', pinky: 'hook', thumbMode: 'across' }),
  F: makeHand({ index: 'curve', middle: 'ext', ring: 'ext', pinky: 'ext', thumbMode: 'touch-index' }),
  G: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'out', rotate: 'side' }),
  H: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', thumbMode: 'across', rotate: 'side' }),
  I: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'ext', thumbMode: 'across' }),
  K: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: -0.14, middleDx: 0.14, thumbMode: 'k' }),
  L: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'out' }),
  M: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'm' }),
  N: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'n' }),
  O: makeHand({ index: 'curve', middle: 'curve', ring: 'curve', pinky: 'curve', thumbMode: 'touch-index' }),
  P: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: -0.12, middleDx: 0.12, thumbMode: 'k', rotate: 'down' }),
  Q: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'out', rotate: 'down' }),
  R: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: 0.24, middleDx: -0.22, thumbMode: 'across' }),
  S: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'across' }),
  T: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 't' }),
  U: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: 0.04, middleDx: -0.02, thumbMode: 'across' }),
  V: makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: -0.24, middleDx: 0.24, thumbMode: 'across' }),
  W: makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'curl', indexDx: -0.24, middleDx: 0, ringDx: 0.24, thumbMode: 'touch-pinky' }),
  X: makeHand({ index: 'hook', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'across' }),
  Y: makeHand({ index: 'curl', middle: 'curl', ring: 'curl', pinky: 'ext', thumbMode: 'out' }),
  '0': makeHand({ index: 'curve', middle: 'curve', ring: 'curve', pinky: 'curve', thumbMode: 'touch-index' }),
  '1': makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'across' }),
  '2': makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: -0.24, middleDx: 0.24, thumbMode: 'across' }),
  '3': makeHand({ index: 'ext', middle: 'ext', ring: 'curl', pinky: 'curl', indexDx: -0.18, middleDx: 0.18, thumbMode: 'out' }),
  '4': makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'ext', indexDx: -0.26, middleDx: -0.08, ringDx: 0.12, pinkyDx: 0.30, thumbMode: 'across' }),
  '5': makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'ext', indexDx: -0.26, middleDx: -0.08, ringDx: 0.12, pinkyDx: 0.30, thumbMode: 'out' }),
  '6': makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'curve', thumbMode: 'touch-pinky' }),
  '7': makeHand({ index: 'ext', middle: 'ext', ring: 'curve', pinky: 'ext', thumbMode: 'touch-ring' }),
  '8': makeHand({ index: 'ext', middle: 'curve', ring: 'ext', pinky: 'ext', thumbMode: 'touch-middle' }),
  '9': makeHand({ index: 'curve', middle: 'ext', ring: 'ext', pinky: 'ext', thumbMode: 'touch-index' }),
  ME: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'across' }),
  YOU: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'curl', thumbMode: 'across' }),
  MY: makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'ext', thumbMode: 'across' }),
  YOUR: makeHand({ index: 'ext', middle: 'ext', ring: 'ext', pinky: 'ext', thumbMode: 'out' }),
  ILY: makeHand({ index: 'ext', middle: 'curl', ring: 'curl', pinky: 'ext', thumbMode: 'out' }),
};

describe('ASL curriculum & static evaluator', () => {
  it('defines 66 unique signs with SVG poses and fixtures for all static signs', () => {
    expect(SIGNS.length).toBe(66);
    const ids = new Set(SIGNS.map((s) => s.id));
    expect(ids.size).toBe(66);
    for (const s of SIGNS) {
      expect(SIGN_POSES[s.id], `Missing SVG pose for ${s.id}`).toBeDefined();
    }
    for (const s of STATIC_SIGNS) {
      expect(FIXTURES[s.id], `Missing fixture for ${s.id}`).toBeDefined();
    }
  });

  for (const sign of STATIC_SIGNS) {
    it(`matches ideal ${sign.label} (${sign.id}) >= 85%`, () => {
      const features = extractHandFeatures(FIXTURES[sign.id], 'Right');
      const res = evaluateSign(features, sign);
      expect(res.score, `${sign.id} scored ${res.score}: ${JSON.stringify(res.fingerFeedback)}`).toBeGreaterThanOrEqual(85);
      expect(res.isMatch).toBe(true);
    });
  }

  it('works symmetrically when horizontally mirrored (left hand / selfie camera)', () => {
    const sampleIds = ['A', 'B', 'C', 'F', 'L', 'R', 'S', 'T', 'N', 'M', 'U', 'V', 'W', '3', '6', 'ILY'];
    for (const id of sampleIds) {
      const mirrored = FIXTURES[id].map((p) => ({ x: 1 - p.x, y: p.y, z: p.z }));
      const res = evaluateSign(extractHandFeatures(mirrored, 'Left'), SIGN_MAP[id]);
      expect(res.isMatch, `Mirrored ${id} scored ${res.score}`).toBe(true);
    }
  });

  it('distinguishes key confusable ASL pairs cleanly', () => {
    const score = (poseId: string, targetId: string) =>
      evaluateSign(extractHandFeatures(FIXTURES[poseId]), SIGN_MAP[targetId]).score;

    // Fist thumb-placement family: A, S, T, N, M
    expect(score('A', 'A')).toBeGreaterThan(score('A', 'S'));
    expect(score('S', 'S')).toBeGreaterThan(score('S', 'A'));
    expect(score('T', 'T')).toBeGreaterThan(score('T', 'M'));
    expect(score('M', 'M')).toBeGreaterThan(score('M', 'T'));
    expect(score('N', 'N')).toBeGreaterThan(score('N', 'A'));

    // Two-finger family: U vs V vs R vs K
    expect(score('U', 'U')).toBeGreaterThan(score('U', 'V'));
    expect(score('V', 'V')).toBeGreaterThan(score('V', 'U'));
    expect(score('R', 'R')).toBeGreaterThan(score('R', 'U'));
    expect(score('R', 'R')).toBeGreaterThan(score('R', 'V'));
    expect(score('K', 'K')).toBeGreaterThan(score('K', 'V'));

    // Orientation pairs: G vs L vs Q, K vs P
    expect(score('G', 'G')).toBeGreaterThan(score('G', 'L'));
    expect(score('Q', 'Q')).toBeGreaterThan(score('Q', 'G'));
    expect(score('P', 'P')).toBeGreaterThan(score('P', 'K'));

    // C vs O, W vs 3, I vs Y, 4 vs 5, B vs 4
    expect(score('C', 'C')).toBeGreaterThan(score('C', 'O'));
    expect(score('O', 'O')).toBeGreaterThan(score('O', 'C'));
    expect(score('W', 'W')).toBeGreaterThan(score('W', '3'));
    expect(score('3', '3')).toBeGreaterThan(score('3', 'W'));
    expect(score('I', 'I')).toBeGreaterThan(score('I', 'Y'));
    expect(score('Y', 'Y')).toBeGreaterThan(score('Y', 'I'));
    expect(score('4', '4')).toBeGreaterThan(score('4', '5'));
    expect(score('5', '5')).toBeGreaterThan(score('5', '4'));
    expect(score('B', 'B')).toBeGreaterThan(score('B', '4'));
  });

  it('classifies top signs accurately in Free Sign mode', () => {
    const cases: [string, string][] = [
      ['L', 'L'],
      ['Y', 'Y'],
      ['ILY', 'ILY'],
      ['W', 'W'],
      ['3', '3'],
      ['6', '6'],
      ['7', '7'],
      ['8', '8'],
      ['F', 'F'],
    ];
    for (const [poseId, expectedTop] of cases) {
      const top = classifyTopSigns(extractHandFeatures(FIXTURES[poseId]), 3);
      expect(top[0].signId, `Expected ${expectedTop}, got ${JSON.stringify(top)}`).toBe(expectedTop);
    }
  });
});

describe('MotionTracker dynamic signs', () => {
  const mkLandmarks = (x: number, y: number, pinchOffset = 0.02): Landmark3D[] =>
    Array.from({ length: 21 }, (_, idx) => {
      if (idx === 4) return { x: x - pinchOffset, y, z: 0 };
      if (idx === 8 || idx === 12) return { x: x + pinchOffset, y, z: 0 };
      return { x, y, z: 0 };
    });

  it('scores a J scoop path >= 0.8', () => {
    const mt = new MotionTracker();
    const pts: [number, number][] = [
      [0.5, 0.3], [0.5, 0.38], [0.5, 0.45], [0.49, 0.5], [0.44, 0.52], [0.39, 0.49], [0.37, 0.44],
    ];
    let last = 0;
    pts.forEach(([x, y], i) => {
      last = mt.push('trace-j', mkLandmarks(x, y), i * 100);
    });
    expect(last).toBeGreaterThanOrEqual(0.8);
  });

  it('scores a Z zig-zag path >= 0.8', () => {
    const mt = new MotionTracker();
    const pts: [number, number][] = [
      [0.35, 0.32], [0.45, 0.32], [0.55, 0.32],
      [0.48, 0.40], [0.41, 0.48], [0.35, 0.54],
      [0.45, 0.54], [0.56, 0.54],
    ];
    let last = 0;
    pts.forEach(([x, y], i) => {
      last = mt.push('trace-z', mkLandmarks(x, y), i * 100);
    });
    expect(last).toBeGreaterThanOrEqual(0.8);
  });

  it('scores a nodding YES motion >= 0.8', () => {
    const mt = new MotionTracker();
    const ys = [0.45, 0.53, 0.59, 0.52, 0.45, 0.52, 0.59, 0.50];
    let last = 0;
    ys.forEach((y, i) => {
      last = mt.push('nod-yes', mkLandmarks(0.5, y), i * 100);
    });
    expect(last).toBeGreaterThanOrEqual(0.8);
  });

  it('scores an open-then-pinch NO snap >= 0.8', () => {
    const mt = new MotionTracker();
    const gaps = [0.06, 0.055, 0.02, 0.008, 0.055, 0.012, 0.005];
    let last = 0;
    gaps.forEach((g, i) => {
      last = mt.push('pinch-no', mkLandmarks(0.5, 0.5, g), i * 100);
    });
    expect(last).toBeGreaterThanOrEqual(0.8);
  });

  it('scores new dynamic motion kinds (circle-chest, move-up, move-down, shake-side)', () => {
    const mtCircle = new MotionTracker();
    const circle: [number, number][] = [
      [0.50, 0.40], [0.58, 0.45], [0.58, 0.54], [0.50, 0.58], [0.42, 0.53], [0.42, 0.44], [0.50, 0.40],
    ];
    let cScore = 0;
    circle.forEach(([x, y], i) => { cScore = mtCircle.push('circle-chest', mkLandmarks(x, y), i * 100); });
    expect(cScore).toBeGreaterThanOrEqual(0.8);

    const mtUp = new MotionTracker();
    let uScore = 0;
    [0.62, 0.58, 0.54, 0.50, 0.46, 0.43].forEach((y, i) => {
      uScore = mtUp.push('move-up', mkLandmarks(0.5, y), i * 100);
    });
    expect(uScore).toBeGreaterThanOrEqual(0.8);

    const mtDown = new MotionTracker();
    let dScore = 0;
    [0.38, 0.42, 0.46, 0.50, 0.54, 0.58].forEach((y, i) => {
      dScore = mtDown.push('move-down', mkLandmarks(0.5, y), i * 100);
    });
    expect(dScore).toBeGreaterThanOrEqual(0.8);

    const mtShake = new MotionTracker();
    let sScore = 0;
    [0.44, 0.52, 0.57, 0.49, 0.43, 0.52, 0.56].forEach((x, i) => {
      sScore = mtShake.push('shake-side', mkLandmarks(x, 0.5), i * 100);
    });
    expect(sScore).toBeGreaterThanOrEqual(0.8);
  });
});

describe('Text-to-Sign sequence translator', () => {
  it('matches multi-word phrases like "thank you" and "i love you"', () => {
    const res = translateTextToSigns('Thank you, I love you!');
    expect(res.steps.map((s) => s.signId)).toEqual(['THANK_YOU', 'ILY']);
    expect(res.steps[0].kind).toBe('phrase');
    expect(res.steps[0].meaningText.toLowerCase()).toContain('gratitude');
    expect(res.grammarTip).toBeTruthy();
  });

  it('drops helper words in gloss mode and detects WH-question cues', () => {
    const res = translateTextToSigns('What is the name?', { glossMode: true });
    expect(res.steps.map((s) => s.signId)).toEqual(['WHAT', 'NAME']);
    expect(res.skippedWords).toEqual(['is', 'the']);
    expect(res.grammarTip?.toLowerCase()).toContain('furrow');
  });

  it('keeps helper words when gloss mode is disabled', () => {
    const res = translateTextToSigns('Where is water?', { glossMode: false });
    expect(res.skippedWords).toEqual([]);
    expect(res.steps.some((s) => s.kind === 'fingerspell' && s.sourceText === 'is')).toBe(true);
  });

  it('fingerspells unknown names and expands multi-digit numbers', () => {
    const res = translateTextToSigns('Hi Soham 25');
    expect(res.steps.map((s) => s.signId)).toEqual(['HELLO', 'S', 'O', 'H', 'A', 'M', '2', '5']);
    expect(res.steps[1].groupPosition).toEqual({ word: 'Soham', index: 1, total: 5 });
    expect(res.steps[6].kind).toBe('number');
    expect(res.fingerspelledWords).toEqual(['Soham']);
  });
});

describe('v2.0 500-sentence library & document splitter', () => {
  it('stores exactly 500 unique sentences (50 per category across 10 categories)', () => {
    expect(SENTENCE_CATEGORIES.length).toBe(10);
    expect(SENTENCES.length).toBe(500);
    const ids = new Set(SENTENCES.map((s) => s.id));
    expect(ids.size).toBe(500);
    const texts = new Set(SENTENCES.map((s) => s.text.toLowerCase().trim()));
    expect(texts.size).toBe(500);
    for (const cat of SENTENCE_CATEGORIES) {
      const count = SENTENCES.filter((s) => s.category === cat.id).length;
      expect(count, `Category ${cat.id} should have 50 sentences`).toBe(50);
    }
  });

  it('splits PDF/text blocks into clean deduplicated sentences', () => {
    const sample = [
      'Page 1',
      'Hello friend!\nHow are you today?',
      '• Please help me.\n• Thank you very much!',
      '1. Please help me.',
      '2. Good morning!',
    ].join('\n\n');
    const out = splitIntoSentences(sample);
    expect(out).toEqual([
      'Hello friend!',
      'How are you today?',
      'Please help me.',
      'Thank you very much!',
      'Good morning!',
    ]);
  });
});
