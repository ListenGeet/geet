import type { SupabaseClient } from '@supabase/supabase-js';
import type { Playlist } from '@/lib/types';

export async function clearHistory(sb: SupabaseClient, uid: string) {
  return sb.from('play_history').delete().eq('user_id', uid);
}

export async function createPlaylist(sb: SupabaseClient, uid: string | null, name: string) {
  return sb.from('playlists').insert({ owner: uid, name }).select('*').single();
}

export async function listPlaylists(sb: SupabaseClient, uid: string): Promise<Playlist[]> {
  const { data } = await sb
    .from('playlists')
    .select('*')
    .eq('owner', uid)
    .order('created_at', { ascending: false });
  return (data as Playlist[] | null) ?? [];
}

export async function addTrackToPlaylist(sb: SupabaseClient, playlistId: string, trackId: string) {
  const { count } = await sb
    .from('playlist_tracks')
    .select('track_id', { count: 'exact', head: true })
    .eq('playlist_id', playlistId);
  return sb
    .from('playlist_tracks')
    .upsert({ playlist_id: playlistId, track_id: trackId, position: count ?? 0 });
}
