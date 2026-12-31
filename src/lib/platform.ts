import type { Session } from '@supabase/supabase-js';

interface CapacitorWindow {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
}

export const ANDROID_PACKAGE_ID = 'dev.signify.app';
export const ANDROID_AUTH_CALLBACK_URL = 'dev.signify.app://auth-callback';

/** True when running inside the Signify Android APK (Capacitor wrapper). */
export function isSignifyAndroidApp(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (navigator.userAgent.includes('SignifyAndroidApp')) return true;
  const cap = (window as unknown as CapacitorWindow).Capacitor;
  return Boolean(cap?.isNativePlatform?.() && cap?.getPlatform?.() === 'android');
}

/** True when running inside a regular Android browser (Chrome/Edge/Brave/etc.), not the APK. */
export function isAndroidBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent) && !isSignifyAndroidApp();
}

/**
 * Returns the OAuth redirect target:
 * - Inside the Signify Android APK: custom scheme so Android routes Google OAuth straight back into the app.
 * - On web/PWA: current origin.
 */
export function getOAuthRedirectUrl(): string {
  if (isSignifyAndroidApp()) {
    return ANDROID_AUTH_CALLBACK_URL;
  }
  return window.location.origin;
}

/**
 * Builds a package-pinned Android Intent URI that hands an active Supabase session into the Signify APK.
 * Uses query params inside intent:// to avoid double-'#' parsing quirks across Android browsers;
 * MainActivity promotes implicit-grant token params back into the URL fragment for Supabase.
 */
export function buildAndroidAppHandoffUrl(session: Session): string {
  const params = new URLSearchParams({
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    token_type: session.token_type || 'bearer',
    expires_in: String(session.expires_in ?? 3600),
  });
  if (session.expires_at) {
    params.set('expires_at', String(session.expires_at));
  }
  return `intent://auth-callback?${params.toString()}#Intent;scheme=${ANDROID_PACKAGE_ID};package=${ANDROID_PACKAGE_ID};end`;
}
