import { useId } from 'react';
import { SIGN_POSES, type Point2D } from '../data/signPoses';
import type { FingerName } from '../types/sign';

interface SignIllustrationProps {
  signId: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
  variant?: 'card' | 'ghost';
  /** Horizontally mirror the pose so it matches a mirrored right hand in webcam Ghost mode. */
  mirror?: boolean;
  /** Play the live hand-action animation for dynamic signs (defaults to true in ghost mode). */
  animateMotion?: boolean;
  /** Optional custom status tint per finger when illustrating live delta. */
  highlightFingers?: Partial<Record<FingerName, 'ok' | 'warn' | 'fix'>>;
  className?: string;
}

const FINGER_CHAINS: { name: FingerName; indices: number[]; width: [number, number, number] }[] = [
  { name: 'pinky', indices: [17, 18, 19, 20], width: [15.5, 13.5, 12] },
  { name: 'ring', indices: [13, 14, 15, 16], width: [17.5, 15.5, 13.5] },
  { name: 'middle', indices: [9, 10, 11, 12], width: [18.5, 16.5, 14.5] },
  { name: 'index', indices: [5, 6, 7, 8], width: [18, 16, 14] },
];

const THUMB_INDICES = [1, 2, 3, 4];

const HIGHLIGHT_FILL: Record<'ok' | 'warn' | 'fix', string> = {
  ok: '#10B981',
  warn: '#F59E0B',
  fix: '#F43F5E',
};

function renderCapsule(
  a: Point2D,
  b: Point2D,
  width: number,
  color: string,
  outlineColor: string,
  key: string,
  isGhost: boolean,
) {
  return (
    <g key={key}>
      {!isGhost && (
        <line
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke={outlineColor}
          strokeWidth={width + 3.2}
          strokeLinecap="round"
        />
      )}
      <line
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    </g>
  );
}

export function SignIllustration({
  signId,
  size = 'md',
  variant = 'card',
  mirror = false,
  animateMotion,
  highlightFingers,
  className = '',
}: SignIllustrationProps) {
  const uid = useId();
  const pose = SIGN_POSES[signId] ?? SIGN_POSES.A;
  const lm = pose.landmarks;
  const isGhost = variant === 'ghost';
  const shouldAnimate = Boolean((animateMotion ?? isGhost) && pose.motionPath);
  const actionClass =
    shouldAnimate && pose.motionPath
      ? `action-anim-root animate-action-${pose.motionPath.kind}`
      : '';

  const baseFill = isGhost ? 'rgba(20, 184, 166, 0.22)' : `url(#skinGrad-${uid})`;
  const palmFill = isGhost ? 'rgba(20, 184, 166, 0.16)' : `url(#palmGrad-${uid})`;
  const outline = isGhost ? 'rgba(94, 234, 212, 0.85)' : '#134E4A';
  const strokeWidthPalm = isGhost ? 2.2 : 2.1;

  const sizeClasses: Record<NonNullable<SignIllustrationProps['size']>, string> = {
    sm: 'w-20 h-24',
    md: 'w-36 h-40',
    lg: 'w-56 h-64',
    full: 'w-full h-full max-w-[300px] max-h-[330px]',
  };

  // Build rounded palm polygon using wrist + base knuckles
  const wrist = lm[0];
  const tCmc = lm[1];
  const iMcp = lm[5];
  const mMcp = lm[9];
  const rMcp = lm[13];
  const pMcp = lm[17];

  const palmPath =
    pose.view === 'side'
      ? `M ${wrist[0]} ${wrist[1] - 24}
        Q ${iMcp[0] - 8} ${iMcp[1] - 4} ${iMcp[0]} ${iMcp[1]}
        Q ${iMcp[0] + 10} ${mMcp[1] + 6} ${pMcp[0]} ${pMcp[1] + 2}
        Q ${wrist[0] + 16} ${wrist[1] + 30} ${wrist[0]} ${wrist[1] + 24} Z`
      : pose.view === 'down'
        ? `M ${pMcp[0] - 6} ${pMcp[1]}
          Q ${rMcp[0]} ${rMcp[1] + 8} ${mMcp[0]} ${mMcp[1] + 8}
          Q ${iMcp[0]} ${iMcp[1] + 6} ${iMcp[0] + 8} ${iMcp[1] - 4}
          Q ${tCmc[0] + 10} ${tCmc[1] + 4} ${wrist[0] + 22} ${wrist[1]}
          Q ${wrist[0]} ${wrist[1] - 10} ${wrist[0] - 22} ${wrist[1]}
          Q ${pMcp[0] - 10} ${wrist[1] + 26} ${pMcp[0] - 6} ${pMcp[1]} Z`
        : `M ${pMcp[0] - 6} ${pMcp[1]}
          Q ${rMcp[0]} ${rMcp[1] - 6} ${mMcp[0]} ${mMcp[1] - 6}
          Q ${iMcp[0]} ${iMcp[1] - 4} ${iMcp[0] + 8} ${iMcp[1] + 6}
          Q ${tCmc[0] + 10} ${tCmc[1] - 2} ${wrist[0] + 22} ${wrist[1]}
          Q ${wrist[0]} ${wrist[1] + 12} ${wrist[0] - 22} ${wrist[1]}
          Q ${pMcp[0] - 10} ${wrist[1] - 24} ${pMcp[0] - 6} ${pMcp[1]} Z`;

  const drawFinger = (chain: (typeof FINGER_CHAINS)[number]) => {
    const isCurled = pose.curledFingers?.includes(chain.name) ?? false;
    const tint = highlightFingers?.[chain.name];
    const fill = tint
      ? HIGHLIGHT_FILL[tint]
      : isGhost
        ? 'rgba(20, 184, 166, 0.30)'
        : isCurled
          ? '#0D9488'
          : baseFill;
    const borderColor = isGhost ? 'rgba(94, 234, 212, 0.85)' : outline;

    const segments = [0, 1, 2].map((segIdx) => {
      const a = lm[chain.indices[segIdx]];
      const b = lm[chain.indices[segIdx + 1]];
      return renderCapsule(a, b, chain.width[segIdx], fill, borderColor, `${chain.name}-${segIdx}`, isGhost);
    });

    const tip = lm[chain.indices[3]];
    const pip = lm[chain.indices[1]];
    return (
      <g key={chain.name}>
        {segments}
        {!isGhost && !isCurled && (
          <circle
            cx={tip[0]}
            cy={tip[1]}
            r={chain.width[2] * 0.24}
            fill="rgba(255,255,255,0.45)"
          />
        )}
        {!isGhost && (
          <circle
            cx={pip[0]}
            cy={pip[1]}
            r={2}
            fill="rgba(255,255,255,0.32)"
          />
        )}
        {isGhost && (
          <circle
            cx={tip[0]}
            cy={tip[1]}
            r={5}
            fill="none"
            stroke="rgba(153, 246, 228, 0.9)"
            strokeWidth={2}
          />
        )}
      </g>
    );
  };

  const drawThumb = () => {
    const tint = highlightFingers?.thumb;
    const fill = tint
      ? HIGHLIGHT_FILL[tint]
      : isGhost
        ? 'rgba(20, 184, 166, 0.35)'
        : pose.thumbInFront
          ? '#14B8A6'
          : '#0F766E';

    const widths = [21, 18, 15.5];
    const tip = lm[4];
    return (
      <g key="thumb">
        {[0, 1, 2].map((segIdx) =>
          renderCapsule(
            lm[THUMB_INDICES[segIdx]],
            lm[THUMB_INDICES[segIdx + 1]],
            widths[segIdx],
            fill,
            outline,
            `thumb-${segIdx}`,
            isGhost,
          ),
        )}
        {!isGhost && (
          <circle cx={tip[0]} cy={tip[1]} r={3.6} fill="rgba(255,255,255,0.48)" />
        )}
        {isGhost && (
          <circle
            cx={tip[0]}
            cy={tip[1]}
            r={5.5}
            fill="none"
            stroke="rgba(153, 246, 228, 0.95)"
            strokeWidth={2}
          />
        )}
      </g>
    );
  };

  const wristRectY = pose.view === 'down' ? 6 : 186;
  const wristRectH = pose.view === 'down' ? 36 : 32;

  return (
    <svg
      viewBox="0 0 200 220"
      className={`${sizeClasses[size]} select-none ${className}`}
      role="img"
      aria-label={`ASL hand illustration for ${signId}`}
    >
      <defs>
        <linearGradient
          id={`skinGrad-${uid}`}
          gradientUnits="userSpaceOnUse"
          x1="28"
          y1="26"
          x2="176"
          y2="196"
        >
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <linearGradient
          id={`palmGrad-${uid}`}
          gradientUnits="userSpaceOnUse"
          x1="100"
          y1="80"
          x2="100"
          y2="196"
        >
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="50%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <marker
          id={`arrow-${uid}`}
          markerUnits="userSpaceOnUse"
          markerWidth="12"
          markerHeight="12"
          refX="9"
          refY="6"
          orient="auto"
        >
          <path d="M1.5,1.5 L10,6 L1.5,10.5 L3.8,6 Z" fill={isGhost ? '#FDE68A' : '#EA580C'} />
        </marker>
      </defs>

      <g transform={mirror ? 'translate(200 0) scale(-1 1)' : undefined}>
        {/* Soft floor/back halo */}
        {!isGhost && (
          <ellipse
            cx={100}
            cy={pose.view === 'down' ? 112 : 122}
            rx={68}
            ry={76}
            fill="#F0FDFA"
          />
        )}

        {/* Forearm wrist cuff + palm + fingers (animated as a single hand unit when performing an action) */}
        <g className={actionClass}>
        {pose.view === 'side' ? (
          <rect
            x={wrist[0] - 28}
            y={wrist[1] - 22}
            width={32}
            height={44}
            rx={12}
            fill={isGhost ? 'rgba(20, 184, 166, 0.14)' : '#CCFBF1'}
            stroke={outline}
            strokeWidth={isGhost ? 1.5 : 2}
          />
        ) : (
          <rect
            x={wrist[0] - 24}
            y={wristRectY}
            width={48}
            height={wristRectH}
            rx={14}
            fill={isGhost ? 'rgba(20, 184, 166, 0.14)' : '#CCFBF1'}
            stroke={outline}
            strokeWidth={isGhost ? 1.5 : 2}
          />
        )}

        {/* Palm base */}
        <path
          d={palmPath}
          fill={palmFill}
          stroke={outline}
          strokeWidth={strokeWidthPalm}
          strokeLinejoin="round"
        />

        {/* Subtle palm crease line for anatomy */}
        {!isGhost && pose.view === 'front' && (
          <path
            d={`M ${pMcp[0] + 4} ${pMcp[1] + 24} Q ${mMcp[0]} ${mMcp[1] + 34} ${iMcp[0] + 2} ${iMcp[1] + 32}`}
            fill="none"
            stroke="rgba(19, 78, 74, 0.25)"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )}

        {/* Thumb behind curled fingers for M, N, T */}
        {!pose.thumbInFront && drawThumb()}

        {/* Four fingers */}
        {FINGER_CHAINS.map(drawFinger)}

        {/* Thumb in front for A, S, I, B, E, 4, D, F, O, K, etc. */}
        {pose.thumbInFront && drawThumb()}

        {/* Peeking thumb tip between fingers for T, N, M */}
        {pose.thumbPeek && !isGhost && (
          <g>
            <ellipse
              cx={pose.thumbPeek[0]}
              cy={pose.thumbPeek[1]}
              rx={7.2}
              ry={9}
              fill="#FDBA74"
              stroke="#9A3412"
              strokeWidth={2}
            />
            <circle
              cx={pose.thumbPeek[0]}
              cy={pose.thumbPeek[1] - 2}
              r={2.4}
              fill="rgba(255,255,255,0.6)"
            />
          </g>
        )}

        {/* Pinch contact highlight ring */}
        {pose.pinchPair && (
          <circle
            cx={(lm[pose.pinchPair[0]][0] + lm[pose.pinchPair[1]][0]) * 0.5}
            cy={(lm[pose.pinchPair[0]][1] + lm[pose.pinchPair[1]][1]) * 0.5}
            r={10.5}
            fill="none"
            stroke={isGhost ? '#FDE68A' : '#F97316'}
            strokeWidth={2.4}
            strokeDasharray="4 3"
            className="animate-pulse-ring"
          />
        )}
        </g>

        {/* Motion trajectory arrow + traveling dot for dynamic signs */}
        {pose.motionPath && (
          <g>
            <path
              d={pose.motionPath.d}
              fill="none"
              stroke={isGhost ? 'rgba(253, 230, 138, 0.92)' : '#EA580C'}
              strokeWidth={isGhost ? 3.2 : 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-motion-dash"
              markerEnd={`url(#arrow-${uid})`}
            />
            {shouldAnimate && (
              <circle
                r={isGhost ? 5.2 : 4.2}
                fill={isGhost ? '#FEF08A' : '#F97316'}
                stroke={isGhost ? '#0F172A' : '#FFFFFF'}
                strokeWidth={1.6}
              >
                <animateMotion
                  dur="1.6s"
                  repeatCount="indefinite"
                  path={pose.motionPath.d}
                />
              </circle>
            )}
          </g>
        )}
      </g>
    </svg>
  );
}
