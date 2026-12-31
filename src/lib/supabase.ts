import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabasePublicKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  '';

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabasePublicKey) &&
  !supabaseUrl.includes('YOUR_PROJECT_REF') &&
  !supabasePublicKey.includes('YOUR_KEY') &&
  !supabasePublicKey.includes('YOUR_SUPABASE_ANON_KEY');

/** Captured before Supabase clears URL tokens so Android Chrome can offer a 1-tap handoff back to the APK. */
export const loadedWithAuthCallback =
  typeof window !== 'undefined' &&
  (window.location.hash.includes('access_token=') ||
    window.location.search.includes('code=') ||
    window.location.search.includes('token_hash='));

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/** Checks Supabase's live /auth/v1/settings so we never redirect into a raw 400 JSON page when Google OAuth is off. */
export async function checkGoogleOAuthEnabled(): Promise<boolean | null> {
  if (!isSupabaseConfigured) return false;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabasePublicKey },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(data?.external?.google);
  } catch {
    return null;
  }
}
