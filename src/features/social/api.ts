import type { SupabaseClient } from '@supabase/supabase-js';
import type { Friendship, Profile } from '@/lib/types';

export async function acceptedFriends(sb: SupabaseClient, uid: string): Promise<Profile[]> {
  const { data } = await sb.from('friendships').select('*').eq('status', 'accepted');
  const ids = ((data as Friendship[] | null) ?? []).map((friendship) =>
    friendship.requester === uid ? friendship.addressee : friendship.requester,
  );
  if (!ids.length) return [];
  const { data: profiles } = await sb.from('profiles').select('*').in('id', ids);
  return (profiles as Profile[] | null) ?? [];
}

export function sendSuggestion(
  sb: SupabaseClient,
  sender: string | null,
  recipient: string,
  trackId: string,
  note: string,
) {
  return sb.from('suggestions').insert({ sender, recipient, track_id: trackId, note });
}
