'use client';
import { useEffect } from 'react';
import { Play } from 'lucide-react';
import { useApp } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { usePlayer } from '@/lib/player';
import { TRACK_COLS, type Profile, type Track } from '@/lib/types';
import { Cover, Empty, PageTitle, Spinner } from '@/components/ui';
import { timeAgo } from '@/lib/format';

type Row = { id: string; sender: string; note: string; seen: boolean; created_at: string; track: Track | null; from?: Profile };

export default function Inbox() {
  const { sb, uid, ready } = useApp(); const p = usePlayer();
  const res = useLoad(async () => {
    const { data } = await sb.from('suggestions').select(`id,sender,note,seen,created_at, track:tracks(${TRACK_COLS})`).eq('recipient', uid!).order('created_at', { ascending: false }).limit(50);
    const rows = ((data ?? []) as any[]) as Row[];
    const ids = [...new Set(rows.map((r) => r.sender))];
    const { data: ps } = ids.length ? await sb.from('profiles').select('*').in('id', ids) : { data: [] };
    const map = new Map(((ps as Profile[]) ?? []).map((x) => [x.id, x]));
    return rows.map((r) => ({ ...r, from: map.get(r.sender) }));
  }, [uid], ready && !!uid);
  useEffect(() => {
    const ch = sb.channel('inbox-live').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'suggestions' }, () => res.reload()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb]); // eslint-disable-line react-hooks/exhaustive-deps
  const markSeen = (id: string) => sb.from('suggestions').update({ seen: true }).eq('id', id).then(() => res.reload());
  return (
    <div>
      <PageTitle sub="Songs your friends sent you.">Inbox</PageTitle>
      {res.loading ? <Spinner /> : !res.data?.length ? <Empty title="Nothing here yet" hint="When a friend sends you a song, it shows up here." /> :
        <ul className="space-y-2">{res.data.map((r) => (
          <li key={r.id} className={`card p-3 flex items-center gap-3 ${r.seen ? 'opacity-70' : ''}`}>
            {r.track ? <Cover id={r.track.id} has={!!r.track.cover_path} size={52} /> : null}
            <div className="min-w-0 flex-1"><p className="font-medium truncate">{r.track?.title ?? 'Track removed'}</p><p className="text-sm text-dim truncate">From {r.from?.display_name ?? 'a friend'} · {timeAgo(r.created_at)}</p>{r.note && <p className="text-sm mt-0.5">“{r.note}”</p>}</div>
            {r.track && <button className="btn btn-primary" onClick={() => { p.play([r.track!], 0); if (!r.seen) markSeen(r.id); }}><Play size={15} fill="currentColor" />Play</button>}
          </li>))}</ul>}
    </div>
  );
}
