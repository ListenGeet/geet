import type { SupabaseClient } from '@supabase/supabase-js';

export async function clearHistory(sb: SupabaseClient, uid: string) {
  return sb.from('play_history').delete().eq('user_id', uid);
}

export async function createPlaylist(sb: SupabaseClient, uid: string | null, name: string) {
  return sb.from('playlists').insert({ owner: uid, name }).select('*').single();
}
