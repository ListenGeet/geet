'use client';

import { useRef, useState } from 'react';
import { useMe } from '@/components/MeProvider';
import { useUi } from '@/components/Ui';

type Item = {
  id: string;
  file: File;
  title: string;
  artist: string;
  album: string;
  lyrics: string;
  state: 'draft' | 'uploading' | 'done' | 'failed' | 'rejected';
  progress: number;
  error: string;
  open: boolean;
  touched: boolean;
};
const MAX = 50 * 1024 * 1024;
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

function problems(i: Item) {
  return {
    title: !i.title.trim()
      ? 'Title is required.'
      : i.title.length > 120
        ? 'Max 120 characters.'
        : '',
    artist: !i.artist.trim()
      ? 'Artist is required.'
      : i.artist.length > 120
        ? 'Max 120 characters.'
        : '',
    album: i.album.length > 120 ? 'Max 120 characters.' : '',
  };
}

async function sha256(file: File) {
  const hash = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Adds songs through the existing /api/uploads flow: grant, PUT to storage, complete. No keys reach the browser. */
export function UploadsAdmin({ onPublished }: { onPublished: () => void }) {
  const { api } = useMe();
  const { toast } = useUi();
  const [items, setItems] = useState<Item[]>([]);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const patch = (id: string, p: Partial<Item>) =>
    setItems((l) => l.map((x) => (x.id === id ? { ...x, ...p } : x)));

  function add(list: FileList | null) {
    if (!list) return;
    const next = [...list].map<Item>((file) => {
      const error = !file.type.startsWith('audio/')
        ? 'Choose an audio file.'
        : file.size > MAX
          ? 'That file must be under 50 MB.'
          : '';
      return {
        id: crypto.randomUUID(),
        file,
        title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
        artist: '',
        album: '',
        lyrics: '',
        state: error ? 'rejected' : 'draft',
        progress: 0,
        error,
        open: !error,
        touched: false,
      };
    });
    setItems((l) => [...next, ...l]);
  }

  function put(
    url: string,
    method: string,
    headers: Record<string, string>,
    file: File,
    id: string,
  ) {
    return new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url);
      Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.upload.onprogress = (e) =>
        e.lengthComputable && patch(id, { progress: (e.loaded / e.total) * 100 });
      xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error('Upload was refused.')));
      xhr.onerror = () => reject(new Error('The connection dropped. Retry the upload.'));
      xhr.send(file);
    });
  }

  async function publish(item: Item) {
    const bad = problems(item);
    if (bad.title || bad.artist || bad.album) {
      patch(item.id, { touched: true, open: true });
      return;
    }
    patch(item.id, { state: 'uploading', progress: 0, error: '' });
    try {
      const grant = await api<{
        duplicate?: boolean;
        status?: string;
        trackId: string;
        uploadUrl?: string;
        method?: string;
        headers?: Record<string, string>;
      }>('/api/uploads', {
        method: 'POST',
        body: {
          fileName: item.file.name,
          size: item.file.size,
          contentType: item.file.type,
          title: item.title.trim(),
          artist: item.artist.trim(),
          album: item.album.trim() || undefined,
          lyrics: item.lyrics.trim() || undefined,
          sourceSha256: await sha256(item.file),
        },
      });
      if (grant.duplicate) {
        patch(item.id, {
          state: 'failed',
          error: `This file is already in the catalogue (${grant.status}).`,
        });
        return;
      }
      await put(grant.uploadUrl!, grant.method ?? 'PUT', grant.headers ?? {}, item.file, item.id);
      await api(`/api/uploads/${grant.trackId}/complete`, { method: 'POST' });
      patch(item.id, { state: 'done', progress: 100 });
      toast('Published. Processing starts now.');
      onPublished();
    } catch (cause) {
      patch(item.id, {
        state: 'failed',
        error: cause instanceof Error ? cause.message : 'The upload failed. Retry it.',
      });
    }
  }

  const ready = items.filter((i) => i.state === 'draft');
  return (
    <section>
      <div className="ad-head">
        <h1>Uploads</h1>
        <button
          type="button"
          className="ad-btn ad-primary"
          disabled={!ready.length}
          onClick={() => ready.forEach((i) => void publish(i))}
        >
          Publish {ready.length || ''} ready
        </button>
      </div>
      <div
        className={drag ? 'ad-dz is-on' : 'ad-dz'}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          add(e.dataTransfer.files);
        }}
      >
        <p>
          <strong>Drop audio files here</strong>
          <span className="ad-mut">Up to 50 MB each. Add the artist before publishing.</span>
        </p>
        <button type="button" className="ad-btn" onClick={() => input.current?.click()}>
          Choose files
        </button>
        <input
          ref={input}
          type="file"
          accept="audio/*"
          multiple
          hidden
          aria-label="Choose audio files"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = '';
          }}
        />
      </div>
      {!items.length ? (
        <div className="ad-empty">No files yet. Added files appear here with their progress.</div>
      ) : null}
      {items.map((i) => {
        const bad = problems(i);
        const show = (k: 'title' | 'artist' | 'album') => (i.touched || i[k] ? bad[k] : '');
        return (
          <div className="ad-up" key={i.id}>
            <div className="ad-row ad-between">
              <div>
                <strong>{i.file.name}</strong>
                <span className="ad-mut"> {mb(i.file.size)}</span>
              </div>
              <div className="ad-row">
                <span className={`ad-chip ${i.state}`}>
                  {i.state === 'uploading'
                    ? `Uploading ${Math.round(i.progress)}%`
                    : i.state === 'draft'
                      ? 'Ready'
                      : i.state === 'done'
                        ? 'Published'
                        : i.state === 'failed'
                          ? 'Failed'
                          : 'Rejected'}
                </span>
                {i.state === 'draft' || i.state === 'failed' ? (
                  <button
                    type="button"
                    className="ad-btn ad-sm"
                    aria-expanded={i.open}
                    onClick={() => patch(i.id, { open: !i.open })}
                  >
                    Edit details
                  </button>
                ) : null}
                {i.state === 'failed' ? (
                  <button type="button" className="ad-btn ad-sm" onClick={() => void publish(i)}>
                    Retry
                  </button>
                ) : null}
                {i.state === 'draft' ? (
                  <button
                    type="button"
                    className="ad-btn ad-primary ad-sm"
                    onClick={() => void publish(i)}
                  >
                    Publish
                  </button>
                ) : null}
                {i.state !== 'uploading' && i.state !== 'done' ? (
                  <button
                    type="button"
                    className="ad-btn ad-sm"
                    aria-label={`Remove ${i.file.name} from list`}
                    onClick={() => {
                      setItems((l) => l.filter((x) => x.id !== i.id));
                      toast('Removed from list.', () => setItems((l) => [i, ...l]));
                    }}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
            {i.state === 'uploading' ? (
              <div
                className="ad-meter"
                role="progressbar"
                aria-label={`Uploading ${i.file.name}`}
                aria-valuenow={Math.round(i.progress)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i style={{ width: `${i.progress}%` }} />
              </div>
            ) : null}
            {i.error ? (
              <span className="ad-err" role="alert">
                {i.error}
              </span>
            ) : null}
            {i.open && (i.state === 'draft' || i.state === 'failed') ? (
              <div className="ad-two">
                {(['title', 'artist', 'album'] as const).map((k) => (
                  <div className="ad-fld" key={k}>
                    <label htmlFor={`${i.id}-${k}`}>
                      {k[0]!.toUpperCase() + k.slice(1)}
                      {k === 'album' ? '' : ' *'}
                    </label>
                    <input
                      id={`${i.id}-${k}`}
                      value={i[k]}
                      aria-invalid={!!show(k)}
                      aria-describedby={`${i.id}-${k}-e`}
                      onChange={(e) => patch(i.id, { [k]: e.target.value })}
                    />
                    <span className="ad-err" id={`${i.id}-${k}-e`} role="alert">
                      {show(k)}
                    </span>
                  </div>
                ))}
                <div className="ad-fld">
                  <label htmlFor={`${i.id}-lyrics`}>Lyrics (optional)</label>
                  <textarea
                    id={`${i.id}-lyrics`}
                    rows={2}
                    value={i.lyrics}
                    onChange={(e) => patch(i.id, { lyrics: e.target.value })}
                  />
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
