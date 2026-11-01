'use client';
import { useEffect, useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { SignUpButton } from '@clerk/nextjs';
import { useApp } from '@/lib/app';
import { searchTracks, useLoad } from '@/lib/hooks';
import { TrackList } from '@/components/TrackList';
import { Empty, PageTitle, Spinner } from '@/components/ui';

const GUEST_LIMIT = 10;

export default function SearchPage() {
  const { ready, signedIn } = useApp();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  useEffect(() => { const t = setTimeout(() => setDebounced(q), 250); return () => clearTimeout(t); }, [q]);
  const res = useLoad(() => searchTracks(debounced, signedIn ? 50 : GUEST_LIMIT), [debounced, signedIn], ready);
  return (
    <div>
      <PageTitle>Search</PageTitle>
      <div className="relative mb-5">
        <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-dim" />
        <input autoFocus className="field pl-10 py-3 text-base" placeholder="Songs, artists or albums" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the catalog" />
      </div>
      {res.loading ? <Spinner label="Searching" /> : res.error ? <Empty title="Search failed" hint={res.error} /> :
        !res.data?.length ? <Empty title={debounced ? `No results for “${debounced}”` : 'Nothing here yet'} hint="Check the spelling or try an artist name." /> :
        <>
          <TrackList tracks={res.data} onChanged={res.reload} />
          {!signedIn && res.data.length >= GUEST_LIMIT && (
            <div className="card p-4 mt-4 text-sm flex items-center justify-between gap-3"><span className="text-dim">Guests see the first {GUEST_LIMIT} results.</span><SignUpButton mode="modal"><button className="btn btn-primary">Sign up for full search</button></SignUpButton></div>
          )}
        </>}
    </div>
  );
}
