import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

import { createMockRepositories } from './mock/repositories';
import type { Repositories } from './repositories';
import { createSupabaseRepositories } from './supabase/repositories';

export type DataSource = 'mock' | 'supabase';

/** Mock data is the default. Set EXPO_PUBLIC_DATA_SOURCE=supabase (with credentials) to use Supabase. */
export const dataSource: DataSource =
  process.env.EXPO_PUBLIC_DATA_SOURCE === 'supabase' && isSupabaseConfigured ? 'supabase' : 'mock';

if (__DEV__ && process.env.EXPO_PUBLIC_DATA_SOURCE === 'supabase' && !isSupabaseConfigured) {
  console.warn('EXPO_PUBLIC_DATA_SOURCE is "supabase" but the Supabase URL or key is missing. Using mock data.');
}

export const repositories: Repositories =
  dataSource === 'supabase' ? createSupabaseRepositories(getSupabase()) : createMockRepositories();
