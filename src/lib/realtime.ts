/**
 * ALL realtime logic lives here: jams (synced listening), device presence, remote play.
 * - Jams: the `jams` row is the source of truth (track, playing, position + SERVER timestamp).
 *   Broadcast only carries "state changed" events, never continuous position.
 * - Presence: each signed-in device tracks itself on `presence:<uid>`.
 * - Remote play: invite on `invite:<uid>` -> friend accepts -> private random channel `remote:<sessionId>`.
 * Test both on /dev/realtime (simulates two devices in one tab).
 */
import type { SupabaseClient, RealtimeChannel } from '@supabase/supabase-js';
import type { Jam } from './types';

// ───────── Clock sync: offset = serverTime - clientTime
export async function serverOffsetMs(sb: SupabaseClient): Promise<number> {
  const t0 = Date.now();
  const { data } = await sb.rpc('server_now');
  const t1 = Date.now();
  if (!data) return 0;
  return Date.parse(data as string) - (t0 + t1) / 2;
}

/** Where everyone should be right now: stored position + time elapsed since the server stamped the row. */
export function expectedPositionMs(jam: Pick<Jam, 'is_playing' | 'position_ms' | 'updated_at'>, offsetMs: number): number {
  if (!jam.is_playing) return jam.position_ms;
  return jam.position_ms + Math.max(0, Date.now() + offsetMs - Date.parse(jam.updated_at));
}

// ───────── Jams
export type JamHandlers = { onState(j: Jam): void; onQueue(): void; onPeople(userIds: string[]): void };

export class JamChannel {
  private ch: RealtimeChannel;
  constructor(private sb: SupabaseClient, public jamId: string, private uid: string, private h: JamHandlers) {
    this.ch = sb.channel(`jam:${jamId}`, { config: { broadcast: { self: false }, presence: { key: uid } } });
  }
  join(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ch
        .on('broadcast', { event: 'state' }, (m) => this.h.onState(m.payload as Jam))
        .on('broadcast', { event: 'queue' }, () => this.h.onQueue())
        .on('presence', { event: 'sync' }, () => this.h.onPeople(Object.keys(this.ch.presenceState())))
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') { await this.ch.track({ at: Date.now() }); resolve(); }
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(new Error('Realtime connection failed'));
        });
    });
  }
  /** Write the new state to the row (server stamps updated_at), then tell the others to re-read it. */
  async push(patch: Partial<Pick<Jam, 'track_id' | 'is_playing' | 'position_ms' | 'ended'>>): Promise<Jam> {
    const { data, error } = await this.sb.from('jams').update(patch).eq('id', this.jamId).select('*').single();
    if (error || !data) throw new Error(error?.message ?? 'Could not update jam');
    await this.ch.send({ type: 'broadcast', event: 'state', payload: data });
    return data as Jam;
  }
  async queueChanged() { await this.ch.send({ type: 'broadcast', event: 'queue', payload: {} }); }
  async fetch(): Promise<Jam | null> { const { data } = await this.sb.from('jams').select('*').eq('id', this.jamId).maybeSingle(); return (data as Jam) ?? null; }
  leave() { this.sb.removeChannel(this.ch); }
}

// ───────── Devices + presence
export type DeviceInfo = { deviceId: string; name: string };

export function localDevice(): DeviceInfo {
  let id = localStorage.getItem('lg_device_id');
  if (!id) { id = crypto.randomUUID(); localStorage.setItem('lg_device_id', id); }
  const ua = navigator.userAgent;
  const kind = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android phone' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : 'Browser';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /Firefox\//.test(ua) ? 'Firefox' : '';
  return { deviceId: id, name: `${kind}${browser ? ' · ' + browser : ''}` };
}

export async function registerDevice(sb: SupabaseClient, uid: string, d: DeviceInfo) {
  await sb.from('devices').upsert({ id: d.deviceId, user_id: uid, name: d.name, last_seen: new Date().toISOString() });
}

/** Announce this device as online. Returns a cleanup function. */
export function announcePresence(sb: SupabaseClient, uid: string, d: DeviceInfo): () => void {
  const ch = sb.channel(`presence:${uid}`, { config: { presence: { key: d.deviceId } } });
  ch.subscribe((s) => { if (s === 'SUBSCRIBED') ch.track({ ...d, at: Date.now() }); });
  const beat = setInterval(() => registerDevice(sb, uid, d).catch(() => {}), 5 * 60_000);
  return () => { clearInterval(beat); sb.removeChannel(ch); };
}

/** Watch which devices of the given friends are online. cb receives a set of online deviceIds. */
export function watchOnline(sb: SupabaseClient, friendIds: string[], cb: (online: Set<string>) => void): () => void {
  const sets = new Map<string, Set<string>>();
  const emit = () => cb(new Set([...sets.values()].flatMap((s) => [...s])));
  const chans = friendIds.map((fid) => {
    const ch = sb.channel(`presence:${fid}`, { config: { presence: { key: `watch-${crypto.randomUUID()}` } } });
    ch.on('presence', { event: 'sync' }, () => { sets.set(fid, new Set(Object.values(ch.presenceState()).flatMap((arr: any) => arr.map((p: any) => p.deviceId).filter(Boolean)))); emit(); }).subscribe();
    return ch;
  });
  return () => chans.forEach((c) => sb.removeChannel(c));
}

// ───────── Remote play
export type RemoteCmd =
  | { action: 'play'; ids: string[]; index: number }
  | { action: 'pause' | 'resume' | 'next' | 'prev' }
  | { action: 'seek'; seconds: number };
export type RemoteStatus = { trackId: string | null; title: string; playing: boolean };
export type Invite = { sessionId: string; from: string; fromName: string; deviceId: string };

export function listenForInvites(sb: SupabaseClient, uid: string, d: DeviceInfo, onInvite: (i: Invite) => void): () => void {
  const ch = sb.channel(`invite:${uid}`);
  ch.on('broadcast', { event: 'invite' }, (m) => { const i = m.payload as Invite; if (i.deviceId === d.deviceId) onInvite(i); }).subscribe();
  return () => sb.removeChannel(ch);
}

/** Controller side: invite a friend's device and wait (60 s) for them to accept. */
export async function inviteDevice(sb: SupabaseClient, friendId: string, deviceId: string, fromName: string, myId: string, onStatus: (s: RemoteStatus) => void): Promise<{ send(c: RemoteCmd): void; close(): void }> {
  const sessionId = crypto.randomUUID();
  const session = sb.channel(`remote:${sessionId}`, { config: { broadcast: { self: false } } });
  const accepted = new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('They didn’t accept in time.')), 60_000);
    session.on('broadcast', { event: 'accepted' }, () => { clearTimeout(t); resolve(); });
    session.on('broadcast', { event: 'declined' }, () => { clearTimeout(t); reject(new Error('They declined.')); });
    session.on('broadcast', { event: 'status' }, (m) => onStatus(m.payload as RemoteStatus));
  });
  await new Promise<void>((res, rej) => session.subscribe((s) => { if (s === 'SUBSCRIBED') res(); if (s === 'CHANNEL_ERROR') rej(new Error('Realtime connection failed')); }));
  const inv = sb.channel(`invite:${friendId}`);
  await new Promise<void>((res) => inv.subscribe((s) => s === 'SUBSCRIBED' && res()));
  await inv.send({ type: 'broadcast', event: 'invite', payload: { sessionId, from: myId, fromName, deviceId } satisfies Invite });
  sb.removeChannel(inv);
  try { await accepted; } catch (e) { sb.removeChannel(session); throw e; }
  return { send: (c) => { session.send({ type: 'broadcast', event: 'cmd', payload: c }); }, close: () => sb.removeChannel(session) };
}

/** Target side: join the session after the user taps Accept. */
export async function acceptInvite(sb: SupabaseClient, inv: Invite, onCmd: (c: RemoteCmd) => void): Promise<{ status(s: RemoteStatus): void; close(): void }> {
  const session = sb.channel(`remote:${inv.sessionId}`, { config: { broadcast: { self: false } } });
  session.on('broadcast', { event: 'cmd' }, (m) => onCmd(m.payload as RemoteCmd));
  await new Promise<void>((res, rej) => session.subscribe((s) => { if (s === 'SUBSCRIBED') res(); if (s === 'CHANNEL_ERROR') rej(new Error('Realtime connection failed')); }));
  await session.send({ type: 'broadcast', event: 'accepted', payload: {} });
  return { status: (s) => { session.send({ type: 'broadcast', event: 'status', payload: s }); }, close: () => sb.removeChannel(session) };
}
export async function declineInvite(sb: SupabaseClient, inv: Invite) {
  const session = sb.channel(`remote:${inv.sessionId}`);
  await new Promise<void>((res) => session.subscribe((s) => s === 'SUBSCRIBED' && res()));
  await session.send({ type: 'broadcast', event: 'declined', payload: {} });
  sb.removeChannel(session);
}
