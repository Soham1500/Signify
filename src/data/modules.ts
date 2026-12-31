import type { ModuleDefinition } from '../types/sign';

export const MODULES: ModuleDefinition[] = [
  {
    id: 'starter-alpha',
    title: 'Starter Alphabet',
    subtitle: '10 clearest ASL handshapes',
    difficulty: 'beginner',
    accent: '#0F766E',
    description:
      'Start here! These 10 foundational ASL letters have the most distinct finger shapes so you can get comfortable with live camera tracking fast.',
    signIds: ['A', 'B', 'C', 'D', 'F', 'I', 'L', 'O', 'V', 'Y'],
  },
  {
    id: 'numbers',
    title: 'Numbers 0–9',
    subtitle: 'Count with one hand in ASL',
    difficulty: 'beginner',
    accent: '#0284C7',
    description:
      'Master ASL digits 0 through 9. Pay special attention to ASL 3 (uses the thumb!) and the thumb-touch progression from 6 to 9.',
    signIds: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
  },
  {
    id: 'full-alpha',
    title: 'Complete Alphabet',
    subtitle: 'Remaining 16 letters (incl. J & Z)',
    difficulty: 'intermediate',
    accent: '#7C3AED',
    description:
      'Round out all 26 letters of the ASL manual alphabet, including thumb-tuck letters (M, N, S, T), sideways/downward pairs (G/Q, K/P), and motion letters J & Z.',
    signIds: ['E', 'G', 'H', 'J', 'K', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'U', 'W', 'X', 'Z'],
  },
  {
    id: 'phrases',
    title: 'Greetings & Politeness',
    subtitle: '14 essential conversation & pronoun signs',
    difficulty: 'intermediate',
    accent: '#EA580C',
    description:
      'Start real conversations with greetings, pronouns (I/Me, You, My, Your), gratitude, apologies, introductions, and farewells — with facial and location cues.',
    signIds: [
      'ILY',
      'HELLO',
      'GOODBYE',
      'YES',
      'NO',
      'THANK_YOU',
      'PLEASE',
      'SORRY',
      'WELCOME',
      'NAME',
      'ME',
      'YOU',
      'MY',
      'YOUR',
    ],
  },
  {
    id: 'questions',
    title: 'Questions & Essentials',
    subtitle: '8 WH-questions & daily needs',
    difficulty: 'advanced',
    accent: '#DB2777',
    description:
      'Ask clear questions and express urgent or daily needs. Pay close attention to eyebrow cues — WH-questions use slightly furrowed eyebrows in ASL!',
    signIds: ['WHO', 'WHAT', 'WHERE', 'HOW', 'HELP', 'STOP', 'WATER', 'FOOD'],
  },
  {
    id: 'feelings',
    title: 'Feelings & Actions',
    subtitle: '8 expressive everyday concepts',
    difficulty: 'advanced',
    accent: '#4F46E5',
    description:
      'Share how you feel and talk about people and actions — happiness, love, learning, friendship, family, and patience.',
    signIds: ['HAPPY', 'GOOD', 'BAD', 'LOVE', 'LEARN', 'FRIEND', 'FAMILY', 'WAIT'],
  },
];

export const MODULE_MAP: Record<string, ModuleDefinition> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
);
