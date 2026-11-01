'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check, X, UserPlus, MessageCircle, Radio, MonitorSmartphone, Ban, Search } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { useRemote } from '@/components/Remote';
import { watchOnline } from '@/lib/realtime';
import type { Friendship, Profile } from '@/lib/types';
import { Empty, PageTitle, Spinner, Modal } from '@/components/ui';

type Device = { id: string; user_id: string; name: string };

export default function Friends() {
  const { sb, uid, ready } = useApp(); const toast = useToast(); const remote = useRemote();
  const [q, setQ] = useState(''); const [found, setFound] = useState<Profile[] | null>(null);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<Profile | null>(null);

  const data = useLoad(async () => {
    const { data: fr } = await sb.from('friendships').select('*');
    const rows = (fr as Friendship[]) ?? [];
    const ids = [...new Set(rows.flatMap((f) => [f.requester, f.addressee]).filter((i) => i !== uid))];
    const { data: ps } = ids.length ? await sb.from('profiles').select('*').in('id', ids) : { data: [] as Profile[] };
    const people = new Map((ps as Profile[]).map((p) => [p.id, p]));
    const friendIds = rows.filter((f) => f.status === 'accepted').map((f) => (f.requester === uid ? f.addressee : f.requester));
    const { data: dv } = friendIds.length ? await sb.from('devices').select('id,user_id,name').in('user_id', friendIds) : { data: [] };
    return { rows, people, devices: (dv as Device[]) ?? [] };
  }, [uid], ready && !!uid);

  const friendIds = (data.data?.rows ?? []).filter((f) => f.status === 'accepted').map((f) => (f.requester === uid ? f.addressee : f.requester));
  const key = friendIds.join(',');
  useEffect(() => { if (!friendIds.length) return; return watchOnline(sb, friendIds, setOnline); }, [key, sb]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const ch = sb.channel('friendships-live').on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, () => data.reload()).subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb]); // eslint-disable-line react-hooks/exhaustive-deps

  async function search() {
    const term = q.trim().replace(/[%,()@]/g, '');
    if (term.length < 2) return toast('Type at least 2 letters of their username.', 'error');
    const { data: ps } = await sb.from('profiles').select('*').ilike('username', `${term}%`).neq('id', uid!).limit(8);
    setFound((ps as Profile[]) ?? []);
  }
  async function request(p: Profile) {
    const { error } = await sb.from('friendships').insert({ requester: uid, addressee: p.id, status: 'pending' });
    if (error) return toast(/duplicate/.test(error.message) ? 'You already have a request with them.' : 'Couldn’t send the request.', 'error');
    toast(`Request sent to ${p.display_name}`, 'ok'); setFound(null); setQ(''); data.reload();
  }
  const respond = async (f: Friendship, status: 'accepted' | 'declined' | 'blocked') => { await sb.from('friendships').update({ status }).eq('id', f.id); data.reload(); };
  const unfriend = async (f: Friendship) => { if (confirm('Remove this friend? You’ll stop being able to chat.')) { await sb.from('friendships').delete().eq('id', f.id); data.reload(); } };
  async function startJam(p: Profile) {
    const { data: jam, error } = await sb.from('jams').insert({ host: uid, name: `${p.display_name} & you` }).select('id').single();
    if (error || !jam) return toast('Couldn’t start a jam.', 'error');
    const { data: cid } = await sb.rpc('open_conversation', { friend: p.id });
    await sb.from('messages').insert({ conversation_id: cid, sender: uid, type: 'jam', body: 'Join my jam', jam_id: jam.id });
    window.location.href = `/jam/${jam.id}`;
  }

  if (data.loading) return <Spinner />;
  const { rows, people, devices } = data.data!;
  const incoming = rows.filter((f) => f.status === 'pending' && f.addressee === uid);
  const outgoing = rows.filter((f) => f.status === 'pending' && f.requester === uid);
  const friends = rows.filter((f) => f.status === 'accepted');
  const other = (f: Friendship) => people.get(f.requester === uid ? f.addressee : f.requester);

  return (
    <div>
      <PageTitle sub="Chat, jams and sending songs only work between accepted friends.">Friends</PageTitle>
      <div className="flex gap-2 mb-2 max-w-md"><input className="field" placeholder="Find a friend by username" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} /><button className="btn btn-primary" onClick={search}><Search size={16} />Find</button></div>
      {found && (found.length === 0 ? <p className="text-sm text-dim mb-4">No one with that username. Ask your friend for the exact one.</p> :
        <ul className="card p-2 mb-4 max-w-md">{found.map((p) => <li key={p.id} className="flex items-center justify-between px-2 py-2"><span>{p.display_name} <span className="text-dim text-sm">@{p.username}</span></span><button className="btn btn-ghost" onClick={() => request(p)}><UserPlus size={15} />Add</button></li>)}</ul>)}

      {incoming.length > 0 && <section className="mt-6"><h2 className="font-semibold mb-2">Requests for you</h2>
        <ul className="space-y-2">{incoming.map((f) => { const p = other(f); return <li key={f.id} className="card flex items-center justify-between p-3"><span>{p?.display_name} <span className="text-dim text-sm">@{p?.username}</span></span>
          <span className="flex gap-1.5"><button className="btn btn-primary" onClick={() => respond(f, 'accepted')}><Check size={15} />Accept</button><button className="btn btn-ghost" onClick={() => respond(f, 'declined')}><X size={15} />Decline</button><button className="btn btn-ghost" aria-label="Block" onClick={() => respond(f, 'blocked')}><Ban size={15} /></button></span></li>; })}</ul></section>}

      <section className="mt-6"><h2 className="font-semibold mb-2">Your friends</h2>
        {friends.length === 0 ? <Empty title="No friends yet" hint="Search for a username above. Once they accept, you can chat and jam." /> :
          <ul className="space-y-2">{friends.map((f) => { const p = other(f); if (!p) return null; const devs = devices.filter((d) => d.user_id === p.id);
            return <li key={f.id} className="card p-3">
              <div className="flex items-center justify-between gap-2"><div className="min-w-0"><p className="font-medium truncate">{p.display_name}</p><p className="text-sm text-dim">@{p.username}</p></div>
                <div className="flex gap-1.5 shrink-0"><Link className="btn btn-ghost" href={`/chat/${p.id}`}><MessageCircle size={15} />Chat</Link><button className="btn btn-ghost" onClick={() => startJam(p)}><Radio size={15} />Jam</button><button className="btn btn-ghost" onClick={() => setPick(p)} disabled={!devs.some((d) => online.has(d.id))} title={devs.some((d) => online.has(d.id)) ? '' : 'No device online'}><MonitorSmartphone size={15} />Play on…</button><button className="p-2 text-dim hover:text-warn" aria-label={`Remove ${p.display_name}`} onClick={() => unfriend(f)}><X size={16} /></button></div></div>
            </li>; })}</ul>}
      </section>

      {outgoing.length > 0 && <section className="mt-6"><h2 className="font-semibold mb-2 text-dim">Waiting for them to accept</h2><ul className="space-y-1 text-sm text-dim">{outgoing.map((f) => <li key={f.id} className="flex justify-between"><span>{other(f)?.display_name}</span><button className="underline" onClick={() => unfriend(f)}>Cancel</button></li>)}</ul></section>}

      {pick && (
        <Modal title={`Play on ${pick.display_name}’s device`} onClose={() => setPick(null)}>
          <p className="text-sm text-dim mb-3">They’ll get a request to accept. The app must be open on that device.</p>
          <ul className="space-y-1">{devices.filter((d) => d.user_id === pick.id).map((d) => { const on = online.has(d.id); return (
            <li key={d.id}><button disabled={!on || remote.connecting} className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-plum2 disabled:opacity-50" onClick={async () => { await remote.connect(pick.id, pick.display_name, d.id, d.name); setPick(null); }}>
              <span>{d.name}</span><span className={`text-xs ${on ? 'text-mint' : 'text-dim'}`}>{on ? 'Online' : 'Offline'}</span></button></li>); })}</ul>
        </Modal>
      )}
    </div>
  );
}
