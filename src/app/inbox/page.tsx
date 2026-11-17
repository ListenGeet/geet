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

type Row = {
  id: string;
  sender: string;
  note: string;
  seen: boolean;
  created_at: string;
  track: Track | null;
  from?: Profile;
};

function InboxRow({ row, onPlay }: { row: Row; onPlay: (row: Row) => void }) {
  const { track, from, note, seen, created_at } = row;
  const title = track?.title ?? 'Track removed';

  return (
    <li
      className={`min-h-16 rounded-lg p-2 flex items-center gap-3 transition-colors hover:bg-white/[.07] ${
        seen ? 'opacity-70' : 'bg-white/[.04]'
      }`}
    >
      {track ? (
        <Cover id={track.id} has={!!track.cover_path} size={52} />
      ) : (
        <div className="size-[52px] shrink-0 rounded-md bg-white/10" aria-hidden />
      )}

      <div className="min-w-0 flex-1">
        <p className={`truncate ${seen ? 'font-semibold' : 'font-bold'}`}>
          {!seen && (
            <span
              className="inline-block size-2 rounded-full bg-accent mr-2 align-middle"
              role="img"
              aria-label="Unread"
            />
          )}
          {title}
        </p>
        <p className="text-sm text-dim truncate">
          From {from?.display_name ?? 'a friend'} · {timeAgo(created_at)}
        </p>
        {note && <p className="text-sm mt-0.5 line-clamp-2">“{note}”</p>}
      </div>

      {track && (
        <button
          aria-label={`Play ${track.title}`}
          className="grid place-items-center size-12 shrink-0 rounded-full bg-accent text-black hover:scale-105 hover:bg-accent2 active:scale-95 transition"
          onClick={() => onPlay(row)}
        >
          <Play size={20} fill="currentColor" className="ml-0.5" />
        </button>
      )}
    </li>
  );
}

export default function Inbox() {
  const { sb, uid, ready } = useApp();
  const p = usePlayer();

  const res = useLoad(
    async () => {
      const { data } = await sb
        .from('suggestions')
        .select(`id,sender,note,seen,created_at, track:tracks(${TRACK_COLS})`)
        .eq('recipient', uid!)
        .order('created_at', { ascending: false })
        .limit(50);

      const rows = (data ?? []) as any[] as Row[];
      const senderIds = [...new Set(rows.map((r) => r.sender))];
      const { data: profiles } = senderIds.length
        ? await sb.from('profiles').select('*').in('id', senderIds)
        : { data: [] };
      const byId = new Map(((profiles as Profile[]) ?? []).map((x) => [x.id, x]));

      return rows.map((r) => ({ ...r, from: byId.get(r.sender) }));
    },
    [uid],
    ready && !!uid,
  );

  // Live updates: only for suggestions sent to this user.
  useEffect(() => {
    if (!ready || !uid) return;
    const channel = sb
      .channel(`inbox-live-${uid}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'suggestions', filter: `recipient=eq.${uid}` },
        () => res.reload(),
      )
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }, [sb, uid, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const markSeen = (id: string) =>
    sb
      .from('suggestions')
      .update({ seen: true })
      .eq('id', id)
      .then(() => res.reload());

  const markAllSeen = () =>
    sb
      .from('suggestions')
      .update({ seen: true })
      .eq('recipient', uid!)
      .eq('seen', false)
      .then(() => res.reload());

  const play = (row: Row) => {
    if (!row.track) return;
    p.play([row.track], 0);
    if (!row.seen) markSeen(row.id);
  };

  const rows = res.data ?? [];
  const unread = rows.filter((r) => !r.seen).length;
  const sub = unread ? `${unread} new · Songs your friends sent you.` : 'Songs your friends sent you.';

  return (
    <div>
      <PageTitle sub={sub}>Inbox</PageTitle>

      {res.loading ? (
        <Spinner />
      ) : !rows.length ? (
        <Empty
          title="Nothing here yet"
          hint="When a friend sends you a song, it shows up here."
          action={
            <Link className="btn btn-primary" href="/friends">
              Find friends
            </Link>
          }
        />
      ) : (
        <>
          {unread > 0 && (
            <div className="flex justify-end mb-2">
              <button className="btn btn-ghost" onClick={markAllSeen}>
                Mark all as read
              </button>
            </div>
          )}
          <ul className="space-y-1">
            {rows.map((r) => (
              <InboxRow key={r.id} row={r} onPlay={play} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
