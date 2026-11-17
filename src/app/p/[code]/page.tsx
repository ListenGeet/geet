'use client';
import { Hero, PlayFab } from '@/components/ui';
import { use } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Copy } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { usePlayer } from '@/lib/player';
import { TRACK_COLS, type Playlist, type Track } from '@/lib/types';
import { TrackList } from '@/components/TrackList';
import { Empty, Spinner } from '@/components/ui';

export default function Shared({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const { sb, ready, uid } = useApp();
  const p = usePlayer();
  const toast = useToast();
  const router = useRouter();
  const res = useLoad(
    async () => {
      const { data: pl } = await sb
        .from('playlists')
        .select('*')
        .eq('share_code', code)
        .eq('shared', true)
        .maybeSingle();
      if (!pl) return null;
      const { data: rows } = await sb
        .from('playlist_tracks')
        .select(`position, tracks(${TRACK_COLS})`)
        .eq('playlist_id', pl.id)
        .order('position');
      return {
        pl: pl as Playlist,
        tracks: ((rows ?? []) as any[]).map((r) => r.tracks).filter((t) => t?.status === 'ready') as Track[],
      };
    },
    [code],
    ready && !!uid,
  );
  if (res.loading) return <Spinner />;
  if (!res.data)
    return <Empty title="This link isn’t active" hint="The owner may have stopped sharing it." />;
  const { pl, tracks } = res.data;
  async function copy() {
    const { data, error } = await sb
      .from('playlists')
      .insert({ owner: uid, name: `${pl.name} (copy)` })
      .select('id')
      .single();
    if (error || !data) return toast('Could not save a copy.', 'error');
    if (tracks.length)
      await sb
        .from('playlist_tracks')
        .insert(tracks.map((t, i) => ({ playlist_id: data.id, track_id: t.id, position: i })));
    toast('Saved to your playlists', 'ok');
    router.push(`/playlists/${data.id}`);
  }
  return (
    <div>
      <Hero id={pl.id}>
        <h1 className="text-3xl md:text-6xl">{pl.name}</h1>
        <p className="text-white/70 font-medium text-sm mt-2 mb-4">{tracks.length} songs · shared with you</p>
        <div className="flex items-center gap-3">
          <PlayFab onClick={() => p.play(tracks, 0)} disabled={!tracks.length} />
          <button className="btn btn-ghost" onClick={copy}>
            <Copy size={16} />
            Save a copy
          </button>
        </div>
      </Hero>
      <TrackList tracks={tracks} />
    </div>
  );
}
