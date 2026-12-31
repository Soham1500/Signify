import { EXTRA_SIGN_POSES } from './extraSignPoses';
import type { DynamicMotionKind, FingerName } from '../types/sign';

export type Point2D = [number, number];

export interface SignPose {
  /** 21 landmarks in [0..200] x [0..220] viewer-facing ASL right hand space (thumb on right, pinky on left). */
  landmarks: Point2D[];
  /** Whether to draw the thumb in front of the curled fingers (true for S, I, B, E, 4, A) or tucked behind/between. */
  thumbInFront?: boolean;
  /** Which fingers are strongly curled so renderer draws overlapping folded capsules cleanly. */
  curledFingers?: FingerName[];
  /** Draw palm facing forward (default) vs side profile (C, G, H, Q, P). */
  view?: 'front' | 'side' | 'down';
  /** Optional subtle highlight ring between two fingertips (e.g., pinch for F, 6, 7, 8, 9, O, D). */
  pinchPair?: [number, number];
  /** Optional motion arrow overlay for dynamic signs. */
  motionPath?: {
    kind: DynamicMotionKind;
    d: string;
    label: string;
  };
  /** Optional badge note for shared/paired orientation. */
  palmNote?: string;
  /** Peeking thumb tip rendered in front of curled fingers for T, N, M clarity. */
  thumbPeek?: Point2D;
}

// Anatomical base joints for right hand facing viewer:
// Wrist: 0 = [100, 188]
// Thumb CMC=1, MCP=2, IP=3, TIP=4 (viewer's RIGHT side)
// Index MCP=5, PIP=6, DIP=7, TIP=8
// Middle MCP=9, PIP=10, DIP=11, TIP=12
// Ring MCP=13, PIP=14, DIP=15, TIP=16
// Pinky MCP=17, PIP=18, DIP=19, TIP=20 (viewer's LEFT side)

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
const T_FLAT_OUT: [Point2D, Point2D] = [[162, 142], [182, 136]];
const T_SIDE_UP: [Point2D, Point2D] = [[144, 128], [142, 102]];
const T_ACROSS: [Point2D, Point2D] = [[120, 146], [96, 144]];
const T_PALM_LOW: [Point2D, Point2D] = [[122, 150], [92, 154]];

function buildPose(
  thumb: [Point2D, Point2D],
  index: FingerPts,
  middle: FingerPts,
  ring: FingerPts,
  pinky: FingerPts,
  opts?: {
    tCmc?: Point2D;
    tMcp?: Point2D;
    iMcp?: Point2D;
    mMcp?: Point2D;
    rMcp?: Point2D;
    pMcp?: Point2D;
    w?: Point2D;
    thumbInFront?: boolean;
    curledFingers?: FingerName[];
    view?: 'front' | 'side' | 'down';
    pinchPair?: [number, number];
    motionPath?: SignPose['motionPath'];
    palmNote?: string;
    thumbPeek?: Point2D;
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
    thumbPeek: opts?.thumbPeek,
  };
}

export const SIGN_POSES: Record<string, SignPose> = {
  ...EXTRA_SIGN_POSES,
  // ===== STARTER ALPHABET =====
  A: buildPose(T_SIDE_UP, CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [142, 150],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    palmNote: 'Thumb upright on side',
  }),
  B: buildPose(T_PALM_LOW, EXT_TIGHT.index, EXT_TIGHT.middle, EXT_TIGHT.ring, EXT_TIGHT.pinky, {
    tMcp: [130, 152],
    thumbInFront: true,
    palmNote: '4 fingers pressed together',
  }),
  C: buildPose(
    [[138, 134], [148, 114]],
    [[118, 86], [134, 70], [150, 78]],
    [[100, 82], [118, 66], [136, 74]],
    [[86, 86], [104, 72], [122, 80]],
    [[74, 96], [92, 84], [110, 92]],
    {
      tMcp: [122, 154],
      view: 'front',
      palmNote: 'Keep gap open like a C',
    },
  ),
  D: buildPose(
    [[122, 134], [108, 118]],
    EXT.index,
    [[106, 98], [108, 108], [106, 116]],
    [[88, 104], [96, 116], [102, 120]],
    [[72, 114], [84, 126], [96, 126]],
    {
      tMcp: [132, 150],
      thumbInFront: true,
      pinchPair: [4, 12],
      palmNote: 'Thumb + middle form circle',
    },
  ),
  F: buildPose(
    [[138, 124], [132, 104]],
    [[130, 94], [134, 96], [130, 104]],
    [[104, 82], [104, 52], [103, 28]],
    [[80, 88], [76, 60], [74, 38]],
    [[58, 100], [52, 76], [47, 56]],
    {
      tMcp: [138, 146],
      thumbInFront: true,
      pinchPair: [4, 8],
      palmNote: 'Same handshape as #9',
    },
  ),
  I: buildPose(T_ACROSS, CURL.index, CURL.middle, CURL.ring, EXT.pinky, {
    tMcp: [134, 150],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring'],
  }),
  L: buildPose(
    T_FLAT_OUT,
    [[124, 88], [124, 60], [124, 36]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [144, 150],
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: '90° crisp L corner',
    },
  ),
  O: buildPose(
    [[134, 134], [122, 112]],
    [[122, 92], [124, 98], [122, 109]],
    [[104, 88], [112, 96], [116, 109]],
    [[88, 94], [100, 104], [110, 112]],
    [[74, 106], [88, 116], [104, 118]],
    {
      tMcp: [134, 152],
      thumbInFront: true,
      pinchPair: [4, 8],
      palmNote: 'Closed oval — same as #0',
    },
  ),
  V: buildPose(
    T_ACROSS,
    [[128, 90], [136, 62], [144, 38]],
    [[100, 84], [94, 54], [88, 30]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Spread V — same as #2',
    },
  ),
  Y: buildPose(T_OUT, CURL.index, CURL.middle, CURL.ring, EXT.pinky, {
    tMcp: [144, 148],
    curledFingers: ['index', 'middle', 'ring'],
  }),

  // ===== NUMBERS 0–9 =====
  '0': buildPose(
    [[134, 134], [122, 112]],
    [[122, 92], [124, 98], [122, 109]],
    [[104, 88], [112, 96], [116, 109]],
    [[88, 94], [100, 104], [110, 112]],
    [[74, 106], [88, 116], [104, 118]],
    {
      tMcp: [134, 152],
      thumbInFront: true,
      pinchPair: [4, 8],
      palmNote: 'Same handshape as O',
    },
  ),
  '1': buildPose(
    T_ACROSS,
    [[120, 88], [118, 60], [116, 36]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
    },
  ),
  '2': buildPose(
    T_ACROSS,
    [[128, 90], [136, 62], [144, 38]],
    [[100, 84], [94, 54], [88, 30]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Same handshape as V',
    },
  ),
  '3': buildPose(
    T_OUT,
    [[127, 88], [132, 60], [136, 36]],
    [[102, 84], [98, 54], [95, 30]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [144, 148],
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Uses THUMB + index + middle!',
    },
  ),
  '4': buildPose(T_PALM_LOW, EXT.index, EXT.middle, EXT.ring, EXT.pinky, {
    tMcp: [130, 152],
    thumbInFront: true,
    palmNote: '4 spread, thumb tucked',
  }),
  '5': buildPose(T_OUT, EXT.index, EXT.middle, EXT.ring, EXT.pinky, {
    tMcp: [144, 148],
    palmNote: 'All 5 digits open wide',
  }),
  '6': buildPose(
    [[116, 146], [84, 142]],
    EXT.index,
    EXT.middle,
    EXT.ring,
    [[64, 120], [72, 134], [81, 140]],
    {
      tMcp: [132, 152],
      thumbInFront: true,
      pinchPair: [4, 20],
      palmNote: 'Thumb touches pinky',
    },
  ),
  '7': buildPose(
    [[120, 142], [92, 132]],
    EXT.index,
    EXT.middle,
    [[82, 108], [86, 120], [90, 130]],
    EXT.pinky,
    {
      tMcp: [132, 152],
      thumbInFront: true,
      pinchPair: [4, 16],
      palmNote: 'Thumb touches ring',
    },
  ),
  '8': buildPose(
    [[124, 138], [104, 124]],
    EXT.index,
    [[104, 100], [106, 112], [105, 122]],
    EXT.ring,
    EXT.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      pinchPair: [4, 12],
      palmNote: 'Thumb touches middle',
    },
  ),
  '9': buildPose(
    [[138, 124], [132, 104]],
    [[130, 94], [134, 96], [130, 104]],
    [[104, 82], [104, 52], [103, 28]],
    [[80, 88], [76, 60], [74, 38]],
    [[58, 100], [52, 76], [47, 56]],
    {
      tMcp: [138, 146],
      thumbInFront: true,
      pinchPair: [4, 8],
      palmNote: 'Thumb touches index (= F)',
    },
  ),

  // ===== COMPLETE ALPHABET =====
  E: buildPose(
    [[118, 148], [88, 146]],
    [[124, 106], [122, 122], [120, 134]],
    [[103, 102], [103, 120], [102, 133]],
    [[83, 106], [83, 123], [84, 135]],
    [[66, 116], [68, 130], [70, 140]],
    {
      tMcp: [132, 152],
      thumbInFront: true,
      palmNote: 'Tips rest just above thumb',
    },
  ),
  G: buildPose(
    [[118, 108], [150, 106]],
    [[128, 82], [154, 82], [178, 82]],
    [[96, 118], [88, 126], [96, 130]],
    [[90, 132], [82, 140], [90, 144]],
    [[84, 144], [78, 152], [86, 156]],
    {
      w: [54, 116],
      tCmc: [72, 108],
      tMcp: [94, 108],
      iMcp: [102, 82],
      mMcp: [98, 102],
      rMcp: [94, 120],
      pMcp: [88, 136],
      view: 'side',
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: 'Sideways parallel index + thumb',
    },
  ),
  H: buildPose(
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
      palmNote: 'Sideways index + middle together',
    },
  ),
  J: buildPose(T_ACROSS, CURL.index, CURL.middle, CURL.ring, EXT.pinky, {
    tMcp: [134, 150],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring'],
    motionPath: {
      kind: 'trace-j',
      d: 'M 36 58 C 30 98 34 134 62 138 C 78 140 84 126 84 114',
      label: 'Trace J down & scoop up',
    },
  }),
  K: buildPose(
    [[126, 126], [114, 96]],
    [[128, 88], [134, 62], [138, 38]],
    [[102, 82], [100, 56], [98, 34]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 146],
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Thumb tucked up between I & M',
    },
  ),
  M: buildPose(
    [[108, 146], [73, 144]],
    [[124, 132], [122, 150], [120, 148]],
    [[103, 130], [103, 150], [103, 148]],
    [[83, 132], [83, 150], [83, 148]],
    CURL.pinky,
    {
      tMcp: [132, 150],
      thumbInFront: false,
      thumbPeek: [73, 149],
      curledFingers: ['index', 'middle', 'ring', 'pinky'],
      palmNote: 'Thumb under 3 fingers (I, M, R)',
    },
  ),
  N: buildPose(
    [[114, 144], [93, 144]],
    [[124, 132], [122, 150], [120, 148]],
    [[103, 130], [103, 150], [103, 148]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [132, 150],
      thumbInFront: false,
      thumbPeek: [93, 149],
      curledFingers: ['index', 'middle', 'ring', 'pinky'],
      palmNote: 'Thumb under 2 fingers (I, M)',
    },
  ),
  P: buildPose(
    [[124, 118], [116, 142]],
    [[128, 134], [136, 160], [142, 184]],
    [[104, 138], [100, 164], [96, 188]],
    [[84, 92], [84, 80], [86, 86]],
    [[66, 88], [68, 76], [70, 84]],
    {
      w: [100, 38],
      tCmc: [122, 54],
      tMcp: [134, 78],
      iMcp: [124, 102],
      mMcp: [104, 108],
      rMcp: [84, 104],
      pMcp: [66, 98],
      view: 'down',
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Like K, pointed downward',
    },
  ),
  Q: buildPose(
    [[132, 116], [134, 150]],
    [[114, 136], [114, 162], [114, 188]],
    [[96, 94], [96, 82], [96, 90]],
    [[80, 94], [80, 82], [82, 90]],
    [[64, 98], [66, 86], [68, 92]],
    {
      w: [100, 40],
      tCmc: [122, 56],
      tMcp: [130, 86],
      iMcp: [116, 108],
      mMcp: [98, 108],
      rMcp: [82, 104],
      pMcp: [66, 100],
      view: 'down',
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: 'Like G, pointed downward',
    },
  ),
  R: buildPose(
    T_ACROSS,
    [[120, 90], [108, 60], [100, 34]],
    [[102, 86], [112, 58], [118, 36]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Cross middle behind index',
    },
  ),
  S: buildPose([[124, 138], [94, 138]], CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [138, 148],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    palmNote: 'Thumb wrapped across front',
  }),
  T: buildPose(
    [[124, 142], [113, 132]],
    [[124, 132], [122, 150], [120, 148]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: false,
      thumbPeek: [113, 149],
      curledFingers: ['index', 'middle', 'ring', 'pinky'],
      palmNote: 'Thumb under index finger only',
    },
  ),
  U: buildPose(
    T_ACROSS,
    [[118, 88], [116, 58], [114, 34]],
    [[102, 84], [102, 54], [102, 30]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['ring', 'pinky'],
      palmNote: 'Index & middle pressed together',
    },
  ),
  W: buildPose(
    [[116, 146], [82, 144]],
    [[128, 90], [134, 62], [138, 38]],
    [[104, 84], [104, 54], [104, 30]],
    [[80, 88], [74, 60], [68, 38]],
    CURL.pinky,
    {
      tMcp: [132, 152],
      thumbInFront: true,
      curledFingers: ['pinky'],
      palmNote: 'Index, middle & ring spread up',
    },
  ),
  X: buildPose(
    T_ACROSS,
    [[126, 94], [136, 98], [130, 114]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      palmNote: 'Bend index into a crisp hook',
    },
  ),
  Z: buildPose(
    T_ACROSS,
    [[110, 88], [106, 60], [102, 38]],
    CURL.middle,
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [134, 150],
      thumbInFront: true,
      curledFingers: ['middle', 'ring', 'pinky'],
      motionPath: {
        kind: 'trace-z',
        d: 'M 122 26 L 166 26 L 126 70 L 170 70',
        label: 'Trace Z in the air',
      },
    },
  ),

  // ===== EVERYDAY WORDS =====
  ILY: buildPose(
    T_OUT,
    [[126, 88], [130, 60], [134, 36]],
    CURL.middle,
    CURL.ring,
    EXT.pinky,
    {
      tMcp: [144, 148],
      curledFingers: ['middle', 'ring'],
      palmNote: 'I + L + Y combined',
    },
  ),
  HELLO: buildPose(
    [[146, 128], [148, 102]],
    EXT_TIGHT.index,
    EXT_TIGHT.middle,
    EXT_TIGHT.ring,
    EXT_TIGHT.pinky,
    {
      tMcp: [142, 150],
      motionPath: {
        kind: 'wave-hello',
        d: 'M 136 52 Q 160 32 184 54',
        label: 'Salute gently outward from forehead',
      },
      palmNote: 'Flat B-hand salute outward',
    },
  ),
  YES: buildPose([[124, 138], [94, 138]], CURL.index, CURL.middle, CURL.ring, CURL.pinky, {
    tMcp: [138, 148],
    thumbInFront: true,
    curledFingers: ['index', 'middle', 'ring', 'pinky'],
    motionPath: {
      kind: 'nod-yes',
      d: 'M 160 88 L 160 132',
      label: 'Nod S-fist up & down',
    },
    palmNote: 'Nodding S-fist (not thumbs-up)',
  }),
  NO: buildPose(
    [[138, 128], [128, 108]],
    [[124, 92], [130, 76], [132, 92]],
    [[106, 88], [116, 72], [120, 90]],
    CURL.ring,
    CURL.pinky,
    {
      tMcp: [136, 148],
      curledFingers: ['ring', 'pinky'],
      motionPath: {
        kind: 'pinch-no',
        d: 'M 134 62 Q 146 86 132 104',
        label: 'Snap index+middle onto thumb',
      },
      palmNote: 'Tap index & middle to thumb',
    },
  ),
};
