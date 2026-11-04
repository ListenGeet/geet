'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Check, X, UserPlus, MessageCircle, Radio, MonitorSmartphone, Ban, Search, MoreVertical, Inbox as InboxIcon, UserMinus } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { invalidate } from '@/lib/query';
import { useLoad } from '@/lib/hooks';
import { useRemote } from '@/components/Remote';
import { watchOnline } from '@/lib/realtime';
import type { Friendship, Profile } from '@/lib/types';
import { Avatar, Empty, PageTitle, Spinner, Modal, useConfirm } from '@/components/ui';

type Device = { id: string; user_id: string; name: string };

export default function Friends() {
  const { sb, uid, ready } = useApp(); const toast = useToast(); const remote = useRemote(); const confirm = useConfirm();
  const [q, setQ] = useState(''); const [found, setFound] = useState<Profile[] | null>(null);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<Profile | null>(null);
  const [menu, setMenu] = useState<{ friendship: Friendship; person: Profile } | null>(null);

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
    const { data: ps, error } = await sb.from('profiles').select('*').ilike('username', `${term}%`).neq('id', uid!).limit(8);
    if (error) {
      setFound(null);
      return toast(`Username search failed: ${error.message}`, 'error');
    }
    setFound((ps as Profile[]) ?? []);
  }
  // Search as you type (after a short pause); the Find button / Enter still work and explain short input.
  useEffect(() => {
    const term = q.trim().replace(/[%,()@]/g, '');
    if (term.length < 2) { setFound(null); return; }
    const t = setTimeout(async () => {
      const { data: ps, error } = await sb.from('profiles').select('*').ilike('username', `${term}%`).neq('id', uid!).limit(8);
      if (!error) setFound((ps as Profile[]) ?? []);
    }, 350);
    return () => clearTimeout(t);
  }, [q, sb, uid]);
  async function request(p: Profile) {
    const { error } = await sb.from('friendships').insert({ requester: uid, addressee: p.id, status: 'pending' });
    if (error) return toast(/duplicate/.test(error.message) ? 'You already have a request with them.' : 'Couldn’t send the request.', 'error');
    toast(`Request sent to ${p.display_name}`, 'ok'); setFound(null); setQ(''); data.reload();
  }
  const respond = async (f: Friendship, status: 'accepted' | 'declined' | 'blocked') => { await sb.from('friendships').update({ status }).eq('id', f.id); invalidate('friends:'); data.reload(); };
  const unfriend = async (f: Friendship) => { if (await confirm({ title: 'Remove this friend?', body: 'You’ll stop being able to chat, jam or send songs to each other.', confirmLabel: 'Remove', danger: true })) { await sb.from('friendships').delete().eq('id', f.id); invalidate('friends:'); data.reload(); } };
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
  const isFriendOnline = (f: Friendship) => { const pid = f.requester === uid ? f.addressee : f.requester; return devices.some((d) => d.user_id === pid && online.has(d.id)); };
  const friends = rows.filter((f) => f.status === 'accepted').sort((a, b) => Number(isFriendOnline(b)) - Number(isFriendOnline(a)));
  const other = (f: Friendship) => people.get(f.requester === uid ? f.addressee : f.requester);

  return (
    <div>
      <PageTitle sub="Chat, jams and sending songs only work between accepted friends.">Friends</PageTitle>
      <Link href="/inbox" className="btn btn-ghost mb-5"><InboxIcon size={15} />Songs sent to you</Link>
      <div className="flex gap-2 mb-2 max-w-md"><input className="field !rounded-full !px-5" placeholder="Find a friend by username" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()} /><button className="btn btn-primary" onClick={search}><Search size={16} />Find</button></div>
      {found && (found.length === 0 ? <p className="text-sm text-dim mb-4">No one with that username. Ask your friend for the exact one.</p> :
        <ul className="rounded-lg bg-plum2/70 p-2 mb-4 max-w-md">{found.map((p) => <li key={p.id} className="flex items-center gap-3 px-2 py-2"><Avatar src={p.avatar_url} name={p.display_name} size={40} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.display_name}</span><span className="block truncate text-dim text-sm">@{p.username}</span></span><button className="btn btn-ghost shrink-0" onClick={() => request(p)}><UserPlus size={15} />Add</button></li>)}</ul>)}

      {incoming.length > 0 && <section className="mt-6"><h2 className="text-xl font-bold mb-3 inline-flex items-center gap-2">Requests for you<span className="grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-accent text-black text-xs font-bold">{incoming.length}</span></h2>
        <ul className="space-y-2">{incoming.map((f) => { const p = other(f); return <li key={f.id} className="rounded-lg bg-plum2/70 p-3">
          <div className="flex items-center gap-3"><Avatar src={p?.avatar_url} name={p?.display_name ?? '?'} size={44} /><div className="min-w-0 flex-1"><p className="font-medium truncate">{p?.display_name}</p><p className="text-sm text-dim truncate">@{p?.username}</p></div></div>
          <div className="flex gap-1.5 mt-3"><button className="btn btn-primary flex-1" onClick={() => respond(f, 'accepted')}><Check size={15} />Accept</button><button className="btn btn-ghost flex-1" onClick={() => respond(f, 'declined')}><X size={15} />Decline</button><button className="btn btn-ghost" aria-label="Block" onClick={() => respond(f, 'blocked')}><Ban size={15} /></button></div>
        </li>; })}</ul></section>}

      <section className="mt-6"><h2 className="text-xl font-bold mb-3">Your friends{friends.length > 0 && <span className="text-dim font-normal text-sm"> · {friends.filter(isFriendOnline).length} online</span>}</h2>
        {friends.length === 0 ? <Empty title="No friends yet" hint="Search for a username above. Once they accept, you can chat and jam." /> :
          <ul className="space-y-0.5">{friends.map((f) => { const p = other(f); if (!p) return null; const isOn = devices.some((d) => d.user_id === p.id && online.has(d.id));
            // Like a messaging inbox: picture on the left, name beside it, tap to chat. Jam, Play on… and Remove live in their own menu.
            return <li key={f.id} className="flex items-center gap-1 pr-1">
              <Link href={`/chat/${p.id}`} className="flex items-center gap-3.5 min-w-0 flex-1 px-2 min-h-16 rounded-lg hover:bg-white/[.07]" aria-label={`Chat with ${p.display_name}`}>
                <span className="relative shrink-0"><Avatar src={p.avatar_url} name={p.display_name} size={52} />{isOn && <span className="absolute bottom-0 right-0 size-3.5 rounded-full bg-mint ring-2 ring-[#181818]" title="Online" />}</span>
                <span className="min-w-0"><span className="block truncate font-semibold text-[15px]">{p.display_name}</span><span className="block truncate text-sm text-dim">@{p.username}{isOn ? ' · Active now' : ''}</span></span>
              </Link>
              <button className="grid place-items-center size-12 shrink-0 rounded-full text-dim hover:text-mist hover:bg-white/10" aria-label={`More options for ${p.display_name}`} onClick={() => setMenu({ friendship: f, person: p })}><MoreVertical size={20} /></button>
            </li>; })}</ul>}
      </section>

      {outgoing.length > 0 && <section className="mt-6"><h2 className="text-xl font-bold mb-3 text-dim">Waiting for them to accept</h2><ul className="space-y-1 text-sm text-dim">{outgoing.map((f) => <li key={f.id} className="flex items-center gap-2.5"><Avatar src={other(f)?.avatar_url} name={other(f)?.display_name ?? '?'} size={28} /><span className="flex-1 truncate">{other(f)?.display_name}</span><button className="underline" onClick={() => unfriend(f)}>Cancel</button></li>)}</ul></section>}

      {menu && (() => { const { friendship, person } = menu; const devs = devices.filter((d) => d.user_id === person.id); const canRemote = devs.some((d) => online.has(d.id));
        const row = 'w-full flex items-center gap-3 rounded-lg px-3 py-3.5 text-left text-[15px] hover:bg-white/[.06] disabled:opacity-45 disabled:hover:bg-transparent';
        return (
          <Modal title={person.display_name} onClose={() => setMenu(null)}>
            <div className="flex items-center gap-3 mb-3"><Avatar src={person.avatar_url} name={person.display_name} size={48} /><p className="text-sm text-dim">@{person.username}</p></div>
            <ul className="space-y-0.5">
              <li><Link href={`/chat/${person.id}`} className={row} onClick={() => setMenu(null)}><MessageCircle size={19} />Chat</Link></li>
              <li><button className={row} onClick={() => { setMenu(null); startJam(person); }}><Radio size={19} />Start a jam</button></li>
              <li><button className={row} disabled={!canRemote} onClick={() => { setMenu(null); setPick(person); }}><MonitorSmartphone size={19} /><span className="flex-1">Play on another device</span>{!canRemote && <span className="text-xs text-dim">No device online</span>}</button></li>
              <li><button className={`${row} text-warn`} onClick={() => { setMenu(null); unfriend(friendship); }}><UserMinus size={19} />Remove friend</button></li>
            </ul>
          </Modal>
        ); })()}

      {pick && (
        <Modal title={`Play on ${pick.display_name}’s device`} onClose={() => setPick(null)}>
          <p className="text-sm text-dim mb-3">They’ll get a request to accept. The app must be open on that device.</p>
          <ul className="space-y-1">{devices.filter((d) => d.user_id === pick.id).map((d) => { const on = online.has(d.id); return (
            <li key={d.id}><button disabled={!on || remote.connecting} className="w-full flex items-center justify-between px-3 min-h-12 rounded-lg hover:bg-white/10 disabled:opacity-50" onClick={async () => { await remote.connect(pick.id, pick.display_name, d.id, d.name); setPick(null); }}>
              <span>{d.name}</span><span className={`text-xs ${on ? 'text-mint' : 'text-dim'}`}>{on ? 'Online' : 'Offline'}</span></button></li>); })}</ul>
        </Modal>
      )}
    </div>
  );
}
