'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { invalidate } from '@/lib/query';
import { usePlaylists } from '@/features/library/usePlaylists';
import { createPlaylist } from '@/features/library/api';
import { Cover, Empty, Spinner } from './ui';

/** Your playlists plus a box to create one. */
export default function PlaylistsPanel() {
  const { sb, uid } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  const res = usePlaylists();
  async function create() {
    if (!name.trim()) return;
    const { error } = await createPlaylist(sb, uid, name.trim());
    if (error) return toast(error.message, 'error');
    setName('');
    invalidate('playlists:');
  }
  return (
    <div>
      <div className="flex gap-2 mb-6 max-w-md">
        <input
          className="field"
          placeholder="Name a new playlist"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
        />
        <button className="btn btn-primary shrink-0" onClick={create}>
          <Plus size={16} />
          Create
        </button>
      </div>
      {res.loading ? (
        <Spinner />
      ) : res.error ? (
        <Empty
          title="Couldn’t load playlists"
          hint={res.error}
          action={
            <button className="btn btn-ghost" onClick={res.reload}>
              Try again
            </button>
          }
        />
      ) : !res.data?.length ? (
        <Empty
          title="No playlists yet"
          hint="Create one above, then add songs from any track’s ⋯ menu. The Assistant can also build one for you."
        />
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {res.data.map((p) => (
            <li key={p.id}>
              <Link
                href={`/playlists/${p.id}`}
                className="block rounded-lg bg-plum p-3 transition hover:bg-plum2"
              >
                <Cover
                  id={p.id}
                  has={!!p.cover_path}
                  playlist
                  size={140}
                  className="w-full !h-auto aspect-square"
                />
                <p className="mt-2 font-bold truncate">{p.name}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
