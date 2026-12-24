export type ContentOrigin = 'seed' | 'ai' | 'user';
export type ContentStatus = 'draft' | 'published' | 'archived';
export type SyncStatus = 'idle' | 'syncing' | 'offline' | 'error';

export interface Profile { id: string; displayName: string | null; avatarUrl: string | null; timezone: string; }
export interface DashboardSnapshot {
  vocabularyLearned: number; grammarCompleted: number; dailyStudyMinutes: number;
  currentStreak: number; retentionRate: number | null; quizAverage: number | null;
  cefrLevel: string | null; ieltsTargetBand: number | null; dailyGoalMinutes: number;
}
export interface StudySession { id: string; userId: string; startedAt: string; endedAt: string | null; durationSeconds: number; }
