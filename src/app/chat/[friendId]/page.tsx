'use client';
import Link from 'next/link';
import { use, useEffect, useRef, useState } from 'react';
import { Send, Music2, Radio, Play, ChevronLeft } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { TRACK_COLS, type Message, type Profile, type Track } from '@/lib/types';
import { Avatar, Cover, Spinner } from '@/components/ui';
import { TrackPicker } from '@/components/TrackPicker';
import { timeAgo } from '@/lib/format';

export default function Chat({ params }: { params: Promise<{ friendId: string }> }) {
  const { friendId } = use(params);
  const { sb, uid, ready } = useApp(); const toast = useToast(); const player = usePlayer();
  const [friend, setFriend] = useState<Profile | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [tracks, setTracks] = useState<Record<string, Track>>({});
  const [text, setText] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const loadTracks = async (ms: Message[]) => {
    const need = ms.map((m) => m.track_id).filter((i): i is string => !!i && !tracks[i]);
    if (!need.length) return;
    const { data } = await sb.from('tracks').select(TRACK_COLS).in('id', need);
    setTracks((t) => ({ ...t, ...Object.fromEntries(((data as Track[]) ?? []).map((x) => [x.id, x])) }));
  };

  useEffect(() => {
    if (!ready || !uid) return;
    let ch: ReturnType<typeof sb.channel> | null = null; let off = false;
    (async () => {
      const { data: p } = await sb.from('profiles').select('*').eq('id', friendId).maybeSingle(); setFriend(p as Profile);
      const { data: id, error } = await sb.rpc('open_conversation', { friend: friendId });
      if (error || !id) return setErr('You can only chat with accepted friends.');
      if (off) return; setCid(id as string);
      const { data: ms } = await sb.from('messages').select('*').eq('conversation_id', id).order('created_at').limit(200);
      setMsgs((ms as Message[]) ?? []); loadTracks((ms as Message[]) ?? []);
      await sb.rpc('mark_conversation_read', { p_conversation: id });
      ch = sb.channel(`chat:${id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, (payload) => {
        const m = payload.new as Message; setMsgs((x) => (x.some((y) => y.id === m.id) ? x : [...x, m])); loadTracks([m]);
        if (m.sender !== uid) void sb.rpc('mark_conversation_read', { p_conversation: id });
      }).subscribe();
    })();
    return () => { off = true; if (ch) sb.removeChannel(ch); };
  }, [ready, uid, friendId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs.length]);

  async function send(m: Partial<Message>): Promise<boolean> {
    if (!cid) return false;
    const { data, error } = await sb.from('messages').insert({ conversation_id: cid, sender: uid, ...m }).select('*').single();
    if (error) { toast('Message not sent. You can only message accepted friends.', 'error'); return false; }
    // Show it straight away; the realtime event for the same id is ignored as a duplicate.
    if (data) setMsgs((x) => (x.some((y) => y.id === (data as Message).id) ? x : [...x, data as Message]));
    return true;
  }
  async function sendText() {
    const b = text.trim(); if (!b) return; setText('');
    if (!(await send({ type: 'text', body: b.slice(0, 2000) }))) setText(b); // give the draft back if it failed
  }
  async function shareJam() {
    const { data: jam, error } = await sb.from('jams').insert({ host: uid, name: `Jam with ${friend?.display_name ?? 'friend'}` }).select('id').single();
    if (error || !jam) return toast('Couldn’t start a jam.', 'error');
    await send({ type: 'jam', body: 'Join my jam', jam_id: jam.id }); window.location.href = `/jam/${jam.id}`;
  }

  if (err) return <p className="text-sm text-dim">{err} <Link className="underline" href="/friends">Go to Friends</Link></p>;
  if (!cid) return <Spinner />;
  return (
    <div className="flex flex-col h-[var(--chat-height)] md:h-[var(--chat-height-md)]">
      <header className="flex items-center gap-3 mb-3"><Link href="/friends" aria-label="Back to friends" className="grid place-items-center size-12 -ml-2 rounded-full text-dim hover:text-mist hover:bg-white/10 shrink-0"><ChevronLeft size={22} /></Link><Avatar src={friend?.avatar_url} name={friend?.display_name ?? '?'} size={44} /><div className="min-w-0"><h1 className="text-xl font-bold truncate">{friend?.display_name ?? 'Chat'}</h1><p className="text-dim text-sm truncate">@{friend?.username}</p></div></header>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1" aria-live="polite">
        {msgs.length === 0 && <p className="text-sm text-dim text-center mt-10">Say hi, or share a song.</p>}
        {msgs.map((m) => { const mine = m.sender === uid; const t = m.track_id ? tracks[m.track_id] : null; return (
          <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[15px] ${mine ? 'bg-accent text-black rounded-br-md' : 'bg-plum2 rounded-bl-md'}`}>
              {m.type === 'text' && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
              {m.type === 'track' && (t ? <button className="flex items-center gap-2 min-h-12 text-left" onClick={() => player.play([t], 0)}><Cover id={t.id} has={!!t.cover_path} size={40} /><span className="min-w-0"><span className="block truncate font-medium">{t.title}</span><span className={`block truncate text-xs ${mine ? 'text-ink/70' : 'text-dim'}`}>{t.artist}</span></span><Play size={16} fill="currentColor" /></button> : <p className="italic opacity-70">Track unavailable</p>)}
              {m.type === 'jam' && <Link href={`/jam/${m.jam_id}`} className="flex items-center gap-2 font-medium"><Radio size={16} />{m.body}</Link>}
              <p className={`text-[10px] mt-1 ${mine ? 'text-black/60' : 'text-dim'}`}>{timeAgo(m.created_at)}</p>
            </div></div>); })}
        <div ref={end} />
      </div>
      <div className="flex items-center gap-2 pt-3">
        <button className="grid place-items-center size-12 shrink-0 rounded-full bg-plum2 hover:bg-[#2f2f2f]" aria-label="Share a song" onClick={() => setPicker(true)}><Music2 size={18} /></button>
        <button className="grid place-items-center size-12 shrink-0 rounded-full bg-plum2 hover:bg-[#2f2f2f]" aria-label="Start a jam" onClick={shareJam}><Radio size={18} /></button>
        <input className="field !rounded-full !px-5" placeholder="Message" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && sendText()} enterKeyHint="send" aria-label="Message" />
        <button className="grid place-items-center size-12 shrink-0 rounded-full bg-accent text-black hover:bg-accent2 disabled:opacity-45" aria-label="Send" disabled={!text.trim()} onClick={sendText}><Send size={18} /></button>
      </div>
      {picker && <TrackPicker onClose={() => setPicker(false)} onPick={async (t) => { setPicker(false); await send({ type: 'track', body: t.title, track_id: t.id }); }} />}
    </div>
  );
}
