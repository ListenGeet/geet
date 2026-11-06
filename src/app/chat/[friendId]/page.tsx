'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  X,
  UserPlus,
  MessageCircle,
  Radio,
  MonitorSmartphone,
  Ban,
  Search,
  MoreVertical,
  Inbox as InboxIcon,
  UserMinus,
} from 'lucide-react';
import { timeAgo } from '@/lib/format';
import { useApp, useToast } from '@/lib/app';
import { invalidate, useQuery } from '@/lib/query';
import { useRemote } from '@/components/Remote';
import { watchOnline } from '@/lib/realtime';
import type { Friendship, Profile } from '@/lib/types';
import { Avatar, Empty, Spinner, Modal, useConfirm } from '@/components/ui';

type Device = { id: string; user_id: string; name: string };
type ConversationSummary = {
  friend_id: string;
  conversation_id: string;
  last_sender: string | null;
  last_type: 'text' | 'track' | 'jam' | null;
  last_body: string | null;
  last_created_at: string | null;
  unread_count: number;
};

export default function Friends() {
  const { sb, uid, me, ready } = useApp();
  const toast = useToast();
  const remote = useRemote();
  const confirm = useConfirm();
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Profile[] | null>(null);
  const [online, setOnline] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<Profile | null>(null);
  const [menu, setMenu] = useState<{ friendship: Friendship; person: Profile } | null>(null);
  const [section, setSection] = useState<'messages' | 'requests'>('messages');

  const friendsCacheKey = uid ? `friendlist:${uid}` : null;
  const data = useQuery(
    friendsCacheKey,
    async () => {
      const [{ data: fr, error: friendError }, { data: summaries, error: summaryError }] = await Promise.all([
        sb.from('friendships').select('*'),
        sb.rpc('friend_message_summaries'),
      ]);
      if (friendError) throw new Error(friendError.message);
      if (summaryError) throw new Error(summaryError.message);
      const rows = (fr as Friendship[]) ?? [];
      const ids = [...new Set(rows.flatMap((f) => [f.requester, f.addressee]).filter((i) => i !== uid))];
      const { data: ps } = ids.length
        ? await sb.from('profiles').select('*').in('id', ids)
        : { data: [] as Profile[] };
      const people = new Map((ps as Profile[]).map((p) => [p.id, p]));
      const friendIds = rows
        .filter((f) => f.status === 'accepted')
        .map((f) => (f.requester === uid ? f.addressee : f.requester));
      const { data: dv } = friendIds.length
        ? await sb.from('devices').select('id,user_id,name').in('user_id', friendIds)
        : { data: [] };
      return {
        rows,
        people,
        devices: (dv as Device[]) ?? [],
        summaries: (summaries as ConversationSummary[]) ?? [],
      };
    },
    { enabled: ready && !!uid, staleMs: Infinity },
  );

  const friendIds = (data.data?.rows ?? [])
    .filter((f) => f.status === 'accepted')
    .map((f) => (f.requester === uid ? f.addressee : f.requester));
  const key = friendIds.join(',');
  useEffect(() => {
    if (!friendIds.length) return;
    return watchOnline(sb, friendIds, setOnline);
  }, [key, sb]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!uid) return;
    const ch = sb
      .channel(`friendlist-live:${uid}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friendships' },
        ({ eventType, new: row, old }) => {
          if (eventType === 'DELETE') {
            invalidate(`friendlist:${uid}`);
            return;
          }
          const changed = { ...(old as Partial<Friendship>), ...(row as Partial<Friendship>) };
          if (changed.requester === uid || changed.addressee === uid) invalidate(`friendlist:${uid}`);
        },
      )
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, ({ new: row }) => {
        const sender = (row as { sender?: string }).sender;
        if (sender === uid) invalidate(`chat:${uid}:`);
        if (sender === uid || friendIds.includes(sender ?? '')) invalidate(`friendlist:${uid}`);
        if (sender && friendIds.includes(sender)) invalidate(`chat:${uid}:${sender}`);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'devices' }, ({ new: row }) => {
        const owner = (row as { user_id?: string }).user_id;
        if (friendIds.includes(owner ?? '')) invalidate(`friendlist:${uid}`);
      })
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [sb, uid, key]); // eslint-disable-line react-hooks/exhaustive-deps

  async function search() {
    const term = q.trim().replace(/[%,()@]/g, '');
    if (term.length < 2) return toast('Type at least 2 letters of their username.', 'error');
    const { data: ps, error } = await sb
      .from('profiles')
      .select('*')
      .ilike('username', `${term}%`)
      .neq('id', uid!)
      .limit(8);
    if (error) {
      setFound(null);
      return toast(`Username search failed: ${error.message}`, 'error');
    }
    setFound((ps as Profile[]) ?? []);
  }
  // Search as you type (after a short pause); the Find button / Enter still work and explain short input.
  useEffect(() => {
    const term = q.trim().replace(/[%,()@]/g, '');
    if (term.length < 2) {
      setFound(null);
      return;
    }
    const t = setTimeout(async () => {
      const { data: ps, error } = await sb
        .from('profiles')
        .select('*')
        .ilike('username', `${term}%`)
        .neq('id', uid!)
        .limit(8);
      if (!error) setFound((ps as Profile[]) ?? []);
    }, 350);
    return () => clearTimeout(t);
  }, [q, sb, uid]);
  async function request(p: Profile) {
    const { error } = await sb
      .from('friendships')
      .insert({ requester: uid, addressee: p.id, status: 'pending' });
    if (error)
      return toast(
        /duplicate/.test(error.message)
          ? 'You already have a request with them.'
          : 'Couldn’t send the request.',
        'error',
      );
    toast(`Request sent to ${p.display_name}`, 'ok');
    setFound(null);
    setQ('');
    invalidate(`friendlist:${uid}`);
  }
  const respond = async (f: Friendship, status: 'accepted' | 'declined' | 'blocked') => {
    await sb.from('friendships').update({ status }).eq('id', f.id);
    invalidate(`friendlist:${uid}`);
  };
  const unfriend = async (f: Friendship) => {
    if (
      await confirm({
        title: 'Remove this friend?',
        body: 'You’ll stop being able to chat, jam or send songs to each other.',
        confirmLabel: 'Remove',
        danger: true,
      })
    ) {
      await sb.from('friendships').delete().eq('id', f.id);
      invalidate(`friendlist:${uid}`);
    }
  };
  async function startJam(p: Profile) {
    const { data: jam, error } = await sb
      .from('jams')
      .insert({ host: uid, name: `${p.display_name} & you` })
      .select('id')
      .single();
    if (error || !jam) return toast('Couldn’t start a jam.', 'error');
    const { data: cid } = await sb.rpc('open_conversation', { friend: p.id });
    await sb
      .from('messages')
      .insert({ conversation_id: cid, sender: uid, type: 'jam', body: 'Join my jam', jam_id: jam.id });
    window.location.href = `/jam/${jam.id}`;
  }

  // Prerender / pre-auth: the query is disabled, so data is null with loading false.
  if (data.error)
    return (
      <p role="alert" className="text-sm text-warn">
        Couldn’t load your messages: {data.error}
      </p>
    );
  if (data.loading || !data.data) return <Spinner label="Loading messages" />;
  const { rows, people, devices, summaries } = data.data;

  const incoming = rows.filter((f) => f.status === 'pending' && f.addressee === uid);
  const outgoing = rows.filter((f) => f.status === 'pending' && f.requester === uid);
  const pendingCount = incoming.length + outgoing.length;
  const isFriendOnline = (f: Friendship) => {
    const pid = f.requester === uid ? f.addressee : f.requester;
    return devices.some((d) => d.user_id === pid && online.has(d.id));
  };
  const summaryByFriend = new Map(summaries.map((s) => [s.friend_id, s]));
  const friends = rows
    .filter((f) => f.status === 'accepted')
    .sort((a, b) => {
      const pa = a.requester === uid ? a.addressee : a.requester;
      const pb = b.requester === uid ? b.addressee : b.requester;
      const sumA = summaryByFriend.get(pa),
        sumB = summaryByFriend.get(pb);
      return (
        Number(sumB?.unread_count ?? 0) - Number(sumA?.unread_count ?? 0) ||
        (sumB?.last_created_at ?? '').localeCompare(sumA?.last_created_at ?? '') ||
        Number(isFriendOnline(b)) - Number(isFriendOnline(a))
      );
    });
  const unreadTotal = [...summaryByFriend.values()].reduce((sum, s) => sum + Number(s.unread_count || 0), 0);
  const other = (f: Friendship) => people.get(f.requester === uid ? f.addressee : f.requester);

  return (
    <div className="max-w-3xl">
      <header className="mb-5 flex items-center gap-2">
        <Link
          href="/friends"
          aria-label="Back"
          className="grid size-12 shrink-0 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-mist"
        >
          <ChevronLeft size={23} />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">@{me?.username ?? 'friends'}</h1>
      </header>

      <div
        role="tablist"
        aria-label="Friends sections"
        className="mb-5 grid grid-cols-2 border-b border-white/10"
      >
        <button
          role="tab"
          aria-selected={section === 'messages'}
          onClick={() => setSection('messages')}
          className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors ${section === 'messages' ? 'border-mist text-mist' : 'border-transparent text-dim hover:text-mist'}`}
        >
          <MessageCircle size={17} />
          Messages
          {unreadTotal > 0 && (
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[11px] leading-none text-black">
              {unreadTotal > 9 ? '9+' : unreadTotal}
            </span>
          )}
        </button>
        <button
          role="tab"
          aria-selected={section === 'requests'}
          onClick={() => setSection('requests')}
          className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold transition-colors ${section === 'requests' ? 'border-mist text-mist' : 'border-transparent text-dim hover:text-mist'}`}
        >
          Requests
          {pendingCount > 0 && (
            <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] leading-none text-black">
              {pendingCount > 9 ? '9+' : pendingCount}
            </span>
          )}
        </button>
      </div>

      {section === 'messages' ? (
        <section role="tabpanel" aria-label="Messages">
          <form
            className="mb-4 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              search();
            }}
          >
            <label className="relative min-w-0 flex-1">
              <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-dim" />
              <input
                className="field !rounded-full !pl-11 !pr-4"
                placeholder="Search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Search"
              />
            </label>
            <Link
              href="/inbox"
              aria-label="Songs sent to you"
              title="Songs sent to you"
              className="grid size-12 shrink-0 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-mist"
            >
              <InboxIcon size={19} />
            </Link>
          </form>
          {found &&
            (found.length === 0 ? (
              <p className="mb-4 text-sm text-dim">
                No one with that username. Ask your friend for the exact one.
              </p>
            ) : (
              <ul className="mb-4 rounded-lg bg-plum2/70 p-2">
                {found.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-2 py-2">
                    <Avatar src={p.avatar_url} name={p.display_name} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.display_name}</span>
                      <span className="block truncate text-sm text-dim">@{p.username}</span>
                    </span>
                    <button className="btn btn-ghost shrink-0" onClick={() => request(p)}>
                      <UserPlus size={15} />
                      Add
                    </button>
                  </li>
                ))}
              </ul>
            ))}

          {friends.length === 0 ? (
            <Empty
              title="No friends yet"
              hint="Search by username to find people. Once they accept, you can message and jam."
            />
          ) : (
            <ul className="divide-y divide-white/[.07]">
              {friends.map((f) => {
                const person = other(f);
                if (!person) return null;
                const summary = summaryByFriend.get(person.id);
                const unread = Number(summary?.unread_count ?? 0);
                const lastMessage =
                  summary?.last_type === 'track'
                    ? summary.last_body
                      ? `Shared a song: ${summary.last_body}`
                      : 'Shared a song'
                    : summary?.last_type === 'jam'
                      ? summary.last_body || 'Started a jam'
                      : summary?.last_body || 'Start a conversation';
                const preview =
                  unread > 0
                    ? `${unread > 9 ? '9+' : unread} new message${unread === 1 ? '' : 's'}`
                    : `${summary?.last_sender === uid ? 'You: ' : ''}${lastMessage}`;
                const isOn = devices.some((d) => d.user_id === person.id && online.has(d.id));
                return (
                  <li key={f.id} className="group flex items-center gap-2">
                    <Link
                      href={`/chat/${person.id}`}
                      className="flex min-h-[76px] min-w-0 flex-1 items-center gap-3 px-2 py-2 hover:bg-white/[.05]"
                      aria-label={`Open messages with ${person.display_name}${unread ? `, ${unread} unread` : ''}`}
                    >
                      <span className="relative shrink-0">
                        <Avatar src={person.avatar_url} name={person.display_name} size={50} />
                        {isOn && (
                          <span
                            className="absolute bottom-0 right-0 size-3 rounded-full bg-mint ring-2 ring-ink"
                            title="Online"
                          />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{person.display_name}</span>
                        <span
                          className={`mt-1 block truncate text-sm ${unread ? 'font-medium text-mist' : 'text-dim'}`}
                        >
                          {preview}
                        </span>
                      </span>
                      <span className="flex shrink-0 flex-col items-end gap-2 pl-1">
                        {summary?.last_created_at && (
                          <time className="text-[11px] text-dim">{timeAgo(summary.last_created_at)}</time>
                        )}
                        {unread > 0 && (
                          <span
                            className="size-2 rounded-full bg-white"
                            role="img"
                            aria-label="Unread messages"
                          />
                        )}
                      </span>
                    </Link>
                    <button
                      className="grid size-11 shrink-0 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-mist"
                      aria-label={`More options for ${person.display_name}`}
                      onClick={() => setMenu({ friendship: f, person })}
                    >
                      <MoreVertical size={19} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section role="tabpanel" aria-label="Requests">
          {incoming.length > 0 && (
            <section className="mb-7">
              <h2 className="mb-3 text-sm font-semibold text-dim">Received · {incoming.length}</h2>
              <ul className="divide-y divide-white/[.07]">
                {incoming.map((f) => {
                  const person = other(f);
                  return (
                    <li key={f.id} className="flex min-h-16 items-center gap-3 py-2">
                      <Avatar src={person?.avatar_url} name={person?.display_name ?? '?'} size={44} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{person?.display_name}</p>
                        <p className="truncate text-sm text-dim">@{person?.username}</p>
                      </div>
                      <button
                        className="grid size-11 place-items-center rounded-full bg-white text-black hover:bg-white/80"
                        aria-label={`Accept ${person?.display_name ?? 'request'}`}
                        onClick={() => respond(f, 'accepted')}
                      >
                        <Check size={18} />
                      </button>
                      <button
                        className="grid size-11 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-mist"
                        aria-label={`Decline ${person?.display_name ?? 'request'}`}
                        onClick={() => respond(f, 'declined')}
                      >
                        <X size={18} />
                      </button>
                      <button
                        className="grid size-11 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-warn"
                        aria-label={`Block ${person?.display_name ?? 'request'}`}
                        onClick={() => respond(f, 'blocked')}
                      >
                        <Ban size={17} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {outgoing.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold text-dim">Sent · {outgoing.length}</h2>
              <ul className="divide-y divide-white/[.07]">
                {outgoing.map((f) => {
                  const person = other(f);
                  return (
                    <li key={f.id} className="flex min-h-14 items-center gap-3 py-2">
                      <Avatar src={person?.avatar_url} name={person?.display_name ?? '?'} size={40} />
                      <span className="min-w-0 flex-1 truncate">{person?.display_name}</span>
                      <button
                        className="min-h-11 px-3 text-sm text-dim underline underline-offset-4 hover:text-mist"
                        onClick={() => unfriend(f)}
                      >
                        Cancel
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          {pendingCount === 0 && (
            <Empty title="No requests" hint="Friend requests you send or receive will appear here." />
          )}
        </section>
      )}

      {menu &&
        (() => {
          const { friendship, person } = menu;
          const devs = devices.filter((d) => d.user_id === person.id);
          const canRemote = devs.some((d) => online.has(d.id));
          const row =
            'w-full flex items-center gap-3 rounded-lg px-3 py-3.5 text-left text-[15px] hover:bg-white/[.06] disabled:opacity-45 disabled:hover:bg-transparent';
          return (
            <Modal title={person.display_name} onClose={() => setMenu(null)}>
              <div className="flex items-center gap-3 mb-3">
                <Avatar src={person.avatar_url} name={person.display_name} size={48} />
                <p className="text-sm text-dim">@{person.username}</p>
              </div>
              <ul className="space-y-0.5">
                <li>
                  <Link href={`/chat/${person.id}`} className={row} onClick={() => setMenu(null)}>
                    <MessageCircle size={19} />
                    Chat
                  </Link>
                </li>
                <li>
                  <button
                    className={row}
                    onClick={() => {
                      setMenu(null);
                      startJam(person);
                    }}
                  >
                    <Radio size={19} />
                    Start a jam
                  </button>
                </li>
                <li>
                  <button
                    className={row}
                    disabled={!canRemote}
                    onClick={() => {
                      setMenu(null);
                      setPick(person);
                    }}
                  >
                    <MonitorSmartphone size={19} />
                    <span className="flex-1">Play on another device</span>
                    {!canRemote && <span className="text-xs text-dim">No device online</span>}
                  </button>
                </li>
                <li>
                  <button
                    className={`${row} text-warn`}
                    onClick={() => {
                      setMenu(null);
                      unfriend(friendship);
                    }}
                  >
                    <UserMinus size={19} />
                    Remove friend
                  </button>
                </li>
              </ul>
            </Modal>
          );
        })()}

      {pick && (
        <Modal title={`Play on ${pick.display_name}’s device`} onClose={() => setPick(null)}>
          <p className="text-sm text-dim mb-3">
            They’ll get a request to accept. The app must be open on that device.
          </p>
          <ul className="space-y-1">
            {devices
              .filter((d) => d.user_id === pick.id)
              .map((d) => {
                const on = online.has(d.id);
                return (
                  <li key={d.id}>
                    <button
                      disabled={!on || remote.connecting}
                      className="w-full flex items-center justify-between px-3 min-h-12 rounded-lg hover:bg-white/10 disabled:opacity-50"
                      onClick={async () => {
                        await remote.connect(pick.id, pick.display_name, d.id, d.name);
                        setPick(null);
                      }}
                    >
                      <span>{d.name}</span>
                      <span className={`text-xs ${on ? 'text-mist' : 'text-dim'}`}>
                        {on ? 'Online' : 'Offline'}
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </Modal>
      )}
    </div>
  );
}
