'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MoreHorizontal,
  ListPlus,
  ListEnd,
  Send,
  Download,
  Flag,
  Pencil,
  Trash2,
  MonitorSmartphone,
  CheckCircle2,
  ListMusic,
  User,
} from 'lucide-react';
import { SignInButton } from '@clerk/nextjs';
import { useApp, useToast } from '@/lib/app';
import { usePlayer } from '@/lib/player';
import { useRemote } from './Remote';
import { isSaved, removeOffline, saveOffline } from '@/lib/offline';
import { api } from '@/lib/format';
import { invalidate, useQuery } from '@/lib/query';
import type { Friendship, Playlist, Profile, Track } from '@/lib/types';
import { Modal, useConfirm } from './ui';
import { errMsg } from '@/lib/errors';

export default function TrackMenu({
  track,
  onChanged,
  extra,
}: {
  track: Track;
  onChanged?: () => void;
  extra?: React.ReactNode;
}) {
  const { signedIn, uid, me, cfg, sb } = useApp();
  const player = usePlayer();
  const remote = useRemote();
  const toast = useToast();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [dlg, setDlg] = useState<null | 'playlist' | 'friend' | 'report' | 'edit'>(null);
  const ref = useRef<HTMLDivElement>(null);
  const saved = isSaved(track.id);
  const mine = uid === track.uploader;

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  const item =
    'flex w-full items-center gap-3 px-3 min-h-12 text-[15px] font-medium text-left hover:bg-white/10 rounded-lg';
  const gate = (node: React.ReactNode, label: string, icon: React.ReactNode) =>
    signedIn ? (
      node
    ) : (
      <SignInButton mode="modal">
        <button className={item}>
          {icon}
          {label} <span className="text-dim text-xs ml-auto">Sign in</span>
        </button>
      </SignInButton>
    );

  async function toggleOffline() {
    setOpen(false);
    try {
      if (saved) {
        await removeOffline(track.id);
        toast('Removed from this device');
      } else {
        toast('Saving for offline…');
        await saveOffline(track, cfg);
        toast('Saved for offline listening', 'ok');
      }
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    }
  }
  async function remove() {
    if (
      !(await confirm({
        title: `Remove “${track.title}”?`,
        body: 'It will be deleted from Geet for everyone, including its audio files.',
        confirmLabel: 'Remove song',
        danger: true,
      }))
    )
      return;
    try {
      await api(`/api/admin/tracks/${track.id}`, { method: 'DELETE' });
      toast('Track removed', 'ok');
      dropCatalogCaches();
      onChanged?.();
    } catch (e: unknown) {
      toast(errMsg(e), 'error');
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="grid place-items-center size-12 text-dim hover:text-mist rounded-full"
        aria-label={`More options for ${track.title}`}
        aria-expanded={open}
      >
        <MoreHorizontal size={20} />
      </button>
      {open && (
        <div
          className="absolute right-0 z-40 mt-1 w-60 card p-1.5 shadow-2xl"
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('button')) setTimeout(() => setOpen(false), 0);
          }}
        >
          {track.artist && track.artist.toLowerCase() !== 'unknown artist' && (
            <Link
              className={item}
              href={`/artist/${encodeURIComponent(track.artist)}`}
              onClick={player.closePlayer}
            >
              <User size={16} />
              Go to artist
            </Link>
          )}
          <button className={item} onClick={() => player.playNext(track)}>
            <ListEnd size={16} />
            Play next
          </button>
          <button className={item} onClick={() => player.addToQueue(track)}>
            <ListPlus size={16} />
            Add to queue
          </button>
          {remote.controller && (
            <button
              className={item}
              onClick={() => {
                remote.controller!.send({ action: 'play', ids: [track.id], index: 0 });
                toast(`Playing on ${remote.controller!.deviceName}`, 'ok');
              }}
            >
              <MonitorSmartphone size={16} />
              Play on {remote.controller.deviceName}
            </button>
          )}
          {gate(
            <button className={item} onClick={() => setDlg('playlist')}>
              <ListMusic size={16} />
              Add to playlist
            </button>,
            'Add to playlist',
            <ListMusic size={16} />,
          )}
          {gate(
            <button className={item} onClick={() => setDlg('friend')}>
              <Send size={16} />
              Send to a friend
            </button>,
            'Send to a friend',
            <Send size={16} />,
          )}
          {gate(
            <button className={item} onClick={toggleOffline}>
              {saved ? <CheckCircle2 size={16} className="text-mint" /> : <Download size={16} />}
              {saved ? 'Saved offline · remove' : 'Save for offline'}
            </button>,
            'Save for offline',
            <Download size={16} />,
          )}
          {signedIn && (mine || me?.role === 'admin') && (
            <button className={item} onClick={() => setDlg('edit')}>
              <Pencil size={16} />
              Edit details
            </button>
          )}
          {gate(
            <button className={item} onClick={() => setDlg('report')}>
              <Flag size={16} />
              Report
            </button>,
            'Report',
            <Flag size={16} />,
          )}
          {me?.role === 'admin' && (
            <button className={`${item} text-warn`} onClick={remove}>
              <Trash2 size={16} />
              Remove from Geet
            </button>
          )}
          {extra}
        </div>
      )}
      {dlg === 'playlist' && <AddToPlaylist track={track} onClose={() => setDlg(null)} />}
      {dlg === 'friend' && <SendToFriend track={track} onClose={() => setDlg(null)} />}
      {dlg === 'report' && <Report track={track} onClose={() => setDlg(null)} />}
      {dlg === 'edit' && <Edit track={track} onClose={() => setDlg(null)} onSaved={onChanged} />}
    </div>
  );
}

function AddToPlaylist({ track, onClose }: { track: Track; onClose: () => void }) {
  const { sb, uid } = useApp();
  const toast = useToast();
  const [name, setName] = useState('');
  // Same cached list the Library shows, so opening this dialog on every song costs one request per few minutes, not one per tap.
  const { data: lists } = useQuery(
    uid ? `playlists:${uid}` : null,
    async () =>
      ((await sb.from('playlists').select('*').eq('owner', uid!).order('created_at', { ascending: false }))
        .data as Playlist[]) ?? [],
    { staleMs: 5 * 60_000 },
  );
  async function add(id: string) {
    const { count } = await sb
      .from('playlist_tracks')
      .select('track_id', { count: 'exact', head: true })
      .eq('playlist_id', id);
    const { error } = await sb
      .from('playlist_tracks')
      .upsert({ playlist_id: id, track_id: track.id, position: count ?? 0 });
    if (error) return toast(error.message, 'error');
    toast('Added to playlist', 'ok');
    onClose();
  }
  async function create() {
    if (!name.trim()) return;
    const { data, error } = await sb
      .from('playlists')
      .insert({ owner: uid, name: name.trim() })
      .select('*')
      .single();
    if (error || !data) return toast(error?.message ?? 'Could not create playlist', 'error');
    invalidate('playlists:');
    add(data.id);
  }
  return (
    <Modal title="Add to playlist" onClose={onClose}>
      <div className="flex gap-2 mb-4">
        <input
          className="field"
          placeholder="New playlist name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
        />
        <button className="btn btn-primary" onClick={create}>
          Create
        </button>
      </div>
      {!lists ? (
        <p className="text-sm text-dim">Loading…</p>
      ) : lists.length === 0 ? (
        <p className="text-sm text-dim">You have no playlists yet. Name one above.</p>
      ) : (
        <ul className="space-y-1">
          {lists.map((p) => (
            <li key={p.id}>
              <button
                className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-plum2"
                onClick={() => add(p.id)}
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function SendToFriend({ track, onClose }: { track: Track; onClose: () => void }) {
  const { sb, uid } = useApp();
  const toast = useToast();
  const [note, setNote] = useState('');
  const { data: friends } = useQuery(
    uid ? `friends:${uid}` : null,
    async () => {
      const { data } = await sb.from('friendships').select('*').eq('status', 'accepted');
      const ids = ((data as Friendship[]) ?? []).map((f) =>
        f.requester === uid ? f.addressee : f.requester,
      );
      if (!ids.length) return [] as Profile[];
      const { data: ps } = await sb.from('profiles').select('*').in('id', ids);
      return (ps as Profile[]) ?? [];
    },
    { staleMs: 2 * 60_000 },
  );
  async function send(f: Profile) {
    const { error } = await sb
      .from('suggestions')
      .insert({ sender: uid, recipient: f.id, track_id: track.id, note: note.trim() });
    if (error) return toast('Could not send. You can only send to accepted friends.', 'error');
    toast(`Sent to ${f.display_name}`, 'ok');
    onClose();
  }
  return (
    <Modal title={`Send “${track.title}”`} onClose={onClose}>
      <input
        className="field mb-3"
        placeholder="Add a note (optional)"
        maxLength={140}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      {!friends ? (
        <p className="text-sm text-dim">Loading…</p>
      ) : friends.length === 0 ? (
        <p className="text-sm text-dim">Add a friend first, then you can send them songs.</p>
      ) : (
        <ul className="space-y-1">
          {friends.map((f) => (
            <li key={f.id}>
              <button
                className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-plum2 flex justify-between"
                onClick={() => send(f)}
              >
                <span>{f.display_name}</span>
                <span className="text-dim text-sm">@{f.username}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function Report({ track, onClose }: { track: Track; onClose: () => void }) {
  const { sb, uid } = useApp();
  const toast = useToast();
  const [reason, setReason] = useState('Copyright: I own the rights to this track');
  const [details, setDetails] = useState('');
  async function submit() {
    const { error } = await sb.from('reports').insert({
      track_id: track.id,
      reporter: uid,
      reason: details.trim() ? `${reason} — ${details.trim()}` : reason,
    });
    if (error) return toast('Could not send the report. Try again.', 'error');
    toast('Report sent. An admin will review it.', 'ok');
    onClose();
  }
  return (
    <Modal title="Report this track" onClose={onClose}>
      <select className="field mb-3" value={reason} onChange={(e) => setReason(e.target.value)}>
        <option>Copyright: I own the rights to this track</option>
        <option>Uploaded without permission</option>
        <option>Offensive or harmful content</option>
        <option>Wrong or misleading details</option>
        <option>Other</option>
      </select>
      <textarea
        className="field mb-4"
        rows={3}
        maxLength={500}
        placeholder="Details (optional)"
        value={details}
        onChange={(e) => setDetails(e.target.value)}
      />
      <button className="btn btn-primary w-full" onClick={submit}>
        Send report
      </button>
    </Modal>
  );
}

/** A song was edited or removed: every cached list that may contain it is out of date. */
const dropCatalogCaches = () => {
  for (const p of ['cat:', 'search:', 'artist:', 'similar:']) invalidate(p);
};

function Edit({ track, onClose, onSaved }: { track: Track; onClose: () => void; onSaved?: () => void }) {
  const { sb } = useApp();
  const toast = useToast();
  const [f, setF] = useState({ title: track.title, artist: track.artist, album: track.album });
  const [lyrics, setLyrics] = useState<string | null>(null);
  const [lyricsOrig, setLyricsOrig] = useState('');
  useEffect(() => {
    api<{ body: string }>(`/api/lyrics/${track.id}?raw=1`)
      .then((r) => {
        setLyrics(r.body);
        setLyricsOrig(r.body);
      })
      .catch(() => setLyrics(''));
  }, [track.id]);
  async function save() {
    if (!f.title.trim()) return toast('Title can’t be empty.', 'error');
    const { error } = await sb
      .from('tracks')
      .update({ title: f.title.trim(), artist: f.artist.trim() || 'Unknown artist', album: f.album.trim() })
      .eq('id', track.id);
    if (error) return toast(error.message, 'error');
    if (lyrics !== null && lyrics !== lyricsOrig) {
      try {
        await api(`/api/lyrics/${track.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ body: lyrics }),
        });
      } catch (e: unknown) {
        return toast(errMsg(e), 'error');
      }
    }
    toast('Saved', 'ok');
    dropCatalogCaches();
    onSaved?.();
    onClose();
  }
  return (
    <Modal title="Edit track details" onClose={onClose}>
      {(['title', 'artist', 'album'] as const).map((k) => (
        <label key={k} className="block mb-3 text-sm">
          <span className="text-dim capitalize">{k}</span>
          <input
            className="field mt-1"
            value={f[k]}
            maxLength={150}
            onChange={(e) => setF({ ...f, [k]: e.target.value })}
          />
        </label>
      ))}
      <label className="block mb-3 text-sm">
        <span className="text-dim">Lyrics</span>
        <textarea
          className="field mt-1 font-mono text-[13px]"
          rows={7}
          disabled={lyrics === null}
          value={lyrics ?? 'Loading…'}
          onChange={(e) => setLyrics(e.target.value)}
          placeholder={
            'Paste plain lyrics, or time-synced lyrics like:\n[00:12.50] First line\n[00:17.80] Second line'
          }
        />
        <span className="text-xs text-dim">
          Synced (LRC) lyrics scroll and highlight with the song. Leave empty to remove them.
        </span>
      </label>
      <button className="btn btn-primary w-full mt-2" onClick={save}>
        Save changes
      </button>
    </Modal>
  );
}
