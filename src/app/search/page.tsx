'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Clock, Search as SearchIcon, X, Flame } from 'lucide-react';
import { SignInButton, SignUpButton } from '@clerk/nextjs';
import { useApp } from '@/lib/app';
import { searchKey, searchTracks, useArtists, usePopular } from '@/lib/hooks';
import { peekQuery, setQueryData, useQuery } from '@/lib/query';
import { TrackList } from '@/components/TrackList';
import { Cover, Empty, PageTitle, Spinner } from '@/components/ui';

const GUEST_LIMIT = 10;
const KEEP = 30; // newest searches kept per person
const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 80);
type Past = { id: string; term: string };

export default function SearchPage() {
  const { sb, uid, ready, signedIn } = useApp();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get('q');
    if (query) setQ(query.slice(0, 80));
  }, []);

  // Search history lives in the database (table search_history), newest first. It is cached and edited locally,
  // so saving, forgetting or clearing a search costs one write and no re-read.
  const histKey = uid ? `searchhist:${uid}` : null;
  const past = useQuery(
    histKey,
    async () => {
      const { data } = await sb
        .from('search_history')
        .select('id,term')
        .eq('user_id', uid!)
        .order('searched_at', { ascending: false })
        .limit(KEEP + 10);
      return (data as Past[]) ?? [];
    },
    { staleMs: 5 * 60_000, enabled: ready && signedIn },
  );

  const save = useCallback(
    async (raw: string) => {
      const term = norm(raw);
      if (!uid || term.length < 2) return;
      const { data } = await sb
        .from('search_history')
        .upsert({ user_id: uid, term, searched_at: new Date().toISOString() }, { onConflict: 'user_id,term' })
        .select('id')
        .single();
      if (!data) return;
      const next = [
        { id: data.id as string, term },
        ...(peekQuery<Past[]>(`searchhist:${uid}`) ?? []).filter((h) => h.term !== term),
      ];
      setQueryData(`searchhist:${uid}`, next.slice(0, KEEP + 10));
      const extra = next.slice(KEEP).map((r) => r.id); // only ever over by one, so this is rare
      if (extra.length) await sb.from('search_history').delete().in('id', extra);
    },
    [sb, uid],
  );
  const forget = async (id: string) => {
    if (histKey) setQueryData<Past[]>(histKey, (old) => (old ?? []).filter((h) => h.id !== id));
    await sb.from('search_history').delete().eq('id', id);
  };
  const clearAll = async () => {
    if (histKey) setQueryData<Past[]>(histKey, []);
    await sb.from('search_history').delete().eq('user_id', uid!);
  };

  // Only songs that match what was typed are listed here; the full catalog is not shown on this page.
  // Results are cached per term (lib/hooks.ts), so typing back to an earlier search is instant and costs no request.
  const searching = debounced.length > 0;
  const limit = signedIn ? 50 : GUEST_LIMIT;
  const res = useQuery(searching ? searchKey(debounced, limit) : null, () => searchTracks(debounced, limit), {
    staleMs: 60_000,
    enabled: ready,
  });

  // Browse data for the empty state (everyone) and matching artists while typing. Shared with Home, so usually already loaded.
  const artists = useArtists(ready);
  const popular = usePopular(ready && !searching, 8);
  const needle = debounced.toLowerCase();
  const matchedArtists = searching
    ? (artists.data ?? []).filter((a) => a.name.toLowerCase().includes(needle)).slice(0, 8)
    : [];

  // Remember a search once the person pauses on it and it found something.
  const lastSaved = useRef('');
  useEffect(() => {
    if (!signedIn || !searching || res.loading || !res.data?.length || norm(debounced).length < 2) return;
    const t = setTimeout(() => {
      if (lastSaved.current !== norm(debounced)) {
        lastSaved.current = norm(debounced);
        save(debounced);
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [signedIn, searching, debounced, res.loading, res.data, save]);

  return (
    <div>
      <PageTitle>Search</PageTitle>
      <div className="relative mb-5">
        <SearchIcon
          size={18}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim"
          aria-hidden
        />
        <input
          autoFocus
          type="search"
          enterKeyHint="search"
          className="field !rounded-full !pl-12 !pr-12 text-base [&::-webkit-search-cancel-button]:hidden"
          placeholder="Songs, artists or albums"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && signedIn) {
              lastSaved.current = norm(q);
              save(q);
            }
          }}
          aria-label="Search the catalog"
        />
        {q && (
          <button
            className="absolute right-1 top-1/2 -translate-y-1/2 grid place-items-center size-12 rounded-full text-dim hover:text-mist"
            aria-label="Clear search"
            onClick={() => setQ('')}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {!searching ? (
        <div className="space-y-8">
          {signedIn && !past.loading && !!past.data?.length && (
            <section aria-label="Recent searches">
              <div className="flex items-center justify-between mb-2 px-1">
                <h2 className="font-semibold">Recent searches</h2>
                <button className="text-sm text-dim hover:text-mist" onClick={clearAll}>
                  Clear all
                </button>
              </div>
              <ul>
                {past.data.slice(0, 8).map((h) => (
                  <li key={h.id} className="flex items-center gap-1 rounded-lg hover:bg-white/[.04]">
                    <button
                      className="flex items-center gap-3 flex-1 min-w-0 px-3 min-h-12 text-left"
                      onClick={() => setQ(h.term)}
                    >
                      <Clock size={16} className="text-dim shrink-0" />
                      <span className="truncate">{h.term}</span>
                    </button>
                    <button
                      className="grid place-items-center size-12 text-dim hover:text-mist"
                      aria-label={`Remove “${h.term}” from history`}
                      onClick={() => forget(h.id)}
                    >
                      <X size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!artists.data?.length && (
            <section aria-label="Browse artists">
              <h2 className="font-semibold mb-3 px-1">Browse artists</h2>
              <ul className="flex flex-wrap gap-2">
                {artists.data.slice(0, 14).map((a) => (
                  <li key={a.name}>
                    <Link
                      href={`/artist/${encodeURIComponent(a.name)}`}
                      className="flex items-center gap-2 rounded-full min-h-12 bg-plum2 pl-1 pr-5 text-sm font-bold transition hover:bg-[#2f2f2f]"
                    >
                      <Cover id={a.coverId} has={a.hasCover} size={28} className="!rounded-full" />
                      {a.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!popular.data?.length && (
            <section aria-label="Popular right now">
              <h2 className="font-semibold mb-2 px-1 inline-flex items-center gap-2">
                <Flame size={16} className="text-accent" />
                Popular right now
              </h2>
              <TrackList tracks={popular.data} />
            </section>
          )}

          {!signedIn && (
            <p className="text-sm text-dim px-1">
              <SignInButton mode="modal">
                <button className="underline underline-offset-4 hover:text-mist">Sign in</button>
              </SignInButton>{' '}
              to keep your recent searches.
            </p>
          )}
          {(artists.loading || popular.loading) && !artists.data && !popular.data && (
            <Spinner label="Loading suggestions" />
          )}
        </div>
      ) : res.loading ? (
        <Spinner label="Searching" />
      ) : res.error ? (
        <Empty title="Search failed" hint={res.error} illustration="/illustrations/error.svg" />
      ) : !res.data?.length ? (
        <Empty
          title={`No results for “${debounced}”`}
          hint="Check the spelling or try an artist name."
          illustration="/illustrations/no-results.svg"
        />
      ) : (
        <>
          {matchedArtists.length > 0 && (
            <section className="mb-6" aria-label="Artists">
              <h2 className="font-semibold mb-3 px-1">Artists</h2>
              <ul className="flex gap-4 overflow-x-auto no-scrollbar pb-1">
                {matchedArtists.map((a) => (
                  <li key={a.name} className="w-24 shrink-0">
                    <Link
                      href={`/artist/${encodeURIComponent(a.name)}`}
                      className="group flex flex-col items-center text-center"
                    >
                      <span className="mb-2 block size-20 overflow-hidden rounded-full ring-1 ring-white/10 transition group-hover:ring-white/30">
                        <Cover id={a.coverId} has={a.hasCover} size={80} className="!w-full !h-full" />
                      </span>
                      <span className="w-full truncate text-sm font-semibold">{a.name}</span>
                      <span className="text-xs text-dim">
                        {a.count} {a.count === 1 ? 'song' : 'songs'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <h2 className="font-semibold mb-2 px-1">
            Songs{' '}
            <span className="text-dim font-normal text-sm">
              · {res.data.length}
              {res.data.length >= limit ? '+' : ''}
            </span>
          </h2>
          <TrackList tracks={res.data} onChanged={res.reload} />
          {!signedIn && res.data.length >= GUEST_LIMIT && (
            <div className="card p-4 mt-4 text-sm flex items-center justify-between gap-3">
              <span className="text-dim">Guests see the first {GUEST_LIMIT} results.</span>
              <SignUpButton mode="modal">
                <button className="btn btn-primary">Sign up for full search</button>
              </SignUpButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}
