'use client';
import { useEffect } from 'react';
import Link from 'next/link';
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
      {res.loading ? <Spinner /> : !res.data?.length ? <Empty title="Nothing here yet" hint="When a friend sends you a song, it shows up here." action={<Link className="btn btn-primary" href="/friends">Find friends</Link>} /> :
        <ul className="space-y-1">{res.data.map((r) => (
          <li key={r.id} className={`min-h-16 rounded-lg p-2 flex items-center gap-3 hover:bg-white/[.07] ${r.seen ? 'opacity-70' : ''}`}>
            {r.track ? <Cover id={r.track.id} has={!!r.track.cover_path} size={52} /> : null}
            <div className="min-w-0 flex-1"><p className="font-bold truncate">{!r.seen && <span className="inline-block size-2 rounded-full bg-accent mr-2 align-middle" role="img" aria-label="Unread" />}{r.track?.title ?? 'Track removed'}</p><p className="text-sm text-dim truncate">From {r.from?.display_name ?? 'a friend'} · {timeAgo(r.created_at)}</p>{r.note && <p className="text-sm mt-0.5">“{r.note}”</p>}</div>
            {r.track && <button aria-label={`Play ${r.track.title}`} className="grid place-items-center size-12 shrink-0 rounded-full bg-accent text-black hover:scale-105 hover:bg-accent2 transition" onClick={() => { p.play([r.track!], 0); if (!r.seen) markSeen(r.id); }}><Play size={20} fill="currentColor" className="ml-0.5" /></button>}
          </li>))}</ul>}
    </div>
  );
}
