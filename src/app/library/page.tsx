'use client';
import { useEffect, useState } from 'react';
import { Download, Heart, History, ListMusic, Upload } from 'lucide-react';
import { useApp } from '@/lib/app';
import PlaylistsPanel from '@/components/PlaylistsPanel';
import FavouritesPanel from '@/components/FavouritesPanel';
import HistoryPanel from '@/components/HistoryPanel';
import OfflinePanel from '@/components/OfflinePanel';
import UploadPanel from '@/components/UploadPanel';
import { PageTitle } from '@/components/ui';

type Tab = 'playlists' | 'favourites' | 'history' | 'downloads' | 'uploads';

/** Everything that is yours in one place: playlists, favourites, history and offline downloads (plus uploads for admins). */
export default function Library() {
  const { isAdmin } = useApp();
  const [tab, setTab] = useState<Tab>('playlists');
  const tabs: { id: Tab; label: string; icon: typeof Heart }[] = [
    { id: 'playlists', label: 'Playlists', icon: ListMusic },
    { id: 'favourites', label: 'Favourites', icon: Heart },
    { id: 'history', label: 'History', icon: History },
    { id: 'downloads', label: 'Downloads', icon: Download },
    ...(isAdmin ? [{ id: 'uploads' as Tab, label: 'Uploads', icon: Upload }] : []),
  ];
  // Keep the open tab in the address (#favourites) so back/forward and refresh stay on it.
  useEffect(() => {
    const h = window.location.hash.slice(1) as Tab;
    if (['playlists', 'favourites', 'history', 'downloads', 'uploads'].includes(h)) setTab(h);
  }, []);
  const choose = (t: Tab) => {
    setTab(t);
    try {
      history.replaceState(null, '', `#${t}`);
    } catch {}
  };

  return (
    <div>
      <PageTitle>Library</PageTitle>
      <div
        role="tablist"
        aria-label="Library sections"
        className="flex gap-2 mb-6 -mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto no-scrollbar pb-1"
      >
        {tabs.map(({ id, label, icon: I }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => choose(id)}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full min-h-12 px-5 text-sm font-bold transition ${tab === id ? 'bg-white text-black' : 'bg-plum2 text-white hover:bg-[#2f2f2f]'}`}
          >
            <I size={16} />
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'playlists' && <PlaylistsPanel />}
        {tab === 'favourites' && <FavouritesPanel />}
        {tab === 'history' && <HistoryPanel />}
        {tab === 'downloads' && <OfflinePanel />}
        {tab === 'uploads' && <UploadPanel />}
      </div>
    </div>
  );
}
