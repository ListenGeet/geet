'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, ListMusic } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { api } from '@/lib/format';
import type { Track } from '@/lib/types';
import { TrackList } from '@/components/TrackList';
import { PageTitle } from '@/components/ui';

type Msg = { role: 'user' | 'assistant'; content: string; tracks?: Track[]; playlist?: { id: string; name: string } | null };
const IDEAS = ['Make a playlist for a road trip', 'Recommend something upbeat', 'Find songs by my favourite artist', 'Build a calm evening playlist'];

export default function Assistant() {
  const { signedIn } = useApp(); const toast = useToast(); const p = usePlayer();
  const [msgs, setMsgs] = useState<Msg[]>([]); const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [msgs.length, busy]);

  async function ask(q: string) {
    const content = q.trim(); if (!content || busy) return;
    const next: Msg[] = [...msgs, { role: 'user', content }]; setMsgs(next); setText(''); setBusy(true);
    try {
      const r = await api<{ reply: string; tracks: Track[]; playlist: Msg['playlist'] }>('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: next.slice(-12).map(({ role, content }) => ({ role, content })) }) });
      setMsgs([...next, { role: 'assistant', content: r.reply, tracks: r.tracks, playlist: r.playlist }]);
    } catch (e: any) { toast(e.message, 'error'); setMsgs(next); }
    setBusy(false);
  }
  if (!signedIn) return <p className="text-dim">Sign in to use the assistant.</p>;
  return (
    <div className="max-w-2xl">
      <PageTitle sub="Searches the Listengeet catalog, builds playlists and recommends songs. It only knows songs uploaded here.">Assistant</PageTitle>
      {msgs.length === 0 && <div className="flex flex-wrap gap-2 mb-6">{IDEAS.map((i) => <button key={i} className="btn btn-ghost" onClick={() => ask(i)}><Sparkles size={14} />{i}</button>)}</div>}
      <div className="space-y-4 mb-4" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : ''}>
            <div className={m.role === 'user' ? 'max-w-[85%] bg-gold text-ink rounded-2xl rounded-br-md px-4 py-2.5' : 'w-full'}>
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.playlist && <Link href={`/playlists/${m.playlist.id}`} className="btn btn-primary mt-3"><ListMusic size={16} />Open “{m.playlist.name}”</Link>}
              {!!m.tracks?.length && <div className="mt-3"><TrackList tracks={m.tracks} /></div>}
            </div>
          </div>))}
        {busy && <p className="text-sm text-dim">Thinking…</p>}
        <div ref={end} />
      </div>
      <div className="sticky bottom-44 md:bottom-32 flex gap-2 bg-ink/90 backdrop-blur py-2">
        <input className="field py-3" placeholder="Ask for a playlist or a recommendation" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask(text)} aria-label="Message the assistant" />
        <button className="btn btn-primary px-4" disabled={busy || !text.trim()} onClick={() => ask(text)} aria-label="Send"><Send size={18} /></button>
      </div>
    </div>
  );
}
