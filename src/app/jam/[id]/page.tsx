'use client';
import { PlayFab } from '@/components/ui';
import { use, useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Pause, Play, Plus, SkipForward, Users } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { JamChannel, expectedPositionMs, serverOffsetMs } from '@/lib/realtime';
import { TRACK_COLS, type Jam, type Profile, type Track } from '@/lib/types';
import { Cover, Empty, Spinner } from '@/components/ui';
import { TrackPicker } from '@/components/TrackPicker';
import { errMsg } from '@/lib/errors';

type QRow = { id: string; position: number; track: Track };

export default function JamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { sb, uid, ready } = useApp();
  const player = usePlayer();
  const toast = useToast();
  const [jam, setJam] = useState<Jam | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<QRow[]>([]);
  const [people, setPeople] = useState<Profile[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'denied'>('loading');
  const [picker, setPicker] = useState(false);
  const ch = useRef<JamChannel | null>(null);
  const offset = useRef(0);
  const jamRef = useRef<Jam | null>(null);
  const queueRef = useRef<QRow[]>([]);
  queueRef.current = queue;

  const loadQueue = useCallback(async () => {
    const { data } = await sb
      .from('jam_queue')
      .select(`id,position,track:tracks(${TRACK_COLS})`)
      .eq('jam_id', id)
      .order('position');
    setQueue(((data ?? []) as any[]).filter((r) => r.track?.status === 'ready') as QRow[]);
  }, [sb, id]);

  /** Bring this device to the jam's state: stored position + time since the server stamped it. */
  const apply = useCallback(
    async (j: Jam) => {
      jamRef.current = j;
      setJam(j);
      if (!j.track_id) return;
      let t = track?.id === j.track_id ? track : null;
      if (!t) {
        const { data } = await sb.from('tracks').select(TRACK_COLS).eq('id', j.track_id).maybeSingle();
        t = data as Track | null;
        setTrack(t);
      }
      if (!t) return;
      await player.syncTo(t, expectedPositionMs(j, offset.current) / 1000, j.is_playing);
    },
    [sb, track, player],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready || !uid) return;
    let off = false;
    let drift: ReturnType<typeof setInterval>;
    let offsetTimer: ReturnType<typeof setInterval>;
    (async () => {
      // Join (friends of the host only: enforced by RLS). Already a member is fine.
      const { error: joinErr } = await sb
        .from('jam_members')
        .upsert({ jam_id: id, user_id: uid }, { ignoreDuplicates: true });
      if (joinErr) return setState('denied');
      const { data: j2 } = await sb.from('jams').select('*').eq('id', id).maybeSingle();
      if (!j2 || off) return setState('denied');
      offset.current = await serverOffsetMs(sb);
      const c = new JamChannel(sb, id, uid, {
        onState: (s) => apply(s),
        onQueue: loadQueue,
        onPeople: async (ids) => {
          if (!ids.length) return setPeople([]);
          const { data } = await sb.from('profiles').select('*').in('id', ids);
          setPeople((data as Profile[]) ?? []);
        },
      });
      c.seed(j2 as Jam);
      await c.join();
      ch.current = c;
      setState('ready');
      await loadQueue();
      await apply(j2 as Jam);
      // Gentle drift correction every 10 s (no continuous broadcast).
      // The clock offset drifts too (laptop sleep, NTP adjustments): re-measure every 5 minutes.
      offsetTimer = setInterval(async () => {
        offset.current = await serverOffsetMs(sb, 3).catch(() => offset.current);
      }, 5 * 60_000);
      drift = setInterval(() => {
        const cur = jamRef.current;
        if (cur?.is_playing) {
          const want = expectedPositionMs(cur, offset.current) / 1000;
          if (Math.abs(player.getPosition() - want) > 1.5) player.seek(want);
        }
      }, 10_000);
    })().catch(() => setState('denied'));
    return () => {
      off = true;
      clearInterval(drift);
      clearInterval(offsetTimer);
      ch.current?.leave();
      player.setEndedHandler(null);
    };
  }, [ready, uid, id]); // eslint-disable-line react-hooks/exhaustive-deps

  // When a track ends, the host moves everyone to the next song in the shared queue.
  useEffect(() => {
    if (!jam) return;
    player.setEndedHandler(async () => {
      if (jamRef.current?.host !== uid) return;
      const q = queueRef.current;
      const cur = q.findIndex((r) => r.track.id === jamRef.current?.track_id);
      const nxt = q[cur + 1] ?? null;
      if (!nxt) {
        await ch.current?.push({ is_playing: false, position_ms: 0 }).then(apply);
        return;
      }
      await ch.current?.push({ track_id: nxt.track.id, is_playing: true, position_ms: 0 }).then(apply);
    });
  }, [jam?.host, uid]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (p: Parameters<JamChannel['push']>[0]) => {
    try {
      apply(await ch.current!.push(p));
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    }
  };
  const togglePlay = () =>
    act({ is_playing: !jam?.is_playing, position_ms: Math.round(player.getPosition() * 1000) });
  async function addToQueue(t: Track) {
    setPicker(false);
    const { error } = await sb
      .from('jam_queue')
      .insert({ jam_id: id, track_id: t.id, position: queue.length, added_by: uid });
    if (error) return toast('Couldn’t add that song.', 'error');
    await ch.current?.queueChanged();
    await loadQueue();
    if (!jam?.track_id) act({ track_id: t.id, is_playing: true, position_ms: 0 });
  }
  const playQueued = (t: Track) => act({ track_id: t.id, is_playing: true, position_ms: 0 });
  const skip = () => {
    const cur = queue.findIndex((r) => r.track.id === jam?.track_id);
    const n = queue[cur + 1];
    if (n) playQueued(n.track);
    else toast('That’s the last song in the queue.');
  };

  if (state === 'loading') return <Spinner label="Joining jam" />;
  if (state === 'denied')
    return (
      <Empty
        title="Can’t open this jam"
        hint="You can join jams started by your accepted friends. The link may be old or the jam may have ended."
      />
    );
  return (
    <div className="max-w-xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl md:text-5xl">{jam?.name}</h1>
        <button
          className="btn btn-ghost"
          onClick={() => {
            navigator.clipboard?.writeText(location.href);
            toast('Jam link copied. Friends of the host can join.', 'ok');
          }}
        >
          <Copy size={15} />
          Link
        </button>
      </div>
      <div className="flex items-center gap-2 text-sm text-dim mb-5">
        <Users size={16} />
        {people.length} listening
        {people.length > 0 && (
          <span className="truncate">· {people.map((p) => p.display_name).join(', ')}</span>
        )}
      </div>
      <section className="rounded-lg p-5 flex items-center gap-4 mb-6 bg-gradient-to-br from-accent/25 via-plum2 to-plum2">
        {track ? (
          <Cover id={track.id} has={!!track.cover_path} size={88} />
        ) : (
          <div className="size-[88px] rounded-lg bg-plum2" />
        )}
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold truncate">{track?.title ?? 'Nothing playing'}</p>
          <p className="text-sm text-dim truncate">{track?.artist ?? 'Add a song to start the jam'}</p>
          <div className="flex items-center gap-2 mt-3">
            <PlayFab disabled={!track} playing={!!jam?.is_playing} onClick={togglePlay} />
            <button className="btn btn-ghost" disabled={!track} onClick={skip}>
              <SkipForward size={16} />
              Next
            </button>
          </div>
        </div>
      </section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold">Shared queue</h2>
        <button className="btn btn-ghost" onClick={() => setPicker(true)}>
          <Plus size={15} />
          Add song
        </button>
      </div>
      {queue.length === 0 ? (
        <p className="text-sm text-dim">The queue is empty. Anyone in the jam can add songs.</p>
      ) : (
        <ol className="space-y-1">
          {queue.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => playQueued(r.track)}
                className={`w-full flex items-center gap-3 px-2 min-h-14 rounded-lg text-left ${r.track.id === jam?.track_id ? 'bg-white/10' : 'hover:bg-white/[.07]'}`}
              >
                <Cover id={r.track.id} has={!!r.track.cover_path} size={40} />
                <span className="min-w-0">
                  <span
                    className={`block truncate text-sm ${r.track.id === jam?.track_id ? 'text-accent2 font-medium' : ''}`}
                  >
                    {r.track.title}
                  </span>
                  <span className="block truncate text-xs text-dim">{r.track.artist}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
      {picker && <TrackPicker onClose={() => setPicker(false)} onPick={addToQueue} />}
    </div>
  );
}
