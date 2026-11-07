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
export type OffsetSample = { rttMs: number; offsetMs: number };

/** The sample with the smallest round trip is the most trustworthy (least time for the network to skew it). */
export function pickOffset(samples: OffsetSample[]): number {
  if (!samples.length) return 0;
  return samples.reduce((best, s) => (s.rttMs < best.rttMs ? s : best)).offsetMs;
}

export async function serverOffsetMs(sb: SupabaseClient, samples = 4): Promise<number> {
  const got: OffsetSample[] = [];
  for (let i = 0; i < samples; i++) {
    const t0 = Date.now();
    const { data } = await sb.rpc('server_now');
    const t1 = Date.now();
    if (data) got.push({ rttMs: t1 - t0, offsetMs: Date.parse(data as string) - (t0 + t1) / 2 });
  }
  return pickOffset(got);
}

/** Where everyone should be right now: stored position + time elapsed since the server stamped the row. */
export function expectedPositionMs(
  jam: Pick<Jam, 'is_playing' | 'position_ms' | 'updated_at'>,
  offsetMs: number,
): number {
  if (!jam.is_playing) return jam.position_ms;
  return jam.position_ms + Math.max(0, Date.now() + offsetMs - Date.parse(jam.updated_at));
}

// ───────── Jams
export type JamPatch = Partial<Pick<Jam, 'track_id' | 'is_playing' | 'position_ms' | 'ended'>>;
export type JamHandlers = {
  onState(j: Jam): void;
  onQueue(): void;
  onPeople(userIds: string[]): void;
  onConnection?(up: boolean): void;
};

/** Newer than what we have? Rows carry a server-side revision (`rev`); broadcasts can arrive late or out of order. */
export const isNewerJam = (
  have: Pick<Jam, 'rev' | 'updated_at'> | null,
  next: Pick<Jam, 'rev' | 'updated_at'>,
): boolean => {
  if (!have) return true;
  if (typeof next.rev === 'number' && typeof have.rev === 'number') return next.rev > have.rev;
  return Date.parse(next.updated_at) > Date.parse(have.updated_at);
};

/** Merge patches that arrive while another write is in flight: later values win per field. */
export const mergePatches = (a: JamPatch, b: JamPatch): JamPatch => ({ ...a, ...b });

const MIN_PUSH_GAP_MS = 250;

export class JamChannel {
  private ch: RealtimeChannel;
  private current: Jam | null = null;
  private everSubscribed = false;
  private inflight: Promise<Jam> | null = null;
  private pending: { patch: JamPatch; waiters: { ok(j: Jam): void; fail(e: Error): void }[] } | null = null;
  private lastPushAt = 0;
  private onVisible = () => {
    if (document.visibilityState === 'visible') void this.resync();
  };

  constructor(
    private sb: SupabaseClient,
    public jamId: string,
    private uid: string,
    private h: JamHandlers,
  ) {
    this.ch = sb.channel(`jam:${jamId}`, { config: { broadcast: { self: false }, presence: { key: uid } } });
  }

  /** Accept a row only if it is newer than the one we hold. Returns whether it was applied. */
  private accept(j: Jam): boolean {
    if (!isNewerJam(this.current, j)) return false;
    this.current = j;
    this.h.onState(j);
    return true;
  }

  join(): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      this.ch
        .on('broadcast', { event: 'state' }, (m) => this.accept(m.payload as Jam))
        .on('broadcast', { event: 'queue' }, () => this.h.onQueue())
        .on('presence', { event: 'sync' }, () => this.h.onPeople(Object.keys(this.ch.presenceState())))
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await this.ch.track({ at: Date.now() });
            this.h.onConnection?.(true);
            // The client library re-joins on its own after a drop; anything broadcast meanwhile is lost, so re-read the row.
            if (this.everSubscribed) void this.resync();
            this.everSubscribed = true;
            if (!settled) {
              settled = true;
              resolve();
            }
          } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            this.h.onConnection?.(false);
            if (!settled && status !== 'CLOSED') {
              settled = true;
              reject(new Error('Realtime connection failed'));
            }
          }
        });
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', this.onVisible);
    });
  }

  /** Tell the channel about the row we loaded ourselves, so an older broadcast that arrives later is ignored. */
  seed(j: Jam) {
    if (isNewerJam(this.current, j)) this.current = j;
  }

  /** Re-read the row (source of truth) and apply it if newer. Called after reconnects and when the tab becomes visible again. */
  async resync(): Promise<void> {
    const j = await this.fetch();
    if (j) this.accept(j);
  }

  /**
   * Write the new state to the row (server stamps updated_at and rev), then tell the others to re-read it.
   * Writes are serialised and at least 250 ms apart: rapid seeks or play/pause taps collapse into one row update
   * and one broadcast (the free plan allows 2 M realtime messages a month). Every caller gets the final row.
   */
  push(patch: JamPatch): Promise<Jam> {
    if (this.pending) {
      this.pending.patch = mergePatches(this.pending.patch, patch);
      return new Promise((ok, fail) => this.pending!.waiters.push({ ok, fail }));
    }
    return new Promise((ok, fail) => {
      this.pending = { patch, waiters: [{ ok, fail }] };
      void this.flush();
    });
  }

  private async flush() {
    if (this.inflight) {
      try {
        await this.inflight;
      } catch {
        /* the previous caller already got its error */
      }
    }
    const wait = this.lastPushAt + MIN_PUSH_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const job = this.pending;
    this.pending = null;
    if (!job) return;
    this.lastPushAt = Date.now();
    this.inflight = this.write(job.patch);
    try {
      const j = await this.inflight;
      job.waiters.forEach((w) => w.ok(j));
    } catch (e: unknown) {
      job.waiters.forEach((w) => w.fail(e instanceof Error ? e : new Error(String(e))));
    } finally {
      this.inflight = null;
    }
  }

  private async write(patch: JamPatch): Promise<Jam> {
    const { data, error } = await this.sb
      .from('jams')
      .update(patch)
      .eq('id', this.jamId)
      .select('*')
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Could not update jam');
    const j = data as Jam;
    this.current = isNewerJam(this.current, j) ? j : this.current;
    await this.ch.send({ type: 'broadcast', event: 'state', payload: j });
    return j;
  }

  async queueChanged() {
    await this.ch.send({ type: 'broadcast', event: 'queue', payload: {} });
  }
  async fetch(): Promise<Jam | null> {
    const { data } = await this.sb.from('jams').select('*').eq('id', this.jamId).maybeSingle();
    return (data as Jam) ?? null;
  }
  leave() {
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisible);
    this.sb.removeChannel(this.ch);
  }
}

// ───────── Devices + presence
export type DeviceInfo = { deviceId: string; name: string };

export function localDevice(uid: string): DeviceInfo {
  const storageKey = `lg_device_id:${uid}`;
  let id = localStorage.getItem(storageKey);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(storageKey, id);
  }
  const ua = navigator.userAgent;
  const kind = /iPhone|iPad/.test(ua)
    ? 'iPhone/iPad'
    : /Android/.test(ua)
      ? 'Android phone'
      : /Mac/.test(ua)
        ? 'Mac'
        : /Windows/.test(ua)
          ? 'Windows PC'
          : 'Browser';
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /Chrome\//.test(ua)
      ? 'Chrome'
      : /Safari\//.test(ua)
        ? 'Safari'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : '';
  return { deviceId: id, name: `${kind}${browser ? ' · ' + browser : ''}` };
}

export async function registerDevice(sb: SupabaseClient, uid: string, d: DeviceInfo) {
  await sb
    .from('devices')
    .upsert({ id: d.deviceId, user_id: uid, name: d.name, last_seen: new Date().toISOString() });
}

/** A device with no heartbeat for this long counts as offline when we only have the database to go by. */
export const DEVICE_STALE_MS = 5 * 60_000;
const HEARTBEAT_MS = 2 * 60_000;
/** Each live presence channel is one realtime subscription (the free plan allows 200 peak connections, 100 channels per client). */
export const MAX_LIVE_PRESENCE = 30;

/** Announce this device as online. Returns a cleanup function. */
export function announcePresence(sb: SupabaseClient, uid: string, d: DeviceInfo): () => void {
  const ch = sb.channel(`presence:${uid}`, { config: { presence: { key: d.deviceId } } });
  ch.subscribe((s) => {
    if (s === 'SUBSCRIBED') ch.track({ ...d, at: Date.now() });
  });
  const beat = setInterval(() => registerDevice(sb, uid, d).catch(() => {}), HEARTBEAT_MS);
  return () => {
    clearInterval(beat);
    sb.removeChannel(ch);
  };
}

/** Which of these device rows have a recent heartbeat? */
export function recentDeviceIds(
  rows: { id: string; last_seen: string }[],
  now: number,
  staleMs = DEVICE_STALE_MS,
): Set<string> {
  return new Set(rows.filter((r) => now - Date.parse(r.last_seen) < staleMs).map((r) => r.id));
}

/**
 * Watch which devices of the given friends are online. cb receives a set of online deviceIds.
 * Scales in two tiers: the first MAX_LIVE_PRESENCE friends get an instant live presence channel; any beyond that
 * are read from device heartbeats (`devices.last_seen`) on a 60 s poll, so one person with 500 friends opens 30
 * channels, not 500. Heartbeat-only status can lag by up to 5 minutes.
 */
export function watchOnline(
  sb: SupabaseClient,
  friendIds: string[],
  cb: (online: Set<string>) => void,
): () => void {
  const live = friendIds.slice(0, MAX_LIVE_PRESENCE),
    polled = friendIds.slice(MAX_LIVE_PRESENCE);
  const sets = new Map<string, Set<string>>();
  let polledOnline = new Set<string>();
  const emit = () => cb(new Set([...sets.values()].flatMap((s) => [...s]).concat([...polledOnline])));
  const chans = live.map((fid) => {
    const ch = sb.channel(`presence:${fid}`, {
      config: { presence: { key: `watch-${crypto.randomUUID()}` } },
    });
    ch.on('presence', { event: 'sync' }, () => {
      sets.set(
        fid,
        new Set(
          Object.values(ch.presenceState()).flatMap((arr: any) =>
            arr.map((p: any) => p.deviceId).filter(Boolean),
          ),
        ),
      );
      emit();
    }).subscribe();
    return ch;
  });
  let timer: ReturnType<typeof setInterval> | undefined;
  if (polled.length) {
    const poll = async () => {
      const { data } = await sb.from('devices').select('id,last_seen').in('user_id', polled);
      polledOnline = recentDeviceIds((data ?? []) as { id: string; last_seen: string }[], Date.now());
      emit();
    };
    void poll();
    timer = setInterval(poll, 60_000);
  }
  return () => {
    if (timer) clearInterval(timer);
    chans.forEach((c) => sb.removeChannel(c));
  };
}

// ───────── Remote play
export type RemoteCmd =
  | { action: 'play'; ids: string[]; index: number }
  | { action: 'pause' | 'resume' | 'next' | 'prev' }
  | { action: 'seek'; seconds: number };
export type RemoteStatus = { trackId: string | null; title: string; playing: boolean };
export type Invite = { sessionId: string; from: string; fromName: string; deviceId: string };

export function listenForInvites(
  sb: SupabaseClient,
  uid: string,
  d: DeviceInfo,
  onInvite: (i: Invite) => void,
): () => void {
  const ch = sb.channel(`invite:${uid}`);
  ch.on('broadcast', { event: 'invite' }, (m) => {
    const i = m.payload as Invite;
    if (i.deviceId === d.deviceId) onInvite(i);
  }).subscribe();
  return () => sb.removeChannel(ch);
}

/** Controller side: invite a friend's device and wait (60 s) for them to accept. */
export async function inviteDevice(
  sb: SupabaseClient,
  friendId: string,
  deviceId: string,
  fromName: string,
  myId: string,
  onStatus: (s: RemoteStatus) => void,
): Promise<{ send(c: RemoteCmd): void; close(): void }> {
  const sessionId = crypto.randomUUID();
  const session = sb.channel(`remote:${sessionId}`, { config: { broadcast: { self: false } } });
  const accepted = new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('They didn’t accept in time.')), 60_000);
    session.on('broadcast', { event: 'accepted' }, () => {
      clearTimeout(t);
      resolve();
    });
    session.on('broadcast', { event: 'declined' }, () => {
      clearTimeout(t);
      reject(new Error('They declined.'));
    });
    session.on('broadcast', { event: 'status' }, (m) => onStatus(m.payload as RemoteStatus));
  });
  await new Promise<void>((res, rej) =>
    session.subscribe((s) => {
      if (s === 'SUBSCRIBED') res();
      if (s === 'CHANNEL_ERROR') rej(new Error('Realtime connection failed'));
    }),
  );
  const inv = sb.channel(`invite:${friendId}`);
  await new Promise<void>((res) => inv.subscribe((s) => s === 'SUBSCRIBED' && res()));
  await inv.send({
    type: 'broadcast',
    event: 'invite',
    payload: { sessionId, from: myId, fromName, deviceId } satisfies Invite,
  });
  sb.removeChannel(inv);
  try {
    await accepted;
  } catch (e) {
    sb.removeChannel(session);
    throw e;
  }
  return {
    send: (c) => {
      session.send({ type: 'broadcast', event: 'cmd', payload: c });
    },
    close: () => sb.removeChannel(session),
  };
}

/** Target side: join the session after the user taps Accept. */
export async function acceptInvite(
  sb: SupabaseClient,
  inv: Invite,
  onCmd: (c: RemoteCmd) => void,
): Promise<{ status(s: RemoteStatus): void; close(): void }> {
  const session = sb.channel(`remote:${inv.sessionId}`, { config: { broadcast: { self: false } } });
  session.on('broadcast', { event: 'cmd' }, (m) => onCmd(m.payload as RemoteCmd));
  await new Promise<void>((res, rej) =>
    session.subscribe((s) => {
      if (s === 'SUBSCRIBED') res();
      if (s === 'CHANNEL_ERROR') rej(new Error('Realtime connection failed'));
    }),
  );
  await session.send({ type: 'broadcast', event: 'accepted', payload: {} });
  return {
    status: (s) => {
      session.send({ type: 'broadcast', event: 'status', payload: s });
    },
    close: () => sb.removeChannel(session),
  };
}
export async function declineInvite(sb: SupabaseClient, inv: Invite) {
  const session = sb.channel(`remote:${inv.sessionId}`);
  await new Promise<void>((res) => session.subscribe((s) => s === 'SUBSCRIBED' && res()));
  await session.send({ type: 'broadcast', event: 'declined', payload: {} });
  sb.removeChannel(session);
}
