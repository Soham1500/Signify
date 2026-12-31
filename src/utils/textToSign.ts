import { SIGN_MAP } from '../data/signs';
import type { SignDefinition } from '../types/sign';

export type SequenceStepKind = 'word' | 'phrase' | 'fingerspell' | 'number';

export interface SequenceStep {
  key: string;
  signId: string;
  sign: SignDefinition;
  kind: SequenceStepKind;
  /** Original word or phrase from user input (e.g. "thanks", "i love you", "Soham"). */
  sourceText: string;
  /** Display token (e.g. "THANK YOU", "S", "5"). */
  displayToken: string;
  /** Plain-language explanation of why this sign is used and what it means. */
  meaningText: string;
  /** Position inside a fingerspelled word/number, if applicable. */
  groupPosition?: {
    word: string;
    index: number;
    total: number;
  };
}

export interface TranslationResult {
  originalText: string;
  glossSummary: string;
  steps: SequenceStep[];
  skippedWords: string[];
  grammarTip: string | null;
  wordCount: number;
  fingerspelledWords: string[];
}

const PHRASE_DICTIONARY: { phrase: string; signId: string; note?: string }[] = [
  { phrase: 'i love you', signId: 'ILY' },
  { phrase: 'thank you very much', signId: 'THANK_YOU', note: 'Add a bigger smile and nod to emphasize "very much".' },
  { phrase: 'thank you so much', signId: 'THANK_YOU', note: 'Add a warm nod and expressive face for emphasis.' },
  { phrase: 'thank you', signId: 'THANK_YOU' },
  { phrase: 'youre welcome', signId: 'WELCOME' },
  { phrase: 'you are welcome', signId: 'WELCOME' },
  { phrase: 'good bye', signId: 'GOODBYE' },
  { phrase: 'see you later', signId: 'GOODBYE' },
  { phrase: 'see you', signId: 'GOODBYE' },
  { phrase: 'i am sorry', signId: 'SORRY' },
  { phrase: 'im sorry', signId: 'SORRY' },
  { phrase: 'excuse me', signId: 'SORRY', note: 'Commonly signed with a light apology cue; full ASL also uses a brushing palm.' },
  { phrase: 'hold on', signId: 'WAIT' },
  { phrase: 'just a moment', signId: 'WAIT' },
];

const WORD_DICTIONARY: Record<string, string> = {
  // Greetings & Politeness
  hello: 'HELLO',
  hi: 'HELLO',
  hey: 'HELLO',
  greetings: 'HELLO',
  goodbye: 'GOODBYE',
  bye: 'GOODBYE',
  farewell: 'GOODBYE',
  cya: 'GOODBYE',
  yes: 'YES',
  yeah: 'YES',
  yep: 'YES',
  sure: 'YES',
  agree: 'YES',
  no: 'NO',
  nope: 'NO',
  never: 'NO',
  thanks: 'THANK_YOU',
  thank: 'THANK_YOU',
  thx: 'THANK_YOU',
  thankyou: 'THANK_YOU',
  grateful: 'THANK_YOU',
  please: 'PLEASE',
  pls: 'PLEASE',
  kindly: 'PLEASE',
  sorry: 'SORRY',
  apologize: 'SORRY',
  apologies: 'SORRY',
  regret: 'SORRY',
  welcome: 'WELCOME',
  name: 'NAME',
  names: 'NAME',
  called: 'NAME',
  ily: 'ILY',

  // Questions & Essentials
  who: 'WHO',
  whom: 'WHO',
  what: 'WHAT',
  where: 'WHERE',
  how: 'HOW',
  help: 'HELP',
  helps: 'HELP',
  helping: 'HELP',
  assist: 'HELP',
  aid: 'HELP',
  support: 'HELP',
  stop: 'STOP',
  halt: 'STOP',
  freeze: 'STOP',
  water: 'WATER',
  h2o: 'WATER',
  drink: 'WATER',
  thirsty: 'WATER',
  food: 'FOOD',
  eat: 'FOOD',
  eating: 'FOOD',
  hungry: 'FOOD',
  meal: 'FOOD',

  // Feelings & Actions
  happy: 'HAPPY',
  glad: 'HAPPY',
  joy: 'HAPPY',
  joyful: 'HAPPY',
  excited: 'HAPPY',
  good: 'GOOD',
  great: 'GOOD',
  fine: 'GOOD',
  nice: 'GOOD',
  well: 'GOOD',
  awesome: 'GOOD',
  wonderful: 'GOOD',
  bad: 'BAD',
  awful: 'BAD',
  terrible: 'BAD',
  wrong: 'BAD',
  love: 'LOVE',
  loved: 'LOVE',
  adore: 'LOVE',
  cherish: 'LOVE',
  learn: 'LEARN',
  learning: 'LEARN',
  study: 'LEARN',
  studying: 'LEARN',
  friend: 'FRIEND',
  friends: 'FRIEND',
  buddy: 'FRIEND',
  pal: 'FRIEND',
  family: 'FAMILY',
  families: 'FAMILY',
  wait: 'WAIT',
  waiting: 'WAIT',
  pause: 'WAIT',

  // Pronouns
  i: 'ME',
  me: 'ME',
  myself: 'ME',
  you: 'YOU',
  my: 'MY',
  mine: 'MY',
  your: 'YOUR',
  yours: 'YOUR',
};

const HELPER_WORDS = new Set([
  'is',
  'am',
  'are',
  'was',
  'were',
  'be',
  'been',
  'the',
  'a',
  'an',
  'to',
  'of',
  'do',
  'does',
  'did',
]);

const WH_WORDS = new Set(['who', 'what', 'where', 'when', 'why', 'how', 'which']);

function normalizeToken(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function translateTextToSigns(
  input: string,
  options: { glossMode?: boolean } = {},
): TranslationResult {
  const { glossMode = true } = options;
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      originalText: '',
      glossSummary: '',
      steps: [],
      skippedWords: [],
      grammarTip: null,
      wordCount: 0,
      fingerspelledWords: [],
    };
  }

  const rawTokens = trimmed.split(/\s+/).filter(Boolean);
  const normTokens = rawTokens.map(normalizeToken);
  const cleanTokens = rawTokens.map((t) => t.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9']+$/g, '') || t);

  const steps: SequenceStep[] = [];
  const glossParts: string[] = [];
  const skippedWords: string[] = [];
  const fingerspelledWords: string[] = [];

  let i = 0;
  while (i < normTokens.length) {
    if (!normTokens[i]) {
      i++;
      continue;
    }

    // 1. Greedy multi-word phrase match
    let matchedPhrase: { phrase: string; signId: string; len: number; note?: string } | null = null;
    for (const entry of PHRASE_DICTIONARY) {
      const words = entry.phrase.split(' ');
      if (i + words.length > normTokens.length) continue;
      let ok = true;
      for (let k = 0; k < words.length; k++) {
        if (normTokens[i + k] !== words[k]) {
          ok = false;
          break;
        }
      }
      if (ok && (!matchedPhrase || words.length > matchedPhrase.len)) {
        matchedPhrase = { phrase: entry.phrase, signId: entry.signId, len: words.length, note: entry.note };
      }
    }

    if (matchedPhrase) {
      const sign = SIGN_MAP[matchedPhrase.signId];
      if (sign) {
        const sourceText = cleanTokens.slice(i, i + matchedPhrase.len).join(' ');
        const meaning = [sign.meaning ?? sign.summary, matchedPhrase.note].filter(Boolean).join(' ');
        steps.push({
          key: `${i}-${sign.id}`,
          signId: sign.id,
          sign,
          kind: 'phrase',
          sourceText,
          displayToken: sign.label.toUpperCase(),
          meaningText: meaning,
        });
        glossParts.push(sign.label.toUpperCase());
      }
      i += matchedPhrase.len;
      continue;
    }

    const norm = normTokens[i];
    const displayRaw = cleanTokens[i];

    // 2. Helper English words skipped in ASL Gloss Mode
    if (glossMode && HELPER_WORDS.has(norm)) {
      skippedWords.push(displayRaw);
      i++;
      continue;
    }

    // 3. Direct single-word dictionary match
    const mappedId = WORD_DICTIONARY[norm];
    if (mappedId && SIGN_MAP[mappedId]) {
      const sign = SIGN_MAP[mappedId];
      steps.push({
        key: `${i}-${sign.id}`,
        signId: sign.id,
        sign,
        kind: 'word',
        sourceText: displayRaw,
        displayToken: sign.label.toUpperCase(),
        meaningText: sign.meaning ?? sign.summary,
      });
      glossParts.push(sign.label.toUpperCase());
      i++;
      continue;
    }

    // 4. Pure number token -> ASL digits 0–9
    if (/^[0-9]+$/.test(norm)) {
      const chars = norm.split('');
      chars.forEach((digit, idx) => {
        const sign = SIGN_MAP[digit];
        if (!sign) return;
        steps.push({
          key: `${i}-num-${idx}-${digit}`,
          signId: sign.id,
          sign,
          kind: 'number',
          sourceText: displayRaw,
          displayToken: digit,
          meaningText:
            chars.length === 1
              ? `ASL number ${digit}.`
              : `Digit ${digit} (${idx + 1} of ${chars.length}) in "${displayRaw}".`,
          groupPosition:
            chars.length > 1 ? { word: displayRaw, index: idx + 1, total: chars.length } : undefined,
        });
      });
      glossParts.push(displayRaw);
      i++;
      continue;
    }

    // 5. Fallback: Fingerspell word letter-by-letter using A–Z signs
    const letters = norm.toUpperCase().replace(/[^A-Z]/g, '').split('');
    if (letters.length > 0) {
      fingerspelledWords.push(displayRaw);
      letters.forEach((letter, idx) => {
        const sign = SIGN_MAP[letter];
        if (!sign) return;
        steps.push({
          key: `${i}-fs-${idx}-${letter}`,
          signId: sign.id,
          sign,
          kind: 'fingerspell',
          sourceText: displayRaw,
          displayToken: letter,
          meaningText: `Fingerspelled letter "${letter}" (${idx + 1} of ${letters.length}) for "${displayRaw}". In ASL, names and words without a dedicated dictionary sign are spelled letter-by-letter.`,
          groupPosition: { word: displayRaw, index: idx + 1, total: letters.length },
        });
      });
      glossParts.push(letters.join('-'));
    }

    i++;
  }

  // Grammar / non-manual marker cue
  const hasQuestion = trimmed.includes('?');
  const hasWh = normTokens.some((t) => WH_WORDS.has(t));
  let grammarTip: string | null = null;
  if (hasQuestion && hasWh) {
    grammarTip =
      'WH-Question cue: Slightly furrow your eyebrows and lean your head subtly forward while signing.';
  } else if (hasQuestion) {
    grammarTip =
      'Yes/No Question cue: Raise your eyebrows and hold the last sign a beat longer while looking at your listener.';
  } else if (trimmed.includes('!')) {
    grammarTip =
      'Expressive cue: Match the energy of the sentence with clear facial expression and signing speed.';
  }

  return {
    originalText: trimmed,
    glossSummary: glossParts.join('  →  '),
    steps,
    skippedWords: [...new Set(skippedWords)],
    grammarTip,
    wordCount: normTokens.filter(Boolean).length,
    fingerspelledWords: [...new Set(fingerspelledWords)],
  };
}

export const SAMPLE_PHRASES: { label: string; text: string }[] = [
  { label: 'Introduce yourself', text: 'Hello, what is your name?' },
  { label: 'Greet a friend', text: 'Hello friend, happy to learn!' },
  { label: 'Polite request', text: 'Please help me, where is water?' },
  { label: 'Show gratitude', text: 'Thank you, I love my family' },
  { label: 'Spell a name', text: 'Hi, my name is Soham' },
  { label: 'Apologize politely', text: 'Sorry, please wait' },
];
