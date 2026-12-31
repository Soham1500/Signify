export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  provider: string;
  is_admin: boolean;
  xp: number;
  streak: number;
  best_streak: number;
  mastered_count: number;
  quizzes_completed: number;
  quiz_high_score: number;
  created_at: string;
  last_seen_at: string;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
  message?: string;
}

export type ContactTopic =
  | 'General Question'
  | 'Bug Report'
  | 'Feature Request'
  | 'Sign Accuracy Feedback'
  | 'Account / Login Help';

export type ContactStatus = 'new' | 'read' | 'resolved';

export interface ContactMessage {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  topic: ContactTopic;
  subject: string;
  message: string;
  status: ContactStatus;
  source: 'web' | 'android-app';
  created_at: string;
}
