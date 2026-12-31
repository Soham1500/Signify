import { AlertCircle, CheckCircle2, MinusCircle } from 'lucide-react';
import type { FingerEvaluation, FingerFeedbackStatus } from '../types/sign';

interface FingerCoachProps {
  feedback: FingerEvaluation[] | null;
  globalTips?: string[];
}

const STATUS_STYLES: Record<
  FingerFeedbackStatus,
  { badge: string; row: string; label: string; icon: typeof CheckCircle2 }
> = {
  ok: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    row: 'border-emerald-100 bg-emerald-50/40',
    label: 'Aligned',
    icon: CheckCircle2,
  },
  warn: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    row: 'border-amber-100 bg-amber-50/50',
    label: 'Adjust',
    icon: MinusCircle,
  },
  fix: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    row: 'border-rose-100 bg-rose-50/50',
    label: 'Fix',
    icon: AlertCircle,
  },
};

const FINGER_LABELS: Record<FingerEvaluation['finger'], string> = {
  thumb: 'Thumb',
  index: 'Index',
  middle: 'Middle',
  ring: 'Ring',
  pinky: 'Pinky',
};

export function FingerCoach({ feedback, globalTips = [] }: FingerCoachProps) {
  if (!feedback) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-center">
        <p className="text-sm font-medium text-slate-600">Show your hand to start live coaching</p>
        <p className="mt-1 text-xs text-slate-400">
          Each finger turns green, amber, or rose in real time based on your hand landmarks.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {globalTips.length > 0 && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs font-medium text-teal-900">
          <span className="font-semibold text-teal-700">Focus tip: </span>
          {globalTips[0]}
        </div>
      )}

      <div className="space-y-1.5">
        {feedback.map((item) => {
          const st = STATUS_STYLES[item.status];
          const Icon = st.icon;
          return (
            <div
              key={item.finger}
              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 transition-colors ${st.row}`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  item.status === 'ok'
                    ? 'text-emerald-600'
                    : item.status === 'warn'
                      ? 'text-amber-500'
                      : 'text-rose-500'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {FINGER_LABELS[item.finger]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500 ring-1 ring-slate-200/70">
                      {item.detectedState}
                    </span>
                    <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${st.badge}`}>
                      {st.label}
                    </span>
                  </div>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-slate-600">{item.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
