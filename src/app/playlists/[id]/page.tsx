'use client';
import { use, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowUp, Camera, Link2, Play, Trash2, X } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { useLoad } from '@/lib/hooks';
import { invalidate } from '@/lib/query';
import { usePlayer } from '@/lib/player';
import { TRACK_COLS, type Playlist, type Track } from '@/lib/types';
import { Cover, Empty, Spinner, useConfirm } from '@/components/ui';
import { TrackRow } from '@/components/TrackList';

export default function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { sb, uid, ready } = useApp(); const toast = useToast(); const confirm = useConfirm(); const p = usePlayer(); const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [rename, setRename] = useState<string | null>(null);
  const res = useLoad(async () => {
    const { data: pl } = await sb.from('playlists').select('*').eq('id', id).maybeSingle();
    if (!pl) return null;
    const { data: rows } = await sb.from('playlist_tracks').select(`position, tracks(${TRACK_COLS})`).eq('playlist_id', id).order('position');
    const tracks = ((rows ?? []) as any[]).map((r) => r.tracks).filter((t) => t && t.status === 'ready') as Track[];
    return { pl: pl as Playlist, tracks };
  }, [id, uid], ready && !!uid);

  if (res.loading) return <Spinner />;
  if (!res.data) return <Empty title="Playlist not found" hint="It may have been deleted or isn’t shared with you." />;
  const { pl, tracks } = res.data; const mine = pl.owner === uid;

  async function move(i: number, d: -1 | 1) {
    const j = i + d; if (j < 0 || j >= tracks.length) return;
    const next = [...tracks]; [next[i], next[j]] = [next[j], next[i]];
    res.setData({ pl, tracks: next });
    const { error } = await sb.from('playlist_tracks').upsert(next.map((t, k) => ({ playlist_id: id, track_id: t.id, position: k })));
    if (error) { toast('Couldn’t save the new order.', 'error'); res.reload(); }
  }
  async function removeTrack(t: Track) { await sb.from('playlist_tracks').delete().eq('playlist_id', id).eq('track_id', t.id); res.reload(); }
  async function saveName() { if (rename?.trim()) await sb.from('playlists').update({ name: rename.trim() }).eq('id', id); setRename(null); invalidate('playlists:'); res.reload(); }
  async function share() {
    if (!pl.shared) await sb.from('playlists').update({ shared: true }).eq('id', id);
    const link = `${location.origin}/p/${pl.share_code}`;
    try { await navigator.clipboard.writeText(link); toast('Link copied. Friends need an account to open it.', 'ok'); } catch { toast(link); }
    res.reload();
  }
  async function unshare() { await sb.from('playlists').update({ shared: false }).eq('id', id); toast('Sharing turned off'); res.reload(); }
  async function del() { if (!(await confirm({ title: `Delete “${pl.name}”?`, body: 'The playlist is removed. The songs stay in Geet.', confirmLabel: 'Delete playlist', danger: true }))) return; await sb.from('playlists').delete().eq('id', id); invalidate('playlists:'); router.push('/playlists'); }
  async function cover(f?: File) {
    if (!f) return; const fd = new FormData(); fd.append('file', f);
    const r = await fetch(`/api/playlists/${id}/cover`, { method: 'POST', body: fd });
    if (!r.ok) return toast((await r.json()).error ?? 'Upload failed', 'error');
    toast('Cover updated', 'ok'); location.reload();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-5 mb-6 sm:items-end">
        <div className="relative w-40 shrink-0"><Cover id={pl.id} has={!!pl.cover_path} playlist size={160} className="w-40 !h-40" />
          {mine && <><button onClick={() => file.current?.click()} className="absolute bottom-2 right-2 grid place-items-center size-9 rounded-full bg-ink/80" aria-label="Change cover"><Camera size={16} /></button><input ref={file} type="file" accept="image/*" hidden onChange={(e) => cover(e.target.files?.[0])} /></>}</div>
        <div className="min-w-0">
          {rename !== null ? <input autoFocus className="field text-2xl font-bold" value={rename} onChange={(e) => setRename(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && saveName()} />
            : <h1 className="text-4xl md:text-5xl truncate" onDoubleClick={() => mine && setRename(pl.name)} title={mine ? 'Double-click to rename' : undefined}>{pl.name}</h1>}
          <p className="text-dim text-sm mt-1">{tracks.length} songs{pl.shared && ' · shared by link'}</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button className="btn btn-primary" disabled={!tracks.length} onClick={() => p.play(tracks, 0)}><Play size={16} fill="currentColor" />Play</button>
            {mine && <button className="btn btn-ghost" onClick={share}><Link2 size={16} />{pl.shared ? 'Copy link' : 'Share link'}</button>}
            {mine && pl.shared && <button className="btn btn-ghost" onClick={unshare}>Stop sharing</button>}
            {mine && <button className="btn btn-danger" onClick={del}><Trash2 size={16} />Delete</button>}
          </div>
        </div>
      </div>
      {!tracks.length ? <Empty title="This playlist is empty" hint="Add songs from the ⋯ menu on any track." /> :
        <ul className="space-y-0.5">{tracks.map((t, i) => (
          <TrackRow key={t.id} t={t} list={tracks} i={i} onChanged={res.reload} extra={mine ? (
            <div className="flex border-t border-line mt-1 pt-1">
              <button className="flex-1 p-2 hover:bg-plum2 rounded-lg grid place-items-center" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
              <button className="flex-1 p-2 hover:bg-plum2 rounded-lg grid place-items-center" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
              <button className="flex-1 p-2 hover:bg-plum2 rounded-lg grid place-items-center text-warn" aria-label="Remove from playlist" onClick={() => removeTrack(t)}><X size={16} /></button>
            </div>) : null} />
        ))}</ul>}
    </div>
  );
}
