import { Injectable } from '@angular/core';
import { createSupabaseClient } from '@linguaflow/infrastructure/supabase';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class SupabaseClientService {
  readonly isConfigured = Boolean(environment.supabaseUrl && environment.supabaseAnonKey);
  readonly client = this.isConfigured ? createSupabaseClient(environment.supabaseUrl, environment.supabaseAnonKey) : null;
}
