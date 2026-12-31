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
    title: 'Everyday Words',
    subtitle: 'Iconic static & motion expressions',
    difficulty: 'advanced',
    accent: '#EA580C',
    description:
      'Put your handshapes into real conversation with iconic ASL expressions. Dynamic signs track both your starting handshape and movement path.',
    signIds: ['ILY', 'HELLO', 'YES', 'NO'],
  },
];

export const MODULE_MAP: Record<string, ModuleDefinition> = Object.fromEntries(
  MODULES.map((m) => [m.id, m]),
);
