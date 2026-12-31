import { supabase } from '../lib/supabase';

export interface SearchedSentence {
  id: string;
  normalized_text: string;
  text: string;
  search_count: number;
  created_at: string;
  last_searched_at: string;
}

export interface DailySearchedSentence {
  search_date: string;
  normalized_text: string;
  text: string;
  search_count: number;
  last_searched_at: string;
}

const LOCAL_KEY = 'signify_searched_sentences_v1';
const LOCAL_DAILY_KEY = 'signify_daily_searched_v1';
const MAX_LOCAL_ITEMS = 120;

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeSentenceText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function validatePublicSentence(
  raw: string,
): { ok: true; text: string } | { ok: false; reason: string } {
  const clean = normalizeSentenceText(raw);
  if (clean.length < 2 || clean.length > 220) {
    return { ok: false, reason: 'Sentence or word must be between 2 and 220 characters.' };
  }
  if (
    /[^@\s]+@[^@\s]+\.[^@\s]+/i.test(clean) ||
    /(https?:\/\/|www\.)/i.test(clean) ||
    /\d{7,}/.test(clean)
  ) {
    return { ok: false, reason: 'Avoid emails, links, or phone numbers in public searches.' };
  }
  return { ok: true, text: clean };
}

function loadLocalSearched(): SearchedSentence[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SearchedSentence[]) : [];
  } catch {
    return [];
  }
}

function saveLocalSearched(items: SearchedSentence[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(items.slice(0, MAX_LOCAL_ITEMS)));
  } catch {
    // ignore quota errors
  }
}

function loadLocalDaily(date = todayIsoDate()): DailySearchedSentence[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_DAILY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DailySearchedSentence[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item.search_date === date)
      .sort((a, b) => {
        if (b.search_count !== a.search_count) return b.search_count - a.search_count;
        return new Date(b.last_searched_at).getTime() - new Date(a.last_searched_at).getTime();
      });
  } catch {
    return [];
  }
}

function upsertLocalDaily(cleanText: string): void {
  if (typeof window === 'undefined') return;
  const date = todayIsoDate();
  const norm = cleanText.toLowerCase();
  const now = new Date().toISOString();
  const current = loadLocalDaily(date);
  const existing = current.find((item) => item.normalized_text === norm);
  const next = existing
    ? [
        { ...existing, search_count: existing.search_count + 1, last_searched_at: now },
        ...current.filter((item) => item.normalized_text !== norm),
      ]
    : [
        {
          search_date: date,
          normalized_text: norm,
          text: cleanText,
          search_count: 1,
          last_searched_at: now,
        },
        ...current,
      ];
  try {
    window.localStorage.setItem(LOCAL_DAILY_KEY, JSON.stringify(next.slice(0, MAX_LOCAL_ITEMS)));
  } catch {
    // ignore quota errors
  }
}

function upsertLocalSearched(cleanText: string): SearchedSentence {
  const norm = cleanText.toLowerCase();
  const now = new Date().toISOString();
  const current = loadLocalSearched();
  const existing = current.find((item) => item.normalized_text === norm);
  let updated: SearchedSentence;
  let next: SearchedSentence[];
  if (existing) {
    updated = { ...existing, search_count: existing.search_count + 1, last_searched_at: now };
    next = [updated, ...current.filter((item) => item.normalized_text !== norm)];
  } else {
    updated = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      normalized_text: norm,
      text: cleanText,
      search_count: 1,
      created_at: now,
      last_searched_at: now,
    };
    next = [updated, ...current];
  }
  saveLocalSearched(next);
  upsertLocalDaily(cleanText);
  return updated;
}

function isMissingSchemaError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    err.code === 'PGRST202' ||
    Boolean(err.message?.toLowerCase().includes('searched_sentences')) ||
    Boolean(err.message?.toLowerCase().includes('daily_searched_sentences')) ||
    Boolean(err.message?.toLowerCase().includes('record_searched_sentence'))
  );
}

export async function fetchSearchedSentences(): Promise<{
  items: SearchedSentence[];
  todayItems: DailySearchedSentence[];
  source: 'cloud' | 'local';
  setupNeeded: boolean;
  error: string | null;
}> {
  const today = todayIsoDate();
  if (!supabase) {
    return {
      items: loadLocalSearched(),
      todayItems: loadLocalDaily(today),
      source: 'local',
      setupNeeded: false,
      error: null,
    };
  }

  const [allRes, dailyRes] = await Promise.all([
    supabase
      .from('searched_sentences')
      .select('*')
      .order('search_count', { ascending: false })
      .order('last_searched_at', { ascending: false })
      .limit(200),
    supabase
      .from('daily_searched_sentences')
      .select('*')
      .eq('search_date', today)
      .order('search_count', { ascending: false })
      .order('last_searched_at', { ascending: false })
      .limit(100),
  ]);

  if (allRes.error) {
    return {
      items: loadLocalSearched(),
      todayItems: loadLocalDaily(today),
      source: 'local',
      setupNeeded: isMissingSchemaError(allRes.error),
      error: isMissingSchemaError(allRes.error) ? null : allRes.error.message,
    };
  }

  const items = (allRes.data ?? []) as SearchedSentence[];

  // If all-time table exists but daily table isn't migrated yet, derive today's fallback from last_searched_at
  let todayItems: DailySearchedSentence[];
  let setupNeeded = false;
  if (dailyRes.error) {
    setupNeeded = isMissingSchemaError(dailyRes.error);
    const localDaily = loadLocalDaily(today);
    todayItems =
      localDaily.length > 0
        ? localDaily
        : items
            .filter((item) => item.last_searched_at.slice(0, 10) === today)
            .map((item) => ({
              search_date: today,
              normalized_text: item.normalized_text,
              text: item.text,
              search_count: item.search_count,
              last_searched_at: item.last_searched_at,
            }));
  } else {
    todayItems = (dailyRes.data ?? []) as DailySearchedSentence[];
  }

  return {
    items,
    todayItems,
    source: 'cloud',
    setupNeeded,
    error: null,
  };
}

export async function recordSearchedSentence(rawText: string): Promise<{
  ok: boolean;
  item?: SearchedSentence;
  source?: 'cloud' | 'local';
  error?: string;
}> {
  const check = validatePublicSentence(rawText);
  if (!check.ok) {
    return { ok: false, error: check.reason };
  }

  const localItem = upsertLocalSearched(check.text);

  if (!supabase) {
    return { ok: true, item: localItem, source: 'local' };
  }

  const { data, error } = await supabase.rpc('record_searched_sentence', {
    p_text: check.text,
  });

  if (error) {
    if (isMissingSchemaError(error)) {
      return { ok: true, item: localItem, source: 'local' };
    }
    return { ok: false, item: localItem, source: 'local', error: error.message };
  }

  return {
    ok: true,
    item: (data as SearchedSentence) ?? localItem,
    source: 'cloud',
  };
}

export async function deleteSearchedSentence(
  id: string,
  normalizedText?: string,
): Promise<{ ok: boolean; error?: string }> {
  const remainingLocal = loadLocalSearched().filter((item) => item.id !== id);
  saveLocalSearched(remainingLocal);

  if (normalizedText && typeof window !== 'undefined') {
    const remainingDaily = loadLocalDaily().filter(
      (item) => item.normalized_text !== normalizedText,
    );
    try {
      window.localStorage.setItem(LOCAL_DAILY_KEY, JSON.stringify(remainingDaily));
    } catch {
      // ignore storage errors
    }
  }

  if (id.startsWith('local-') || !supabase) {
    return { ok: true };
  }

  const { error } = await supabase.from('searched_sentences').delete().eq('id', id);
  if (normalizedText) {
    await supabase
      .from('daily_searched_sentences')
      .delete()
      .eq('normalized_text', normalizedText);
  }
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
