import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { UserProgressState, UserSettings } from '../types/sign';

const STORAGE_PREFIX = 'signify_progress_v1';

function storageKeyFor(userId?: string | null): string {
  return userId ? `${STORAGE_PREFIX}_${userId}` : STORAGE_PREFIX;
}

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
} {
  const thresholds = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500];
  const titles = [
    'Curious Beginner',
    'Finger Speller',
    'Handshape Explorer',
    'Steady Signer',
    'Fluent Practitioner',
    'ASL Enthusiast',
    'Sign Craftsman',
    'Visual Communicator',
    'ASL Champion',
  ];
  let level = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
  }
  const base = thresholds[level - 1] ?? 0;
  const next = thresholds[level] ?? base + 600;
  const currentLevelXp = xp - base;
  const needed = Math.max(1, next - base);
  return {
    level,
    title: titles[Math.min(level - 1, titles.length - 1)],
    currentLevelXp,
    nextLevelXp: needed,
    progress: Math.min(1, currentLevelXp / needed),
  };
}

export function getDefaultProgress(): UserProgressState {
  return {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    signs: {},
    dailyLog: {},
    quizHighScore: 0,
    quizzesCompleted: 0,
    studiedSentences: [],
    onboardingCompleted: false,
    settings: {
      mirrorCamera: true,
      showGhost: true,
      showSkeleton: true,
      soundEnabled: true,
      dailyGoalXp: 100,
    },
  };
}

function mergeWithDefaults(partial: Partial<UserProgressState> | null | undefined): UserProgressState {
  const defaults = getDefaultProgress();
  if (!partial || typeof partial !== 'object') return defaults;
  return {
    ...defaults,
    ...partial,
    signs: partial.signs ?? {},
    dailyLog: partial.dailyLog ?? {},
    settings: {
      ...defaults.settings,
      ...(partial.settings ?? {}),
    },
  };
}

function daysBetween(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00`);
  const db = new Date(`${b}T00:00:00`);
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}

export function loadProgress(userId?: string | null): UserProgressState {
  if (typeof window === 'undefined') return getDefaultProgress();
  try {
    const raw = window.localStorage.getItem(storageKeyFor(userId));
    if (!raw) return getDefaultProgress();
    return mergeWithDefaults(JSON.parse(raw) as Partial<UserProgressState>);
  } catch {
    return getDefaultProgress();
  }
}

export function useProgress(userId?: string | null) {
  const [state, setState] = useState<UserProgressState>(() => loadProgress(userId));
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const [hydrated, setHydrated] = useState<boolean>(!userId || !supabase);
  const hydratedUserRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Switch local cache & pull latest cloud progress whenever userId changes
  useEffect(() => {
    const local = loadProgress(userId);
    setState(local);
    hydratedUserRef.current = null;

    if (!userId || !supabase) {
      setSyncStatus('idle');
      setHydrated(true);
      return;
    }

    let cancelled = false;
    setHydrated(false);
    setSyncStatus('syncing');

    supabase
      .from('user_progress')
      .select('progress')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setSyncStatus('offline');
          hydratedUserRef.current = userId;
          setHydrated(true);
          return;
        }
        const remote = data?.progress
          ? mergeWithDefaults(data.progress as Partial<UserProgressState>)
          : null;
        if (
          remote &&
          (remote.xp > local.xp || Object.keys(remote.signs).length >= Object.keys(local.signs).length)
        ) {
          setState({
            ...remote,
            onboardingCompleted: Boolean(remote.onboardingCompleted || local.onboardingCompleted),
          });
        }
        hydratedUserRef.current = userId;
        setHydrated(true);
        setSyncStatus('synced');
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Persist locally on every update
  useEffect(() => {
    try {
      window.localStorage.setItem(storageKeyFor(userId), JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, userId]);

  // Debounced cloud sync to Postgres (user_progress + profiles summary stats)
  useEffect(() => {
    if (!userId || !supabase || hydratedUserRef.current !== userId) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    setSyncStatus('syncing');
    saveTimerRef.current = window.setTimeout(async () => {
      const masteredCount = Object.values(state.signs).filter((s) => s.mastered).length;
      const nowIso = new Date().toISOString();

      const [progRes, profRes] = await Promise.all([
        supabase!
          .from('user_progress')
          .upsert(
            {
              user_id: userId,
              progress: state,
              updated_at: nowIso,
            },
            { onConflict: 'user_id' },
          ),
        supabase!
          .from('profiles')
          .update({
            xp: state.xp,
            streak: state.streak,
            best_streak: state.bestStreak,
            mastered_count: masteredCount,
            quizzes_completed: state.quizzesCompleted,
            quiz_high_score: state.quizHighScore,
            last_seen_at: nowIso,
          })
          .eq('id', userId),
      ]);

      if (progRes.error || profRes.error) {
        setSyncStatus('offline');
      } else {
        setSyncStatus('synced');
      }
    }, 900);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [state, userId]);

  const recordPractice = useCallback(
    (signId: string, score: number, masteredNow: boolean, xpEarned: number) => {
      const today = todayKey();
      const nowIso = new Date().toISOString();

      setState((prev) => {
        const existing = prev.signs[signId] ?? {
          attempts: 0,
          successes: 0,
          bestScore: 0,
          totalScore: 0,
          mastered: false,
          lastPracticedAt: nowIso,
        };

        const wasMastered = existing.mastered;
        const gainedXp = masteredNow && !wasMastered ? xpEarned : Math.max(5, Math.round(xpEarned * 0.25));

        let nextStreak = prev.streak;
        if (!prev.lastActiveDate) {
          nextStreak = 1;
        } else if (prev.lastActiveDate === today) {
          nextStreak = Math.max(1, prev.streak);
        } else if (daysBetween(prev.lastActiveDate, today) === 1) {
          nextStreak = prev.streak + 1;
        } else {
          nextStreak = 1;
        }

        const log = prev.dailyLog[today] ?? { date: today, xp: 0, practices: 0, mastered: 0 };

        return {
          ...prev,
          xp: prev.xp + gainedXp,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          lastActiveDate: today,
          signs: {
            ...prev.signs,
            [signId]: {
              attempts: existing.attempts + 1,
              successes: existing.successes + (masteredNow ? 1 : 0),
              bestScore: Math.max(existing.bestScore, score),
              totalScore: existing.totalScore + score,
              mastered: wasMastered || masteredNow,
              lastPracticedAt: nowIso,
            },
          },
          dailyLog: {
            ...prev.dailyLog,
            [today]: {
              date: today,
              xp: log.xp + gainedXp,
              practices: log.practices + 1,
              mastered: log.mastered + (masteredNow && !wasMastered ? 1 : 0),
            },
          },
        };
      });
    },
    [],
  );

  const recordQuizCompletion = useCallback((correctCount: number, totalCount: number, bonusXp: number) => {
    const today = todayKey();
    setState((prev) => {
      const pct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
      const log = prev.dailyLog[today] ?? { date: today, xp: 0, practices: 0, mastered: 0 };
      let nextStreak = prev.streak;
      if (!prev.lastActiveDate || daysBetween(prev.lastActiveDate, today) > 1) {
        nextStreak = 1;
      } else if (daysBetween(prev.lastActiveDate, today) === 1) {
        nextStreak = prev.streak + 1;
      } else {
        nextStreak = Math.max(1, prev.streak);
      }

      return {
        ...prev,
        xp: prev.xp + bonusXp,
        streak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        lastActiveDate: today,
        quizzesCompleted: prev.quizzesCompleted + 1,
        quizHighScore: Math.max(prev.quizHighScore, pct),
        dailyLog: {
          ...prev.dailyLog,
          [today]: {
            ...log,
            xp: log.xp + bonusXp,
          },
        },
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setState(getDefaultProgress());
  }, []);

  const toggleSentenceStudied = useCallback((sentenceId: string) => {
    const today = todayKey();
    setState((prev) => {
      const current = prev.studiedSentences ?? [];
      const exists = current.includes(sentenceId);
      const nextList = exists
        ? current.filter((id) => id !== sentenceId)
        : [...current, sentenceId];

      const log = prev.dailyLog[today] ?? { date: today, xp: 0, practices: 0, mastered: 0 };
      const xpGain = exists ? 0 : 5;
      return {
        ...prev,
        xp: prev.xp + xpGain,
        studiedSentences: nextList,
        dailyLog: xpGain
          ? {
              ...prev.dailyLog,
              [today]: { ...log, xp: log.xp + xpGain },
            }
          : prev.dailyLog,
      };
    });
  }, []);

  const completeOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      onboardingCompleted: true,
    }));
  }, []);

  return {
    state,
    syncStatus,
    hydrated,
    recordPractice,
    recordQuizCompletion,
    updateSettings,
    resetProgress,
    toggleSentenceStudied,
    completeOnboarding,
  };
}
