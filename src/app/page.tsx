'use client';
import { Play, Shuffle } from 'lucide-react';
import { SignUpButton } from '@clerk/nextjs';
import { useApp } from '@/lib/app';
import { useLoad, searchTracks } from '@/lib/hooks';
import { usePlayer } from '@/lib/player';
import { TrackList } from '@/components/TrackList';
import { Empty, Spinner } from '@/components/ui';
import type { Promo } from '@/lib/types';

export default function Home() {
  const { sb, ready, signedIn, me, cfg } = useApp();
  const p = usePlayer();
  const tracks = useLoad(() => searchTracks('', signedIn ? 40 : 12), [signedIn, ready], ready);
  const promos = useLoad(async () => ((await sb.from('promos').select('*').eq('active', true).order('starts_at', { ascending: false }).limit(5)).data as Promo[]) ?? [], [signedIn], ready);
  const list = tracks.data ?? [];
  return (
    <div>
      {ready && !signedIn && (
        <section className="relative overflow-hidden rounded-[28px] mb-10 px-6 py-10 md:px-12 md:py-16 bg-plum border border-white/[.07] shadow-lift">
          <div className="grooves" style={{ ['--gx' as string]: 'calc(100% - 70px)', ['--gy' as string]: '50%' }} aria-hidden />
          <div className="relative max-w-lg">
            <h1 className="text-5xl md:text-7xl">Music is better with your people.</h1>
            <p className="mt-5 text-dim text-[15px] md:text-base leading-relaxed max-w-md">Tap any song for a {cfg.previewSeconds}-second preview. Sign up free for full songs, shared jams and chat with friends.</p>
            <div className="mt-7"><SignUpButton mode="modal"><button className="btn btn-primary !px-6 !py-3 text-[15px]">Sign up free</button></SignUpButton></div>
          </div>
        </section>
      )}
      {signedIn && <h1 className="text-5xl md:text-6xl mb-8">Hi {me?.display_name?.split(' ')[0] ?? 'there'}</h1>}

      {!!promos.data?.length && (
        <div className="flex gap-3 overflow-x-auto pb-3 mb-8 snap-x" aria-label="Featured">
          {promos.data.map((pr) => (
            <a key={pr.id} href={pr.link_url || '#'} target={pr.link_url ? '_blank' : undefined} rel="noopener noreferrer sponsored" className="snap-start shrink-0 w-[85%] sm:w-80 rounded-2xl overflow-hidden ring-1 ring-white/10 relative shadow-lift transition hover:ring-gold/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pr.image_url} alt={pr.title} className="w-full h-36 object-cover" />
              <span className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 to-transparent pt-8 px-4 pb-3 text-sm font-semibold">{pr.title}</span>
            </a>
          ))}
        </div>
      )}

      <div className="flex items-end justify-between gap-3 mb-4">
        <h2 className="font-display text-4xl" style={{ fontWeight: 400 }}>Fresh uploads</h2>
        {list.length > 0 && (
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={() => p.play(list, 0)}><Play size={16} fill="currentColor" />Play</button>
            <button className="btn btn-ghost" onClick={() => p.play([...list].sort(() => Math.random() - 0.5), 0)}><Shuffle size={16} />Shuffle</button>
          </div>
        )}
      </div>
      {tracks.loading ? <Spinner /> : tracks.error ? <Empty title="Couldn’t load songs" hint={tracks.error} action={<button className="btn btn-ghost" onClick={tracks.reload}>Try again</button>} /> :
        list.length === 0 ? <Empty title="No songs yet" hint={signedIn ? 'Upload the first one from your Library.' : 'Sign up to upload the first song.'} /> : <TrackList tracks={list} onChanged={tracks.reload} />}
    </div>
  );
}
