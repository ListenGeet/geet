import type { SupabaseClient } from '@supabase/supabase-js';
import { TRACK_COLS, type Track } from '@/lib/types';

export async function readyTracksById(sb: SupabaseClient, ids: string[]): Promise<Track[]> {
  const { data } = await sb.from('tracks').select(TRACK_COLS).in('id', ids).eq('status', 'ready');
  return (data as Track[] | null) ?? [];
}
