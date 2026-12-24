import type { DashboardSnapshot, Profile } from '@linguaflow/shared/types';
export interface DashboardRepository { getSnapshot(userId: string): Promise<DashboardSnapshot>; }
export interface ProfileRepository { getCurrent(): Promise<Profile | null>; }
export interface MutationQueue { enqueue(mutation: PendingMutation): Promise<void>; }
export interface PendingMutation { id: string; accountId: string; entity: string; operation: 'upsert' | 'delete'; payload: unknown; createdAt: string; }
