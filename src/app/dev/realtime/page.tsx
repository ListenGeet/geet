'use client';
/** Test page: simulates two devices (A and B) in one tab. Both are YOU, so it checks sync mechanics, not friend rules. */
import { useEffect, useRef, useState } from 'react';
import { useApp } from '@/lib/app';
import { JamChannel, expectedPositionMs, serverOffsetMs } from '@/lib/realtime';
import type { Jam } from '@/lib/types';
import { PageTitle } from '@/components/ui';

export default function RealtimeTest() {
  const { sb, uid, ready } = useApp();
  const [log, setLog] = useState<string[]>([]);
  const [jamId, setJamId] = useState<string | null>(null);
  const [a, setA] = useState<Jam | null>(null);
  const [b, setB] = useState<Jam | null>(null);
  const [offset, setOffset] = useState(0);
  const chA = useRef<JamChannel | null>(null);
  const chB = useRef<JamChannel | null>(null);
  const say = (m: string) => setLog((l) => [`${new Date().toLocaleTimeString()}  ${m}`, ...l].slice(0, 30));

  async function start() {
    if (!uid) return;
    const { data: jam, error } = await sb
      .from('jams')
      .insert({ host: uid, name: 'Realtime test' })
      .select('*')
      .single();
    if (error || !jam) return say(`Could not create jam: ${error?.message}`);
    setJamId(jam.id);
    setOffset(await serverOffsetMs(sb));
    say(`Jam ${jam.id.slice(0, 8)} created`);
    chA.current = new JamChannel(sb, jam.id, `${uid}`, {
      onState: (s) => {
        setA(s);
        say('A received state');
      },
      onQueue: () => say('A queue event'),
      onPeople: (p) => say(`A sees ${p.length} present`),
    });
    chB.current = new JamChannel(sb, jam.id, `${uid}-b`, {
      onState: (s) => {
        setB(s);
        say('B received state');
      },
      onQueue: () => say('B queue event'),
      onPeople: (p) => say(`B sees ${p.length} present`),
    });
    await chA.current.join();
    await chB.current.join();
    say('Both devices joined');
    setA(jam as Jam);
    setB(jam as Jam);
  }
  useEffect(
    () => () => {
      chA.current?.leave();
      chB.current?.leave();
    },
    [],
  );
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(t);
  }, []);
  const pos = (j: Jam | null) => (j ? (expectedPositionMs(j, offset) / 1000).toFixed(2) : '–');
  const Dev = ({ name, j, onAct }: { name: string; j: Jam | null; onAct: (p: Partial<Jam>) => void }) => (
    <div className="card p-4">
      <h2 className="font-semibold">Device {name}</h2>
      <p className="text-sm text-dim">
        {j?.is_playing ? 'playing' : 'paused'} · position <b className="text-mist tabular-nums">{pos(j)}s</b>
      </p>
      <div className="flex gap-2 mt-3">
        <button className="btn btn-primary" onClick={() => onAct({ is_playing: true, position_ms: 30_000 })}>
          Play from 0:30
        </button>
        <button
          className="btn btn-ghost"
          onClick={() => onAct({ is_playing: false, position_ms: Math.round(Number(pos(j)) * 1000) })}
        >
          Pause here
        </button>
      </div>
    </div>
  );
  return (
    <div>
      <PageTitle sub="Press Start, then control from either device. The other must show the same position within a fraction of a second.">
        Realtime test
      </PageTitle>
      {!ready || !uid ? (
        <p className="text-dim">Sign in first.</p>
      ) : !jamId ? (
        <button className="btn btn-primary" onClick={start}>
          Start two-device test
        </button>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <Dev name="A" j={a} onAct={(p) => chA.current?.push(p).then(setA)} />
          <Dev name="B" j={b} onAct={(p) => chB.current?.push(p).then(setB)} />
        </div>
      )}
      <pre className="card p-3 mt-5 text-xs text-dim overflow-x-auto min-h-24">
        {log.join('\n') || 'Log appears here…'}
      </pre>
    </div>
  );
}
