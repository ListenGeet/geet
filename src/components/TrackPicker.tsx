'use client';
import { useEffect, useState } from 'react';
import { searchTracks } from '@/lib/hooks';
import type { Track } from '@/lib/types';
import { Cover, Modal } from './ui';

export function TrackPicker({ onPick, onClose }: { onPick: (t: Track) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Track[]>([]);
  useEffect(() => {
    const t = setTimeout(
      () =>
        searchTracks(q, 15)
          .then(setRows)
          .catch(() => {}),
      200,
    );
    return () => clearTimeout(t);
  }, [q]);
  return (
    <Modal title="Choose a song" onClose={onClose}>
      <input
        autoFocus
        className="field mb-3"
        placeholder="Search songs"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <ul className="space-y-1">
        {rows.map((t) => (
          <li key={t.id}>
            <button
              className="w-full flex items-center gap-3 px-2 min-h-14 rounded-lg hover:bg-white/10 text-left"
              onClick={() => onPick(t)}
            >
              <Cover id={t.id} has={!!t.cover_path} size={40} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{t.title}</span>
                <span className="block truncate text-xs text-dim">{t.artist}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
