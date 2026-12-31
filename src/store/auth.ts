import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { TERMS_VERSION } from '../components/LegalModal';
import { getOAuthRedirectUrl } from '../lib/platform';
import { checkGoogleOAuthEnabled, isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AuthActionResult, UserProfile } from '../types/auth';

function fallbackProfile(user: User): UserProfile {
  const provider = (user.app_metadata?.provider as string | undefined) ?? 'email';
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    (user.email?.split('@')[0] ?? 'Learner');
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ||
    (user.user_metadata?.picture as string | undefined) ||
    null;
  const now = new Date().toISOString();

  return {
    id: user.id,
    email: user.email ?? '',
    full_name: fullName,
    avatar_url: avatarUrl,
    provider,
    is_admin: false,
    xp: 0,
    streak: 0,
    best_streak: 0,
    mastered_count: 0,
    quizzes_completed: 0,
    quiz_high_score: 0,
    created_at: user.created_at ?? now,
    last_seen_at: now,
  };
}

async function fetchOrCreateProfile(user: User): Promise<UserProfile> {
  if (!supabase) return fallbackProfile(user);

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (data && !error) {
    // Update last_seen_at quietly in the background
    supabase
      .from('profiles')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('id', user.id)
      .then(() => {});
    return data as UserProfile;
  }

  // If schema trigger wasn't run before signup, attempt graceful self-insert
  const draft = fallbackProfile(user);
  const { data: inserted } = await supabase
    .from('profiles')
    .upsert(
      {
        id: draft.id,
        email: draft.email,
        full_name: draft.full_name,
        avatar_url: draft.avatar_url,
        provider: draft.provider,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )
    .select('*')
    .maybeSingle();

  return (inserted as UserProfile | null) ?? draft;
}

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [totalUsers, setTotalUsers] = useState<number | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState<boolean | null>(null);

  const refreshTotalUsers = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('get_total_user_count');
    if (!error && typeof data === 'number') {
      setTotalUsers(data);
    } else if (!error && typeof data === 'string') {
      const parsed = Number(data);
      if (Number.isFinite(parsed)) setTotalUsers(parsed);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      if (data.session?.user) {
        const p = await fetchOrCreateProfile(data.session.user);
        if (!cancelled) setProfile(p);
      } else {
        setProfile(null);
      }
      if (!cancelled) setLoading(false);
    });

    refreshTotalUsers();
    checkGoogleOAuthEnabled().then((enabled) => {
      if (!cancelled) setGoogleEnabled(enabled);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (cancelled) return;
      setSession(nextSession);
      if (nextSession?.user) {
        const p = await fetchOrCreateProfile(nextSession.user);
        if (!cancelled) setProfile(p);
        refreshTotalUsers();
      } else {
        setProfile(null);
      }
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [refreshTotalUsers]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured yet. Add your project keys to .env.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return {
          ok: false,
          error:
            'Please confirm your email first using the link sent to your inbox, then sign in.',
        };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured yet. Add your project keys to .env.' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            terms_accepted_at: new Date().toISOString(),
            terms_version: TERMS_VERSION,
          },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) return { ok: false, error: error.message };

      // If email confirmation is turned on in Supabase, session is null until verified
      if (!data.session) {
        return {
          ok: true,
          needsEmailConfirmation: true,
          message: `We sent a confirmation link to ${email.trim()}. Click it, then sign in!`,
        };
      }

      return { ok: true };
    },
    [],
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured yet. Add your project keys to .env.' };
    }

    // Check live provider status BEFORE redirecting so users never land on a raw 400 JSON page
    const enabled = await checkGoogleOAuthEnabled();
    setGoogleEnabled(enabled);
    if (enabled === false) {
      return {
        ok: false,
        error:
          'Google Sign-In is not enabled yet in Supabase (Dashboard → Authentication → Providers → Google). Please sign up with Email above for now.',
      };
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthRedirectUrl(),
      },
    });
    if (error) {
      if (error.message.toLowerCase().includes('provider is not enabled')) {
        setGoogleEnabled(false);
        return {
          ok: false,
          error:
            'Google Sign-In is not enabled yet in Supabase (Dashboard → Authentication → Providers → Google). Please sign up with Email above for now.',
        };
      }
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, error: 'Supabase is not configured yet. Add your project keys to .env.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    });
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      message: `Password reset instructions sent to ${email.trim()}. Check your inbox.`,
    };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return {
    configured: isSupabaseConfigured,
    session,
    user: session?.user ?? null,
    profile,
    isAdmin: Boolean(profile?.is_admin),
    loading,
    totalUsers,
    googleEnabled,
    signIn,
    signUp,
    signInWithGoogle,
    resetPassword,
    signOut,
    refreshTotalUsers,
  };
}
