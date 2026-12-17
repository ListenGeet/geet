'use client';

import { cdnAsset } from '@/lib/cdn';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useMe } from '@/components/MeProvider';
import { PromoPreview, type Promo } from '@/components/PromoPreview';
import { TrackPreview } from '@/components/TrackPreview';
import { SITE_URL } from '@/lib/site';
import { AdminShell, type Tab } from '@/components/AdminShell';
import { DataTable } from '@/components/DataTable';
import { TrackEditor } from '@/components/TrackEditor';
import { UiProvider, useUi } from '@/components/Ui';
import { UploadsAdmin } from './UploadsAdmin';

type Report = {
  id: string;
  track_id: string | null;
  kind: string;
  reason: string;
  note: string | null;
  claimant: Record<string, unknown> | null;
  status: string;
  created_at: string;
  tracks: { id: string; title: string; artist: string; status: string } | null;
};
type AdminTrack = {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  language: string | null;
  genre: string | null;
  status: string;
  plays: number;
  duration_ms: number | null;
  error: string | null;
  created_at: string;
  track_files: { kind: string; size_bytes: number | null }[];
  credits: {
    composer: string;
    lyricist: string;
    producer: string;
    music_director: string;
  };
};
type PromoRow = Promo & {
  image_path: string;
  imageUrl: string | null;
  active: boolean;
  sort: number;
  starts_at: string | null;
  ends_at: string | null;
};
type Overview = {
  songsReady: number;
  processing: number;
  failed: number;
  openReports: number;
  activeUsers7d: number;
  storage: { used: number; cap: number };
  egress: { used: number; cap: number; estimated: boolean };
  assistant: { today: number; limitPerUser: number };
  provider: string;
  bucket: string;
  needsAttention: { id: string; reason: string; created_at: string }[];
  audit: {
    id: string;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }[];
};
type PromoDraft = {
  id: string;
  kicker: string;
  title: string;
  buttonLabel: string;
  link: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
  sort: number;
  imagePath: string;
  imageUrl: string;
};
const fmt = (value: number) =>
  new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value);
const size = (bytes: number) => `${fmt(bytes / 1024 ** 3)} GB`;
const dateInput = (value: string | null) =>
  value ? new Date(value).toISOString().slice(0, 16) : '';

export default function AdminPage() {
  return (
    <UiProvider>
      <AdminPageInner />
    </UiProvider>
  );
}

function AdminPageInner() {
  const { status, me, api } = useMe();
  const { confirm, toast } = useUi();
  const dirty = useRef(false);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
  }, []);
  const [openCount, setOpenCount] = useState(0);
  const [tab, setTab] = useState<Tab>('overview');
  const [jumped, setJumped] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<AdminTrack | null>(null);
  const [promoDraft, setPromoDraft] = useState<PromoDraft | null>(null);
  const [promoFile, setPromoFile] = useState<File | null>(null);
  const [promoSaving, setPromoSaving] = useState(false);
  const [artistName, setArtistName] = useState('');
  const [artistFile, setArtistFile] = useState<File | null>(null);
  const [artistSaving, setArtistSaving] = useState(false);

  useEffect(() => {
    if (status !== 'ready' || me?.role !== 'admin') return;
    if (tab === 'uploads') {
      setData({});
      return;
    }
    let active = true;
    setBusy(true);
    setError('');
    void api<Record<string, unknown>>(`/api/admin/${tab}`)
      .then((result) => {
        if (active) {
          setData(result);
          if (tab === 'overview') setOpenCount(Number(result.openReports ?? 0));
          if (tab === 'reports')
            setOpenCount(
              ((result.items ?? []) as Report[]).filter((r) => r.status === 'open').length,
            );
        }
      })
      .catch((cause: unknown) => {
        if (active)
          setError(cause instanceof Error ? cause.message : 'Could not load this admin page.');
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [api, me?.role, refresh, status, tab]);

  const reload = useCallback(() => setRefresh((value) => value + 1), []);
  async function guard(next: () => void) {
    if (!dirty.current) return next();
    const ok = await confirm({
      title: 'Discard unsaved changes?',
      body: 'Your edits on this screen will be lost.',
      ok: 'Discard',
      danger: true,
    });
    if (ok) {
      dirty.current = false;
      next();
    }
  }
  const go = useCallback(
    (next: Tab) =>
      void guard(() => {
        setTab(next);
        setData(null);
        setError('');
        setPromoDraft(null);
        setSelectedReport(null);
        setSelectedTrack(null);
        window.location.hash = next;
      }),
    [],
  );
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1) as Tab;
      if (
        [
          'overview',
          'reports',
          'tracks',
          'uploads',
          'artists',
          'promos',
          'emails',
          'usage',
        ].includes(id)
      )
        setTab(id);
    };
    read();
    setJumped(true);
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  async function post(path: string, method: 'POST' | 'PATCH' | 'DELETE', body: unknown) {
    await api(path, { method, body });
    setSelectedReport(null);
    setSelectedTrack(null);
    reload();
  }

  const trackCall = (action: 'hide' | 'unhide' | 'remove' | 'retry', trackId: string) =>
    api('/api/admin/tracks', {
      method: action === 'hide' || action === 'unhide' ? 'PATCH' : 'POST',
      body: { action, trackId },
    });
  async function run(work: () => Promise<unknown>) {
    try {
      await work();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'That action failed. Try again.');
    }
    setSelectedReport(null);
    setSelectedTrack(null);
    reload();
  }
  async function confirmRemove(title: string, count = 1) {
    return confirm({
      title: count > 1 ? `Remove ${count} songs?` : `Remove “${title}”?`,
      body: "This deletes audio and cover files and hides them everywhere. This can't be undone.",
      ok: 'Remove',
      danger: true,
    });
  }
  async function actOnReport(action: 'dismiss' | 'hide' | 'remove') {
    const r = selectedReport;
    if (!r) return;
    if (action === 'remove' && !(await confirmRemove(r.tracks?.title ?? 'this song'))) return;
    if (
      action === 'dismiss' &&
      !(await confirm({
        title: 'Dismiss this report?',
        body: 'It moves to Dismissed.',
        ok: 'Dismiss',
      }))
    )
      return;
    await run(() =>
      api('/api/admin/reports', { method: 'POST', body: { action, reportId: r.id } }),
    );
    if (action === 'hide' && r.track_id) {
      const id = r.track_id;
      toast('Track hidden.', () => run(() => trackCall('unhide', id)));
    }
  }
  async function actOnTrack(action: 'hide' | 'unhide' | 'remove' | 'retry') {
    const t = selectedTrack;
    if (!t) return;
    if (action === 'remove' && !(await confirmRemove(t.title))) return;
    await run(() => trackCall(action, t.id));
    if (action === 'hide') toast('Track hidden.', () => run(() => trackCall('unhide', t.id)));
    if (action === 'unhide') toast('Track unhidden.', () => run(() => trackCall('hide', t.id)));
  }
  async function bulkTracks(action: 'hide' | 'unhide' | 'retry' | 'remove', ids: string[]) {
    const want = { hide: 'ready', unhide: 'hidden', retry: 'failed', remove: '' }[action];
    const hit = tracks.filter((t) => ids.includes(t.id) && (!want || t.status === want));
    if (!hit.length) return toast('No selected songs can take that action.');
    if (action === 'remove' && !(await confirmRemove('', hit.length))) return;
    await run(() => Promise.all(hit.map((t) => trackCall(action, t.id))));
    const back = action === 'hide' ? 'unhide' : action === 'unhide' ? 'hide' : null;
    toast(
      `${hit.length} songs updated.`,
      back ? () => run(() => Promise.all(hit.map((t) => trackCall(back, t.id)))) : undefined,
    );
  }

  function newPromo() {
    setPromoFile(null);
    setPromoDraft({
      id: crypto.randomUUID(),
      kicker: '',
      title: '',
      buttonLabel: 'Listen',
      link: '/',
      startsAt: '',
      endsAt: '',
      active: true,
      sort: 0,
      imagePath: '',
      imageUrl: '',
    });
  }

  function editPromo(promo: PromoRow) {
    setPromoFile(null);
    setPromoDraft({
      id: promo.id,
      kicker: promo.kicker,
      title: promo.title,
      buttonLabel: promo.buttonLabel,
      link: promo.link,
      startsAt: dateInput(promo.starts_at),
      endsAt: dateInput(promo.ends_at),
      active: promo.active,
      sort: promo.sort,
      imagePath: promo.image_path,
      imageUrl: promo.imageUrl ?? '',
    });
  }

  async function savePromo(event: FormEvent) {
    event.preventDefault();
    if (!promoDraft) return;
    setPromoSaving(true);
    setError('');
    try {
      let imagePath = promoDraft.imagePath;
      if (promoFile) {
        const grant = await api<{
          imagePath: string;
          url: string;
          method: 'PUT';
          headers: Record<string, string>;
        }>('/api/admin/promos/image', {
          method: 'POST',
          body: { id: promoDraft.id, contentType: promoFile.type, size: promoFile.size },
        });
        const response = await fetch(grant.url, {
          method: grant.method,
          headers: grant.headers,
          body: promoFile,
        });
        if (!response.ok) throw new Error('Promo image upload failed. Try again.');
        imagePath = grant.imagePath;
      }
      const body = {
        ...promoDraft,
        imagePath,
        startsAt: promoDraft.startsAt ? new Date(promoDraft.startsAt).toISOString() : null,
        endsAt: promoDraft.endsAt ? new Date(promoDraft.endsAt).toISOString() : null,
      };
      const exists = (data?.items as PromoRow[] | undefined)?.some(
        (item) => item.id === promoDraft.id,
      );
      await api('/api/admin/promos', { method: exists ? 'PATCH' : 'POST', body });
      setPromoDraft(null);
      setPromoFile(null);
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Promo could not be saved.');
    } finally {
      setPromoSaving(false);
    }
  }

  async function deletePromo(promo: PromoRow) {
    if (
      !(await confirm({
        title: `Delete “${promo.title}”?`,
        body: 'The promo is removed from the home page.',
        ok: 'Delete',
        danger: true,
      }))
    )
      return;
    await post('/api/admin/promos', 'DELETE', { id: promo.id });
  }

  async function saveArtistImage(event: FormEvent) {
    event.preventDefault();
    if (!artistFile) return;
    setArtistSaving(true);
    setError('');
    try {
      const grant = await api<{
        imagePath: string;
        url: string;
        method: 'PUT';
        headers: Record<string, string>;
      }>('/api/admin/artists/image', {
        method: 'POST',
        body: { artist: artistName, contentType: artistFile.type, size: artistFile.size },
      });
      const response = await fetch(grant.url, {
        method: grant.method,
        headers: grant.headers,
        body: artistFile,
      });
      if (!response.ok) throw new Error('Artist image upload failed. Try again.');
      setArtistName('');
      setArtistFile(null);
      reload();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Artist image could not be uploaded.');
    } finally {
      setArtistSaving(false);
    }
  }

  const overview = data as Overview | null;
  const reports = (data?.items ?? []) as Report[];
  const tracks = (data?.items ?? []) as AdminTrack[];
  const promos = (data?.items ?? []) as PromoRow[];

  return (
    <AdminShell tab={tab} onNavigate={go} openReports={openCount}>
      {error ? (
        <div className="admin-alert" role="alert">
          {error}
          <button className="ad-btn ad-sm" type="button" onClick={reload}>
            Try again
          </button>
        </div>
      ) : null}
      {busy && !data ? (
        <div aria-busy="true" role="status">
          <span className="ad-sr">Loading</span>
          {[60, 72, 84, 96].map((w) => (
            <div className="ad-skel" key={w} style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : null}
      {tab === 'uploads' && jumped ? <UploadsAdmin onPublished={reload} /> : null}

      {tab === 'overview' && overview ? (
        <section aria-labelledby="admin-title">
          <h1 id="admin-title">Overview</h1>
          <div className="admin-stats">
            <div>
              <strong>{fmt(overview.songsReady)}</strong>
              <span>Songs ready</span>
            </div>
            <div>
              <strong>
                {fmt(overview.processing)} / {fmt(overview.failed)}
              </strong>
              <span>Processing / failed</span>
            </div>
            <div>
              <strong>{fmt(overview.openReports)}</strong>
              <span>Open reports</span>
            </div>
            <div>
              <strong>{fmt(overview.activeUsers7d)}</strong>
              <span>Active users · 7 days</span>
            </div>
          </div>
          <div className="admin-meters">
            <Meter label="Storage" used={overview.storage.used} cap={overview.storage.cap} />
            <Meter
              label="Download egress this month"
              used={overview.egress.used}
              cap={overview.egress.cap}
              suffix="estimated, from file sizes"
            />
            <div>
              <strong>Ask Geet today</strong>
              <span>
                {fmt(overview.assistant.today)} messages · {overview.assistant.limitPerUser} per
                person
              </span>
            </div>
            <div>
              <strong>Storage provider</strong>
              <span>
                {overview.provider} · {overview.bucket}
              </span>
            </div>
          </div>
          <h2>Needs attention</h2>
          {overview.needsAttention.length ? (
            <ul className="admin-attention">
              {overview.needsAttention.map((item) => (
                <li key={item.id}>
                  <button type="button" onClick={() => go('reports')}>
                    {item.reason} · {new Date(item.created_at).toLocaleDateString()}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-2">Nothing needs attention.</p>
          )}
          <h2>Recent admin actions</h2>
          <ul className="admin-log">
            {overview.audit.map((item) => (
              <li key={item.id}>
                <span>{item.action.replaceAll('_', ' ')}</span>
                <time>{new Date(item.created_at).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {tab === 'reports' && data ? (
        <section>
          <div className="ad-head">
            <h1>Reports</h1>
          </div>
          <DataTable<Report>
            label="reports"
            rows={reports}
            openId={selectedReport?.id}
            onOpen={(id) =>
              void guard(() => setSelectedReport(reports.find((r) => r.id === id) ?? null))
            }
            search={(r) => `${r.reason} ${r.tracks?.title ?? ''} ${r.tracks?.artist ?? ''}`}
            filters={[
              {
                key: 'status',
                label: 'Status',
                options: [
                  ['open', 'Open'],
                  ['dismissed', 'Dismissed'],
                  ['removed', 'Removed'],
                ],
                test: (r, v) => r.status === v,
              },
              {
                key: 'kind',
                label: 'Kind',
                options: [
                  ['song', 'Song report'],
                  ['copyright', 'Copyright'],
                ],
                test: (r, v) => r.kind === v,
              },
            ]}
            bulk={[
              {
                label: 'Dismiss',
                run: async (ids) => {
                  if (
                    !(await confirm({
                      title: `Dismiss ${ids.length} reports?`,
                      body: 'They move to Dismissed.',
                      ok: 'Dismiss',
                    }))
                  )
                    return;
                  await run(() =>
                    Promise.all(
                      reports
                        .filter((r) => ids.includes(r.id) && r.status === 'open')
                        .map((r) =>
                          api('/api/admin/reports', {
                            method: 'POST',
                            body: { action: 'dismiss', reportId: r.id },
                          }),
                        ),
                    ),
                  );
                },
              },
            ]}
            empty="No reports. Nothing needs review."
            cols={[
              {
                key: 'song',
                label: 'Song',
                sort: (r) => r.tracks?.title ?? '',
                render: (r) => (
                  <>
                    {r.tracks?.title ?? 'Song unavailable'}
                    <small>{r.tracks?.artist ?? ''}</small>
                  </>
                ),
              },
              { key: 'reason', label: 'Reason', sort: (r) => r.reason, render: (r) => r.reason },
              {
                key: 'kind',
                label: 'Kind',
                hideSmall: true,
                sort: (r) => r.kind,
                render: (r) => (r.kind === 'copyright' ? 'Copyright' : 'Song'),
              },
              {
                key: 'date',
                label: 'Date',
                hideSmall: true,
                sort: (r) => r.created_at,
                render: (r) => new Date(r.created_at).toLocaleDateString(),
              },
              {
                key: 'status',
                label: 'Status',
                sort: (r) => r.status,
                render: (r) => <span className={`ad-chip ${r.status}`}>{r.status}</span>,
              },
            ]}
          />
          {selectedReport ? (
            <aside className="ad-drawer" role="dialog" aria-label="Report review">
              <header>
                <div>
                  <h2>{selectedReport.tracks?.title ?? 'Song unavailable'}</h2>
                  <span className="ad-mut">{selectedReport.tracks?.artist}</span>
                </div>
                <button
                  className="ad-btn ad-sm"
                  type="button"
                  autoFocus
                  onClick={() => setSelectedReport(null)}
                >
                  Close
                </button>
              </header>
              <dl>
                <dt>Reason</dt>
                <dd>{selectedReport.reason}</dd>
                <dt>Details</dt>
                <dd>{selectedReport.note || 'No additional note.'}</dd>
                <dt>Reported</dt>
                <dd>{new Date(selectedReport.created_at).toLocaleString()}</dd>
                {selectedReport.kind === 'copyright' ? (
                  <>
                    <dt>Claimant</dt>
                    <dd>{String(selectedReport.claimant?.name ?? 'Copyright claimant')}</dd>
                    <dt>Contact</dt>
                    <dd>{String(selectedReport.claimant?.email ?? '')}</dd>
                    <dt>Work</dt>
                    <dd>{String(selectedReport.claimant?.work ?? '')}</dd>
                    <dt>Location</dt>
                    <dd>{String(selectedReport.claimant?.location ?? '')}</dd>
                  </>
                ) : null}
              </dl>
              {selectedReport.track_id ? (
                <a
                  href={`${SITE_URL}/t/${selectedReport.track_id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open song page
                </a>
              ) : null}
              <div className="ad-row" style={{ marginTop: 12 }}>
                <button
                  className="ad-btn"
                  type="button"
                  onClick={() => void actOnReport('dismiss')}
                >
                  Dismiss report
                </button>
                <button className="ad-btn" type="button" onClick={() => void actOnReport('hide')}>
                  Hide track
                </button>
                <button
                  className="ad-btn ad-danger"
                  type="button"
                  onClick={() => void actOnReport('remove')}
                >
                  Remove track
                </button>
              </div>
            </aside>
          ) : null}
        </section>
      ) : null}

      {tab === 'tracks' && data ? (
        <section>
          <div className="ad-head">
            <h1>Tracks</h1>
            <button className="ad-btn ad-primary" type="button" onClick={() => go('uploads')}>
              Upload songs
            </button>
          </div>
          <DataTable<AdminTrack>
            label="tracks"
            rows={tracks}
            openId={selectedTrack?.id}
            onOpen={(id) =>
              void guard(() => setSelectedTrack(tracks.find((t) => t.id === id) ?? null))
            }
            search={(t) => `${t.title} ${t.artist} ${t.album ?? ''}`}
            filters={[
              {
                key: 'status',
                label: 'Status',
                options: ['ready', 'processing', 'queued', 'failed', 'hidden'].map((x) => [
                  x,
                  x[0]!.toUpperCase() + x.slice(1),
                ]),
                test: (t, v) => t.status === v,
              },
              {
                key: 'language',
                label: 'Language',
                options: [...new Set(tracks.map((t) => t.language).filter(Boolean))].map((x) => [
                  x as string,
                  x as string,
                ]),
                test: (t, v) => t.language === v,
              },
            ]}
            bulk={[
              { label: 'Hide', run: (ids) => bulkTracks('hide', ids) },
              { label: 'Unhide', run: (ids) => bulkTracks('unhide', ids) },
              { label: 'Retry failed', run: (ids) => bulkTracks('retry', ids) },
              { label: 'Remove', run: (ids) => bulkTracks('remove', ids) },
            ]}
            empty="No songs yet. Upload the first one."
            cols={[
              {
                key: 'song',
                label: 'Song',
                sort: (t) => t.title,
                render: (t) => (
                  <>
                    {t.title}
                    <small>{t.artist}</small>
                  </>
                ),
              },
              {
                key: 'album',
                label: 'Album',
                hideSmall: true,
                sort: (t) => t.album ?? '',
                render: (t) => t.album ?? '—',
              },
              {
                key: 'lang',
                label: 'Language',
                hideSmall: true,
                sort: (t) => t.language ?? '',
                render: (t) => t.language ?? '—',
              },
              {
                key: 'status',
                label: 'Status',
                sort: (t) => t.status,
                render: (t) => <span className={`ad-chip ${t.status}`}>{t.status}</span>,
              },
              { key: 'plays', label: 'Plays', sort: (t) => t.plays, render: (t) => fmt(t.plays) },
              {
                key: 'size',
                label: 'File size',
                hideSmall: true,
                sort: (t) => t.track_files?.reduce((n, f) => n + Number(f.size_bytes ?? 0), 0) ?? 0,
                render: (t) => {
                  const n = t.track_files?.reduce((a, f) => a + Number(f.size_bytes ?? 0), 0) ?? 0;
                  return n ? `${fmt(n / 1024 ** 2)} MB` : '—';
                },
              },
              {
                key: 'added',
                label: 'Added',
                hideSmall: true,
                sort: (t) => t.created_at,
                render: (t) => new Date(t.created_at).toLocaleDateString(),
              },
            ]}
          />
          {selectedTrack ? (
            <aside className="ad-drawer" role="dialog" aria-label="Track details">
              <header>
                <div>
                  <h2>{selectedTrack.title}</h2>
                  <span className="ad-mut">
                    {selectedTrack.artist}, {selectedTrack.status}, {fmt(selectedTrack.plays)} plays
                  </span>
                </div>
                <button
                  className="ad-btn ad-sm"
                  type="button"
                  autoFocus
                  onClick={() => void guard(() => setSelectedTrack(null))}
                >
                  Close
                </button>
              </header>
              <TrackPreview key={selectedTrack.id} trackId={selectedTrack.id} />
              {selectedTrack.error ? <p className="admin-alert">{selectedTrack.error}</p> : null}
              <TrackEditor
                key={selectedTrack.id}
                onDirty={setDirty}
                init={{
                  title: selectedTrack.title,
                  artist: selectedTrack.artist,
                  album: selectedTrack.album ?? '',
                  language: selectedTrack.language ?? '',
                  genre: selectedTrack.genre ?? '',
                  credits: selectedTrack.credits,
                }}
                onSave={async (v) => {
                  try {
                    await api('/api/admin/tracks', {
                      method: 'PATCH',
                      body: {
                        trackId: selectedTrack.id,
                        title: v.title.trim(),
                        artist: v.artist.trim(),
                        album: v.album || null,
                        language: v.language || null,
                        genre: v.genre || null,
                        credits: v.credits,
                      },
                    });
                    toast('Saved.');
                    setSelectedTrack({
                      ...selectedTrack,
                      ...v,
                      album: v.album || null,
                      language: v.language || null,
                      genre: v.genre || null,
                    });
                    reload();
                  } catch (cause) {
                    setError(cause instanceof Error ? cause.message : 'Could not save.');
                  }
                }}
              />
              <div className="ad-row" style={{ marginTop: 12 }}>
                <button
                  className="ad-btn"
                  type="button"
                  onClick={() =>
                    void actOnTrack(selectedTrack.status === 'hidden' ? 'unhide' : 'hide')
                  }
                >
                  {selectedTrack.status === 'hidden' ? 'Unhide' : 'Hide'}
                </button>
                {selectedTrack.status === 'failed' ? (
                  <button className="ad-btn" type="button" onClick={() => void actOnTrack('retry')}>
                    Retry processing
                  </button>
                ) : null}
                <button
                  className="ad-btn ad-danger"
                  type="button"
                  onClick={() => void actOnTrack('remove')}
                >
                  Remove
                </button>
              </div>
            </aside>
          ) : null}
        </section>
      ) : null}

      {tab === 'promos' && data ? (
        <section>
          <div className="admin-section-heading">
            <h1>Promos</h1>
            <button type="button" className="btn btn-primary" onClick={newPromo}>
              New promo
            </button>
          </div>
          {promoDraft ? (
            <div className="admin-promo-editor">
              <form onSubmit={(event) => void savePromo(event)}>
                <h2>
                  {promos.some((promo) => promo.id === promoDraft.id) ? 'Edit promo' : 'New promo'}
                </h2>
                <label>
                  Image · JPG, PNG or WebP, up to 2 MB
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      setPromoFile(file);
                      if (file)
                        setPromoDraft((current) =>
                          current ? { ...current, imageUrl: URL.createObjectURL(file) } : current,
                        );
                    }}
                  />
                </label>
                <label>
                  Kicker
                  <input
                    maxLength={24}
                    value={promoDraft.kicker}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, kicker: event.target.value })
                    }
                  />
                </label>
                <label>
                  Title
                  <input
                    required
                    maxLength={60}
                    value={promoDraft.title}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, title: event.target.value })
                    }
                  />
                </label>
                <label>
                  Button label
                  <input
                    maxLength={16}
                    value={promoDraft.buttonLabel}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, buttonLabel: event.target.value })
                    }
                  />
                </label>
                <label>
                  Link
                  <input
                    required
                    value={promoDraft.link}
                    onChange={(event) => setPromoDraft({ ...promoDraft, link: event.target.value })}
                    placeholder="/artist/name or https://…"
                  />
                </label>
                <div className="admin-date-fields">
                  <label>
                    Starts
                    <input
                      type="datetime-local"
                      value={promoDraft.startsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, startsAt: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Ends
                    <input
                      type="datetime-local"
                      value={promoDraft.endsAt}
                      onChange={(event) =>
                        setPromoDraft({ ...promoDraft, endsAt: event.target.value })
                      }
                    />
                  </label>
                </div>
                <label className="admin-checkbox">
                  <input
                    type="checkbox"
                    checked={promoDraft.active}
                    onChange={(event) =>
                      setPromoDraft({ ...promoDraft, active: event.target.checked })
                    }
                  />
                  Active
                </label>
                <div className="admin-actions">
                  <button className="btn btn-primary" type="submit" disabled={promoSaving}>
                    {promoSaving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => setPromoDraft(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
              <div>
                <h2>Live preview</h2>
                {promoDraft.imageUrl ? (
                  <PromoPreview
                    promo={{
                      id: promoDraft.id,
                      kicker: promoDraft.kicker || 'FEATURED',
                      title: promoDraft.title || 'Promo title',
                      buttonLabel: promoDraft.buttonLabel,
                      imageUrl: promoDraft.imageUrl,
                      link: promoDraft.link || '/',
                    }}
                  />
                ) : (
                  <div className="admin-promo-empty">Choose an image to preview the banner.</div>
                )}
              </div>
            </div>
          ) : null}
          <div className="admin-promo-list">
            {promos.map((promo) => (
              <article key={promo.id}>
                <Image
                  src={cdnAsset(promo.imageUrl ?? '/illustrations/cover-fallback.svg')}
                  alt=""
                  width={120}
                  height={50}
                  unoptimized
                />
                <div>
                  <strong>{promo.title}</strong>
                  <small>
                    {promo.active ? 'Active' : 'Off'} ·{' '}
                    {promo.starts_at
                      ? new Date(promo.starts_at).toLocaleDateString()
                      : 'No start date'}
                  </small>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={() => editPromo(promo)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  type="button"
                  onClick={() => void deletePromo(promo)}
                >
                  Delete
                </button>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'artists' && data ? (
        <section>
          <h1>Artist images</h1>
          <p>
            Upload a JPG, PNG or WebP image, up to 2 MB. Credits are matched without regard to
            letter case.
          </p>
          <form className="admin-promo-editor" onSubmit={(event) => void saveArtistImage(event)}>
            <label>
              Artist name
              <input
                required
                maxLength={120}
                value={artistName}
                onChange={(event) => setArtistName(event.target.value)}
              />
            </label>
            <label>
              Image · JPG, PNG or WebP, up to 2 MB
              <input
                required
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setArtistFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <button className="btn btn-primary" disabled={artistSaving || !artistFile}>
              {artistSaving ? 'Uploading…' : 'Upload image'}
            </button>
          </form>
          <div className="admin-promo-list">
            {(
              (data.items ?? []) as { artist_key: string; version: number; updated_at: string }[]
            ).map((item) => (
              <article key={item.artist_key}>
                <div>
                  <strong>{item.artist_key}</strong>
                  <small>
                    Updated {new Date(item.updated_at).toLocaleDateString()} · version{' '}
                    {item.version}
                  </small>
                </div>
                <a href={`${SITE_URL}/artist/${encodeURIComponent(item.artist_key)}`}>
                  View artist
                </a>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {tab === 'emails' && data ? <EmailAdmin data={data} api={api} reload={reload} /> : null}
      {tab === 'usage' && data ? <UsageAdmin data={data} /> : null}
    </AdminShell>
  );
}

function Meter({
  label,
  used,
  cap,
  suffix,
}: {
  label: string;
  used: number;
  cap: number;
  suffix?: string;
}) {
  const percent = Math.min(100, cap ? (used / cap) * 100 : 0);
  return (
    <div className="admin-meter">
      <div>
        <strong>{label}</strong>
        <span>
          {size(used)} / {size(cap)}
          {suffix ? ` · ${suffix}` : ''}
        </span>
      </div>
      <progress
        value={used}
        max={cap}
        aria-label={`${label}: ${Math.round(percent)} percent`}
        className={percent > 90 ? 'is-danger' : ''}
      />
    </div>
  );
}

function EmailAdmin({
  data,
  api,
  reload,
}: {
  data: Record<string, unknown>;
  api: ReturnType<typeof useMe>['api'];
  reload: () => void;
}) {
  const [template, setTemplate] = useState<'marketing-announcement' | 'marketing-weekly'>(
    'marketing-announcement',
  );
  const [language, setLanguage] = useState('en');
  const [subject, setSubject] = useState('');
  const [preheader, setPreheader] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [link, setLink] = useState('https://listengeet.com');
  const [heroImage, setHeroImage] = useState('');
  const [heroAlt, setHeroAlt] = useState('');
  const [kicker, setKicker] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Listen');
  const [weeklyIds, setWeeklyIds] = useState('');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const audience = Number(data.subscribers ?? 0);
  const days = Math.max(1, Math.ceil(audience / Math.max(1, Number(data.dailyCap ?? 50))));
  async function save(
    event: FormEvent,
    action: 'draft' | 'schedule' | 'test' = when ? 'schedule' : 'draft',
  ) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/admin/emails', {
        method: 'POST',
        body: {
          action,
          template,
          language,
          subject,
          preheader,
          scheduledFor: when ? new Date(when).toISOString() : null,
          trackIds: weeklyIds
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean),
          content: { headline, body, heroImage, heroAlt, kicker, ctaLabel, ctaUrl: link },
        },
      });
      if (action === 'test') setError('Test email sent to your verified admin address.');
      else {
        reload();
        setSubject('');
        setHeadline('');
        setBody('');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Email could not be scheduled.');
    } finally {
      setBusy(false);
    }
  }
  const campaigns = (data.campaigns ?? []) as {
    id: string;
    subject: string;
    status: string;
    scheduled_for: string | null;
    created_at: string;
  }[];
  const postalReady = data.postalReady === true;
  return (
    <section>
      <h1>Emails</h1>
      <div className="admin-email-strip">
        <div>
          <strong>
            {fmt(Number(data.sentToday ?? 0))} / {fmt(Number(data.totalDailyCap ?? 100))}
          </strong>
          <span>emails sent today</span>
        </div>
        <div>
          <strong>{fmt(audience)}</strong>
          <span>opted-in subscribers</span>
        </div>
        <div>
          <strong>{fmt(Number(data.dailyCap ?? 50))}</strong>
          <span>daily marketing cap</span>
        </div>
        <div>
          <strong>{fmt(Number(data.suppressed ?? 0))}</strong>
          <span>suppressed</span>
        </div>
      </div>
      <form className="admin-email-form" onSubmit={(event) => void save(event)}>
        <h2>New email</h2>
        <label>
          Type
          <select
            value={template}
            onChange={(event) => setTemplate(event.target.value as typeof template)}
          >
            <option value="marketing-announcement">Announcement</option>
            <option value="marketing-weekly">Weekly new songs</option>
          </select>
        </label>
        <label>
          Language
          <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            <option value="en">English</option>
            <option value="pa">Punjabi</option>
            <option value="hi">Hindi</option>
          </select>
        </label>
        <label>
          Subject <span>{subject.length}/60</span>
          <input
            required
            maxLength={60}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          />
        </label>
        <label>
          Preheader <span>{preheader.length}/90</span>
          <input
            maxLength={90}
            value={preheader}
            onChange={(event) => setPreheader(event.target.value)}
          />
        </label>
        {template === 'marketing-weekly' ? (
          <label>
            Three ready track IDs, comma separated
            <input
              required
              value={weeklyIds}
              onChange={(event) => setWeeklyIds(event.target.value)}
            />
          </label>
        ) : (
          <>
            <label>
              Kicker
              <input
                maxLength={24}
                value={kicker}
                onChange={(event) => setKicker(event.target.value)}
              />
            </label>
            <label>
              Hero image HTTPS URL
              <input
                required
                type="url"
                value={heroImage}
                onChange={(event) => setHeroImage(event.target.value)}
              />
            </label>
            <label>
              Image description
              <input value={heroAlt} onChange={(event) => setHeroAlt(event.target.value)} />
            </label>
          </>
        )}
        <label>
          Headline
          <input required value={headline} onChange={(event) => setHeadline(event.target.value)} />
        </label>
        <label>
          Body
          <textarea value={body} onChange={(event) => setBody(event.target.value)} rows={5} />
        </label>
        <label>
          Button label
          <input
            maxLength={16}
            value={ctaLabel}
            onChange={(event) => setCtaLabel(event.target.value)}
          />
        </label>
        <label>
          Button link
          <input
            required
            type="url"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
        </label>
        <label>
          Schedule
          <input
            type="datetime-local"
            value={when}
            onChange={(event) => setWhen(event.target.value)}
          />
        </label>
        <p>
          Will reach {fmt(audience)} people, about {days} days at the free tier.
        </p>
        {!postalReady ? (
          <p role="status" className="admin-alert">
            Add MARKETING_POSTAL_ADDRESS in the API environment before sending.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="admin-alert">
            {error}
          </p>
        ) : null}
        <div className="admin-actions">
          <button
            className="btn btn-secondary"
            type="button"
            disabled={busy || !postalReady}
            onClick={(event) => void save(event, 'test')}
          >
            Send test to me
          </button>
          <button className="btn btn-primary" disabled={busy || !postalReady}>
            {busy ? 'Saving…' : when ? 'Schedule' : 'Save draft'}
          </button>
        </div>
      </form>
      <h2>History</h2>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Date</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id}>
                <td>{campaign.subject}</td>
                <td>{new Date(campaign.scheduled_for ?? campaign.created_at).toLocaleString()}</td>
                <td>{campaign.status}</td>
                <td>
                  {campaign.status === 'scheduled' ? (
                    <button
                      className="btn btn-secondary btn-sm"
                      type="button"
                      onClick={() =>
                        void api('/api/admin/emails', {
                          method: 'DELETE',
                          body: { id: campaign.id },
                        })
                          .then(reload)
                          .catch((cause) => setError(String(cause)))
                      }
                    >
                      Cancel send
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function UsageAdmin({ data }: { data: Record<string, unknown> }) {
  const usage = (data.usage ?? []) as {
    day: string;
    plays: number;
    uploads: number;
    ai_count: number;
  }[];
  const topTracks = (data.topTracks ?? []) as {
    id: string;
    title: string;
    artist: string;
    plays: number;
  }[];
  const max = Math.max(1, ...usage.map((row) => Number(row.plays ?? 0)));
  return (
    <section>
      <h1>Usage</h1>
      <h2>Plays per day</h2>
      <div className="admin-chart" role="img" aria-label="Plays per day for the last 30 days">
        {[...usage].reverse().map((row) => (
          <div key={row.day} title={`${row.day}: ${row.plays} plays`}>
            <span style={{ height: `${Math.max(2, (Number(row.plays ?? 0) / max) * 100)}%` }} />
            <small>{new Date(row.day).getDate()}</small>
          </div>
        ))}
      </div>
      <h2>Top tracks</h2>
      <ol className="admin-top-tracks">
        {topTracks.map((track) => (
          <li key={track.id}>
            <span>
              {track.title} · {track.artist}
            </span>
            <strong>{fmt(track.plays)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}
