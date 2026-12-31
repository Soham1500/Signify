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
