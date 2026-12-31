import type { FingerName } from '../types/sign';
import type { Point2D, SignPose } from './signPoses';

const W: Point2D = [100, 188];
const T_CMC: Point2D = [124, 174];
const T_MCP: Point2D = [140, 152];
const I_MCP: Point2D = [124, 122];
const M_MCP: Point2D = [103, 117];
const R_MCP: Point2D = [82, 121];
const P_MCP: Point2D = [63, 130];

type FingerPts = [Point2D, Point2D, Point2D];

const EXT: Record<Exclude<FingerName, 'thumb'>, FingerPts> = {
  index: [[127, 90], [129, 64], [130, 42]],
  middle: [[103, 84], [103, 55], [103, 30]],
  ring: [[79, 89], [77, 62], [75, 40]],
  pinky: [[58, 102], [54, 80], [50, 62]],
};

const EXT_TIGHT: Record<Exclude<FingerName, 'thumb'>, FingerPts> = {
  index: [[121, 90], [120, 64], [119, 42]],
  middle: [[103, 84], [103, 55], [103, 30]],
  ring: [[86, 89], [86, 62], [86, 40]],
  pinky: [[69, 100], [69, 78], [69, 58]],
};

const CURL: Record<Exclude<FingerName, 'thumb'>, FingerPts> = {
  index: [[124, 134], [121, 146], [119, 140]],
  middle: [[103, 131], [102, 145], [102, 139]],
  ring: [[83, 134], [83, 147], [84, 141]],
  pinky: [[65, 142], [67, 152], [69, 146]],
};

const T_OUT: [Point2D, Point2D] = [[156, 132], [171, 114]];
const T_ACROSS: [Point2D, Point2D] = [[120, 146], [96, 144]];
const T_SIDE_UP: [Point2D, Point2D] = [[144, 128], [142, 102]];
// Natural flat-hand thumb resting straight alongside index side (used by THANK_YOU, PLEASE, GOOD, BAD, HAPPY, MY, YOUR, STOP)
const T_FLAT_SIDE: [Point2D, Point2D] = [[146, 128], [148, 102]];

function pose(
  thumb: [Point2D, Point2D],
  index: FingerPts,
  middle: FingerPts,
  ring: FingerPts,
  pinky: FingerPts,
  opts?: {
    w?: Point2D;
    tCmc?: Point2D;
    tMcp?: Point2D;
    iMcp?: Point2D;
    mMcp?: Point2D;
    rMcp?: Point2D;
    pMcp?: Point2D;
    thumbInFront?: boolean;
    curledFingers?: FingerName[];
    view?: 'front' | 'side' | 'down';
    pinchPair?: [number, number];
    motionPath?: SignPose['motionPath'];
    palmNote?: string;
  },
): SignPose {
  return {
    landmarks: [
      opts?.w ?? W,
      opts?.tCmc ?? T_CMC,
      opts?.tMcp ?? T_MCP,
      thumb[0],
      thumb[1],
      opts?.iMcp ?? I_MCP,
      ...index,
      opts?.mMcp ?? M_MCP,
      ...middle,
      opts?.rMcp ?? R_MCP,
      ...ring,
      opts?.pMcp ?? P_MCP,
      ...pinky,
    ],
    thumbInFront: opts?.thumbInFront,
    curledFingers: opts?.curledFingers,
    view: opts?.view ?? 'front',
    pinchPair: opts?.pinchPair,
    motionPath: opts?.motionPath,
    palmNote: opts?.palmNote,
  };
}

export const EXTRA_SIGN_POSES: Record<string, SignPose> = {
  // ===== GREETINGS & POLITENESS =====
  GOODBYE: pose(T_OUT, EXT.index, EXT.middle, EXT.ring, EXT.pinky, {
    tMcp: [144, 148],
    motionPath: {
      kind: 'wave-fingers',
      d: 'M 46 42 Q 100 14 152 40',
      label: 'Fold fingers down & open',
    },
    palmNote: 'Open & fold fingers to wave',
  }),
  THANK_YOU: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'move-out',
      d: 'M 140 60 Q 166 78 178 112',
      label: 'Sweep forward & slightly down from chin',
    },
    palmNote: 'Flat hand (thumb alongside) from chin',
  }),
  PLEASE: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'circle-chest',
      d: 'M 146 108 A 20 20 0 1 1 144 92',
      label: 'Circle flat hand on chest',
    },
    palmNote: 'Flat hand circling on chest',
  }),
  SORRY: pose(T_SIDE_UP, CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [142, 150],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    motionPath: {
      kind: 'circle-chest',
      d: 'M 146 118 A 22 22 0 1 1 144 102',
      label: 'Circle A-fist on chest',
    },
    palmNote: 'A-fist (thumb on side) circling chest',
  }),
  WELCOME: pose(T_OUT, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [138, 150],
    motionPath: {
      kind: 'move-out',
      d: 'M 178 72 Q 154 96 132 104',
      label: 'Sweep inward toward torso',
    },
    palmNote: 'Open hand sweeping inward',
  }),
  NAME: pose(
    [[108, 126], [88, 126]],
    [[128, 88], [154, 88], [178, 88]],
    [[128, 106], [154, 106], [178, 106]],
    [[94, 122], [86, 132], [96, 136]],
    [[86, 138], [80, 148], [90, 150]],
    {
      w: [52, 118],
      tCmc: [70, 122],
      tMcp: [92, 126],
      iMcp: [102, 88],
      mMcp: [102, 106],
      rMcp: [96, 122],
      pMcp: [88, 138],
      view: 'side',
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      motionPath: {
        kind: 'tap-twice',
        d: 'M 156 54 L 156 80',
        label: 'Tap H-hand twice',
      },
      palmNote: 'Tap H-hand twice (2 hands)',
    },
  ),

  // ===== QUESTIONS & ESSENTIALS =====
  WHO: pose(
    T_ACROSS,
    [[126, 94], [136, 98], [130, 114]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      motionPath: {
        kind: 'tap-twice',
        d: 'M 144 76 Q 164 94 144 112',
        label: 'Flutter bent index near chin (furrow brows)',
      },
      palmNote: 'X-hook near chin • furrow brows',
    },
  ),
  WHAT: pose(T_OUT, EXT.index, EXT.middle, EXT.ring, EXT.pinky, {
    tMcp: [144, 148],
    motionPath: {
      kind: 'shake-side',
      d: 'M 144 46 L 182 46',
      label: 'Shake side-to-side (furrow brows)',
    },
    palmNote: 'Shake side-to-side • furrow brows',
  }),
  WHERE: pose(
    T_ACROSS,
    [[120, 88], [118, 60], [116, 36]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      motionPath: {
        kind: 'shake-side',
        d: 'M 74 36 L 156 36',
        label: 'Wag index left & right',
      },
      palmNote: 'Wag index • furrow brows',
    },
  ),
  HOW: pose(
    [[138, 134], [146, 114]],
    [[118, 88], [132, 72], [148, 80]],
    [[100, 84], [116, 68], [134, 76]],
    [[86, 88], [102, 74], [120, 82]],
    [[74, 98], [90, 86], [108, 94]],
    {
      tMcp: [122, 154],
      motionPath: {
        kind: 'move-out',
        d: 'M 146 66 Q 168 48 182 68',
        label: 'Roll curved hands outward',
      },
      palmNote: '2-hand roll • furrow brows',
    },
  ),
  HELP: pose(T_SIDE_UP, CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [142, 150],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    motionPath: {
      kind: 'move-up',
      d: 'M 168 128 L 168 72',
      label: 'Lift thumbs-up upward',
    },
    palmNote: 'Lift A-fist on palm (2 hands)',
  }),
  STOP: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'move-down',
      d: 'M 158 58 L 158 118',
      label: 'Bring flat blade firmly down',
    },
    palmNote: 'Chop gently onto palm (2 hands)',
  }),
  WATER: pose(
    [[116, 146], [82, 144]],
    [[128, 90], [134, 62], [138, 38]],
    [[104, 84], [104, 54], [104, 30]],
    [[80, 88], [74, 60], [68, 38]],
    CURL.pinky,
    {
      tMcp: [132, 152],
      thumbInFront: true,
      curledFingers: ['pinky'],
      motionPath: {
        kind: 'tap-twice',
        d: 'M 156 54 L 140 72',
        label: 'Tap W near chin twice',
      },
      palmNote: 'W-hand tapping chin twice',
    },
  ),
  FOOD: pose(
    [[134, 132], [120, 108]],
    [[122, 90], [124, 96], [120, 106]],
    [[104, 86], [112, 94], [116, 106]],
    [[88, 92], [100, 102], [110, 110]],
    [[74, 104], [88, 114], [104, 116]],
    {
      tMcp: [134, 152],
      thumbInFront: true,
      pinchPair: [4, 8],
      motionPath: {
        kind: 'tap-twice',
        d: 'M 158 92 L 132 104',
        label: 'Tap bunched tips to lips',
      },
      palmNote: 'Tap lips twice (eat = once)',
    },
  ),

  // ===== FEELINGS & ACTIONS =====
  HAPPY: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'move-up',
      d: 'M 154 128 L 154 68',
      label: 'Brush upward on chest twice',
    },
    palmNote: 'Brush up on chest • smile!',
  }),
  GOOD: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'move-down',
      d: 'M 148 56 Q 168 88 158 124',
      label: 'Move down & forward palm-up',
    },
    palmNote: 'Down from chin, palm UP (2 hands full form)',
  }),
  BAD: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    motionPath: {
      kind: 'move-down',
      d: 'M 156 56 L 166 124',
      label: 'Flip sharply palm-down',
    },
    palmNote: 'Flip from chin, palm DOWN',
  }),
  LOVE: pose([[124, 138], [94, 138]], CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [138, 148],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    motionPath: {
      kind: 'tap-twice',
      d: 'M 154 102 Q 140 120 126 128',
      label: 'Hold S-fists crossed over heart',
    },
    palmNote: 'Cross S-fists on chest (2 hands)',
  }),
  LEARN: pose(
    [[138, 134], [142, 112]],
    [[120, 92], [128, 76], [136, 94]],
    [[102, 88], [112, 70], [122, 90]],
    [[86, 92], [96, 76], [108, 96]],
    [[74, 102], [84, 88], [96, 104]],
    {
      tMcp: [130, 150],
      motionPath: {
        kind: 'move-up',
        d: 'M 158 134 L 158 68',
        label: 'Lift knowledge to forehead',
      },
      palmNote: 'Lift to forehead (2 hands)',
    },
  ),
  FRIEND: pose(
    T_ACROSS,
    [[126, 94], [136, 98], [130, 114]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      motionPath: {
        kind: 'tap-twice',
        d: 'M 148 76 Q 168 94 148 112',
        label: 'Hook & flip X-fingers twice',
      },
      palmNote: 'Link hooked X-fingers (2 hands)',
    },
  ),
  FAMILY: pose(
    [[138, 124], [132, 104]],
    [[130, 94], [134, 96], [130, 104]],
    [[104, 82], [104, 52], [103, 28]],
    [[80, 88], [76, 60], [74, 38]],
    [[58, 100], [52, 76], [47, 56]],
    {
      tMcp: [138, 146],
      thumbInFront: true,
      pinchPair: [4, 8],
      motionPath: {
        kind: 'circle-chest',
        d: 'M 152 104 A 24 14 0 1 1 148 86',
        label: 'Circle F-hands outward',
      },
      palmNote: 'F-hands circling (2 hands)',
    },
  ),
  WAIT: pose(T_OUT, EXT.index, EXT.middle, EXT.ring, EXT.pinky, {
    tMcp: [144, 148],
    motionPath: {
      kind: 'wave-fingers',
      d: 'M 46 54 L 154 54',
      label: 'Wiggle all fingers gently',
    },
    palmNote: '2 hands palms in/up • wiggle',
  }),

  // ===== PRONOUNS =====
  ME: pose(
    T_ACROSS,
    [[120, 92], [116, 70], [112, 48]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: 'Point index gently at chest',
    },
  ),
  YOU: pose(
    T_ACROSS,
    [[122, 90], [128, 66], [134, 42]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: 'Point index toward listener',
    },
  ),
  MY: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    palmNote: 'Flat hand resting on chest',
  }),
  YOUR: pose(T_FLAT_SIDE, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [142, 150],
    palmNote: 'Flat palm facing listener',
  }),
};
