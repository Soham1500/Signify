export type ModuleId =
  | 'starter-alpha'
  | 'numbers'
  | 'full-alpha'
  | 'phrases'
  | 'questions'
  | 'feelings';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';
export type SignType = 'static' | 'dynamic';
export type FingerName = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';
export type FingerState = 'extended' | 'half' | 'curved' | 'curled' | 'hooked';
export type FingerFeedbackStatus = 'ok' | 'warn' | 'fix';

export type HandOrientation =
  | 'up'
  | 'down'
  | 'side'
  | 'any';

export type ThumbSlot =
  | 'side-index'       // A: thumb resting vertically along radial side of index finger
  | 'across-front'     // B, S, I, E, 4: thumb folded across front of palm/curled fingers
  | 'under-index'      // T: thumb peeking between index & middle
  | 'under-middle'     // N: thumb peeking between middle & ring
  | 'under-ring'       // M: thumb peeking between ring & pinky
  | 'between-im'       // K, P: thumb tucked up between extended index & middle
  | 'out-open'         // L, Y, 3, 5, ILY, G, Q: thumb extended outward
  | 'touch-index'      // F, 9, D, O, 0: thumb tip near index tip
  | 'touch-middle'     // 8
  | 'touch-ring'       // 7
  | 'touch-pinky'      // 6
  | 'curved-oppose'    // C: thumb curved opposing fingers with gap
  | 'any';

export type DynamicMotionKind =
  | 'trace-j'
  | 'trace-z'
  | 'wave-hello'
  | 'nod-yes'
  | 'pinch-no'
  | 'circle-chest'
  | 'move-out'
  | 'move-up'
  | 'move-down'
  | 'shake-side'
  | 'tap-twice'
  | 'wave-fingers';

export type BodyLocation = 'neutral' | 'chest' | 'chin' | 'forehead' | 'mouth';

export interface Landmark3D {
  x: number;
  y: number;
  z: number;
}

export interface FingerRule {
  /** Accepted states; first is ideal. */
  states: FingerState[];
  /** Custom hint shown when this finger misses its rule. */
  fixHint: string;
  /** Weight of this finger in the total score (default 1). */
  weight?: number;
}

export interface SpreadRule {
  fingers: [FingerName, FingerName];
  /** 'apart' = spread gap, 'together' = pressed side-by-side, 'crossed' = index/middle crossed */
  mode: 'apart' | 'together' | 'crossed';
  fixHint: string;
  weight?: number;
}

export interface TouchRule {
  a: FingerName;
  b: FingerName;
  /** Normalized by palm size (wrist -> middle MCP) */
  maxDist: number;
  /** If true, require them to be separated instead of touching (e.g., C gap vs O closed) */
  invert?: boolean;
  minDist?: number;
  fixHint: string;
  weight?: number;
}

export interface SignRules {
  fingers: Record<FingerName, FingerRule>;
  orientation: HandOrientation;
  orientationHint?: string;
  thumbSlot?: ThumbSlot;
  thumbSlotHint?: string;
  spreads?: SpreadRule[];
  touches?: TouchRule[];
  /** Require palm roughly facing camera ('front'), sideways ('side'), or 'any' */
  palmFacing?: 'front' | 'back' | 'side' | 'any';
  /** Dynamic gesture trajectory check */
  motion?: DynamicMotionKind;
  motionHint?: string;
}

export interface SignDefinition {
  id: string;
  label: string;
  displayGlyph: string;
  moduleId: ModuleId;
  difficulty: Difficulty;
  type: SignType;
  xpReward: number;
  summary: string;
  steps: [string, string, string];
  commonMistake: string;
  tip?: string;
  sharedWith?: string;
  /** Plain-language meaning & usage note for lessons and Text-to-Sign tutor. */
  meaning?: string;
  /** Short example sentence showing natural use. */
  example?: string;
  /** Crucial ASL facial expression / eyebrow cue (non-manual marker). */
  facialCue?: string;
  /** Where near the body the sign is typically formed. */
  bodyLocation?: BodyLocation;
  /** Whether full canonical ASL uses 1 or 2 hands. */
  handsRequired?: 1 | 2;
  rules: SignRules;
}

export interface ModuleDefinition {
  id: ModuleId;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  accent: string;
  signIds: string[];
  description: string;
}

export interface FingerEvaluation {
  finger: FingerName;
  status: FingerFeedbackStatus;
  detectedState: FingerState;
  expectedStates: FingerState[];
  message: string;
}

export interface EvaluationResult {
  signId: string;
  score: number; // 0..100
  isMatch: boolean;
  fingerFeedback: FingerEvaluation[];
  globalTips: string[];
  motionProgress?: number; // 0..1 for dynamic signs
  motionHint?: string;
}

export interface ClassificationCandidate {
  signId: string;
  label: string;
  score: number;
}

export interface HandFeatures {
  handedness: 'Left' | 'Right';
  palmSize: number;
  fingerStates: Record<FingerName, FingerState>;
  /** Continuous straightness 0 (tightly curled) .. 1 (fully straight) */
  straightness: Record<FingerName, number>;
  /** Normalized tip-to-wrist distance / palmSize */
  tipToWrist: Record<FingerName, number>;
  /** Curl angle in degrees at PIP (or IP for thumb): ~180 straight, ~50 curled */
  curlAngles: Record<FingerName, number>;
  /** Normalized distance between thumb tip and each fingertip */
  thumbTipTo: Record<Exclude<FingerName, 'thumb'>, number>;
  /** Normalized distance between adjacent fingertips */
  pairDist: Record<string, number>;
  /** Unit direction vector of palm centerline (wrist -> middle MCP) in image coords */
  handDir: { x: number; y: number };
  /** Detected dominant hand orientation */
  orientation: 'up' | 'down' | 'side';
  /** Whether fingers are pointing up/down/side based on extended fingers or wrist->middleMCP */
  pointingDir: 'up' | 'down' | 'side';
  /** Best matching thumb slot classification */
  thumbPos: {
    sideOfIndex: boolean;
    acrossFront: boolean;
    betweenIM: boolean;
    tuckIndexRatio: number; // position along MCP 5->9->13->17 axis (0 = index, 1 = middle, 2 = ring, 3 = pinky)
    thumbTipAboveMcp: boolean;
  };
  /** Whether index and middle fingertips appear crossed in 2D */
  indexMiddleCrossed: boolean;
  /** Sign of palm normal z (approximate facing) */
  palmNormalZ: number;
  /** Raw normalized landmarks relative to wrist */
  norm: Landmark3D[];
}

export interface SignProgress {
  attempts: number;
  successes: number;
  bestScore: number;
  totalScore: number;
  mastered: boolean;
  lastPracticedAt: string;
}

export interface DailyLogEntry {
  date: string; // YYYY-MM-DD
  xp: number;
  practices: number;
  mastered: number;
}

export interface UserSettings {
  mirrorCamera: boolean;
  showGhost: boolean;
  showSkeleton: boolean;
  soundEnabled: boolean;
  dailyGoalXp: number;
}

export interface UserProgressState {
  xp: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  signs: Record<string, SignProgress>;
  dailyLog: Record<string, DailyLogEntry>;
  quizHighScore: number;
  quizzesCompleted: number;
  /** Optional list of studied sentence IDs (from the 500-sentence library or uploaded study packs). */
  studiedSentences?: string[];
  /** True once the user finishes or skips the first-time onboarding guide. */
  onboardingCompleted?: boolean;
  settings: UserSettings;
}
