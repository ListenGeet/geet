import type { SupabaseClient } from '@supabase/supabase-js';

export function reportTrack(sb: SupabaseClient, trackId: string, reporter: string | null, reason: string) {
  return sb.from('reports').insert({ track_id: trackId, reporter, reason });
}
