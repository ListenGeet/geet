'use client';
import { useEffect, useState } from 'react';
import { Play, Trash2, HardDriveDownload } from 'lucide-react';
import { useApp } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { listSaved, removeOffline, syncOffline, type SavedTrack } from '@/lib/offline';
import { fmtBytes } from '@/lib/format';
import type { Track } from '@/lib/types';
import { Cover, Empty, PageTitle } from '@/components/ui';

export default function Offline() {
  const { cfg } = useApp(); const p = usePlayer();
  const [items, setItems] = useState<SavedTrack[]>([]);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    const read = () => setItems(listSaved());
    read(); syncOffline(cfg).then(read).catch(() => {});
    window.addEventListener('lg-offline', read);
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
    return () => window.removeEventListener('lg-offline', read);
  }, [cfg]);
  const toTracks = (): Track[] => items.map((s) => ({ ...s, uploader: '', status: 'ready', plays: 0, created_at: '' }));
  const total = items.reduce((a, b) => a + b.bytes, 0);
  return (
    <div>
      <PageTitle sub={`Saved on this device. Up to ${cfg.offlineMaxSongs} songs. Saves expire after ${cfg.offlineExpiryDays} days without a connection, and removed tracks are deleted when you reconnect.`}>Offline</PageTitle>
      {persisted === false && <p className="text-sm text-warn mb-4">Your browser may clear saved songs when storage runs low. Installing Listengeet to your home screen helps keep them.</p>}
      {items.length === 0 ? <Empty title="Nothing saved yet" hint="Open the ⋯ menu on any song and choose Save for offline." /> : (
        <>
          <div className="flex items-center gap-3 mb-4"><button className="btn btn-primary" onClick={() => p.play(toTracks(), 0)}><Play size={16} fill="currentColor" />Play all</button><span className="text-sm text-dim flex items-center gap-1.5"><HardDriveDownload size={15} />{items.length} / {cfg.offlineMaxSongs} songs · {fmtBytes(total)}</span></div>
          <ul className="space-y-1">{items.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-plum">
              <button className="flex items-center gap-3 flex-1 min-w-0 text-left" onClick={() => p.play(toTracks(), i)}><Cover id={s.id} has={false} size={44} /><span className="min-w-0"><span className="block truncate font-medium">{s.title}</span><span className="block truncate text-sm text-dim">{s.artist} · {fmtBytes(s.bytes)}</span></span></button>
              <button className="p-2 text-dim hover:text-warn" aria-label={`Remove ${s.title} from this device`} onClick={() => removeOffline(s.id)}><Trash2 size={18} /></button>
            </li>))}</ul>
        </>)}
    </div>
  );
}
