import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DashboardRepository } from '@linguaflow/core/domain';
import type { DashboardSnapshot } from '@linguaflow/shared/types';
export const createSupabaseClient = (url: string, anonKey: string): SupabaseClient => createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
export class SupabaseDashboardRepository implements DashboardRepository {
  constructor(private readonly client: SupabaseClient) {}
  async getSnapshot(userId: string): Promise<DashboardSnapshot> {
    const { data, error } = await this.client.rpc('get_dashboard_snapshot', { target_user_id: userId });
    if (error) throw error;
    return data as DashboardSnapshot;
  }
}
export * from './vocabulary.repository';
