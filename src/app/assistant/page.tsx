'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, RotateCcw } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { api } from '@/lib/format';
import { TRACK_COLS, type Track } from '@/lib/types';
import { TrackList } from '@/components/TrackList';
import { Empty, PageTitle } from '@/components/ui';
import { SignInButton } from '@clerk/nextjs';
import { errMsg } from '@/lib/errors';

type Msg = {
  role: 'user' | 'assistant';
  content: string;
  tracks?: Track[];
  playlist?: { id: string; name: string; count?: number } | null;
};
const IDEAS = [
  'Make a playlist for a road trip',
  'Recommend something upbeat',
  'Add my recent songs to a new playlist',
  'Play my favourites',
];

export default function Assistant() {
  const { signedIn, sb } = useApp();
  const toast = useToast();
  const p = usePlayer();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [msgs.length, busy]);

  async function ask(q: string) {
    const content = q.trim();
    if (!content || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content }];
    setMsgs(next);
    setText('');
    setBusy(true);
    try {
      const r = await api<{
        reply: string;
        tracks: Track[];
        playlist: Msg['playlist'];
        play: string[] | null;
      }>('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next.slice(-12).map(({ role, content }) => ({ role, content })) }),
      });
      setMsgs([...next, { role: 'assistant', content: r.reply, tracks: r.tracks, playlist: r.playlist }]);
      if (r.play?.length) {
        // the assistant was asked to play something: look the songs up and start the first one
        const { data } = await sb.from('tracks').select(TRACK_COLS).in('id', r.play).eq('status', 'ready');
        const byId = new Map(((data as Track[]) ?? []).map((t) => [t.id, t]));
        const list = r.play.map((id) => byId.get(id)).filter((t): t is Track => !!t);
        if (list.length) {
          p.play(list, 0);
          p.openPlayer();
        }
      }
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
      setMsgs(next);
    }
    setBusy(false);
  }
  if (!signedIn)
    return (
      <Empty
        title="Meet your music assistant"
        hint="Sign in to build playlists, get recommendations and play songs just by asking."
        action={
          <SignInButton mode="modal">
            <button className="btn btn-primary">Sign in</button>
          </SignInButton>
        }
      />
    );
  return (
    <div className="max-w-2xl">
      <PageTitle sub="Builds playlists, favourites songs, plays music and recommends songs from the Geet catalogue.">
        Assistant
      </PageTitle>
      {msgs.length > 0 && (
        <button className="btn btn-ghost mb-4" onClick={() => setMsgs([])} disabled={busy}>
          <RotateCcw size={14} />
          New chat
        </button>
      )}
      {msgs.length === 0 && (
        <div className="flex flex-wrap gap-2 mb-6">
          {IDEAS.map((i) => (
            <button key={i} className="btn btn-ghost" onClick={() => ask(i)}>
              <Sparkles size={14} />
              {i}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-4 mb-4" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
            <div
              className={
                m.role === 'user'
                  ? 'max-w-[85%] bg-accent text-black rounded-2xl rounded-br-md px-4 py-2.5'
                  : 'w-full'
              }
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.playlist && (
                <Link
                  href={`/playlists/${m.playlist.id}`}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full min-h-12 bg-accent px-6 text-sm font-bold text-black hover:bg-accent2"
                >
                  Open “{m.playlist.name}”
                </Link>
              )}
              {!!m.tracks?.length && (
                <div className="mt-3">
                  <TrackList tracks={m.tracks} />
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex items-center gap-1.5 py-1" role="status" aria-label="Assistant is thinking">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-2 rounded-full bg-accent/80 animate-bounce motion-reduce:animate-none"
                style={{ animationDelay: `${i * 140}ms` }}
              />
            ))}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="sticky bottom-44 md:bottom-32 flex items-center gap-2 bg-[#121212]/95 py-2">
        <input
          className="field !rounded-full !px-5"
          placeholder="Ask for a playlist or a recommendation"
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && ask(text)}
          enterKeyHint="send"
          aria-label="Message the assistant"
        />
        <button
          className="grid place-items-center size-12 shrink-0 rounded-full bg-accent text-black hover:bg-accent2 disabled:opacity-45"
          disabled={busy || !text.trim()}
          onClick={() => ask(text)}
          aria-label="Send"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
