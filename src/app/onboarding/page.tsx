'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Search as SearchIcon } from 'lucide-react';
import { useApp, useToast } from '@/lib/app';
import { api } from '@/lib/format';
import { useArtists } from '@/lib/hooks';
import { Cover, Spinner } from '@/components/ui';
import { errMsg } from '@/lib/errors';

const LANGUAGES = [
  'Punjabi',
  'Hindi',
  'English',
  'Haryanvi',
  'Urdu',
  'Bengali',
  'Tamil',
  'Telugu',
  'Marathi',
  'Gujarati',
  'Kannada',
  'Malayalam',
  'Other',
];
const MAX_ARTISTS = 30;

/** Shown once, right after an account is created: preferred language, then favourite artists. */
export default function Onboarding() {
  const { me, ready, signedIn, refreshMe } = useApp();
  const toast = useToast();
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [language, setLanguage] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const artists = useArtists(ready && signedIn);

  useEffect(() => {
    if (me) {
      if (me.language) setLanguage((l) => l ?? me.language!);
      if (me.favorite_artists?.length) setPicked((p) => (p.length ? p : me.favorite_artists!));
    }
  }, [me]);

  const shown = useMemo(() => {
    const all = artists.data ?? [];
    const term = q.trim().toLowerCase();
    return (term ? all.filter((a) => a.name.toLowerCase().includes(term)) : all).slice(0, 60);
  }, [artists.data, q]);
  const toggle = (name: string) =>
    setPicked((p) =>
      p.includes(name) ? p.filter((x) => x !== name) : p.length >= MAX_ARTISTS ? p : [...p, name],
    );

  async function save(skip: boolean) {
    setBusy(true);
    try {
      await api('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(skip ? { skip: true, artists: [] } : { language, artists: picked }),
      });
      await refreshMe();
      router.replace('/');
    } catch (e: unknown) {
      toast(errMsg(e, 'Couldn’t save that. Try again.'), 'error');
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-accent mb-3">Welcome to Geet · Step {step} of 2</p>
      {step === 1 ? (
        <section aria-labelledby="lang-h">
          <h1 id="lang-h" className="text-3xl md:text-5xl mb-3">
            Which language do you listen to most?
          </h1>
          <p className="text-dim mb-7 max-w-lg">
            We’ll use this to suggest songs you’ll like. You can change it later.
          </p>
          <div className="flex flex-wrap gap-2.5 mb-10" role="radiogroup" aria-label="Preferred language">
            {LANGUAGES.map((l) => (
              <button
                key={l}
                role="radio"
                aria-checked={language === l}
                onClick={() => setLanguage(l)}
                className={`rounded-full min-h-12 px-6 text-[15px] font-bold transition ${language === l ? 'bg-white text-black' : 'bg-plum2 text-white hover:bg-[#2f2f2f]'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-primary" disabled={!language} onClick={() => setStep(2)}>
              Continue
            </button>
            <button
              className="min-h-12 text-sm font-semibold text-dim hover:text-mist px-4"
              disabled={busy}
              onClick={() => save(true)}
            >
              Skip for now
            </button>
          </div>
        </section>
      ) : (
        <section aria-labelledby="art-h">
          <h1 id="art-h" className="text-3xl md:text-5xl mb-3">
            Pick your favourite artists
          </h1>
          <p className="text-dim mb-5 max-w-lg">
            Choose as many as you like (up to {MAX_ARTISTS}). They’ll show up on your home page.
          </p>
          <div className="relative mb-5 max-w-md">
            <SearchIcon
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-dim"
              aria-hidden
            />
            <input
              className="field !pl-11 py-3 text-base"
              placeholder="Search artists"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search artists"
            />
          </div>
          {artists.loading ? (
            <Spinner />
          ) : !shown.length ? (
            <p className="text-dim py-8">
              {artists.data?.length
                ? 'No artist matches that.'
                : 'No artists in the catalogue yet. You can skip this step.'}
            </p>
          ) : (
            <ul className="grid grid-cols-3 sm:grid-cols-4 gap-x-3 gap-y-5 mb-8">
              {shown.map((a) => {
                const on = picked.includes(a.name);
                return (
                  <li key={a.name}>
                    <button
                      onClick={() => toggle(a.name)}
                      aria-pressed={on}
                      className="group flex w-full flex-col items-center text-center"
                    >
                      <span
                        className={`relative mb-2 block size-20 sm:size-24 overflow-hidden rounded-full ring-2 transition ${on ? 'ring-accent' : 'ring-white/10 group-hover:ring-white/30'}`}
                      >
                        <Cover id={a.coverId} has={a.hasCover} size={96} className="!w-full !h-full" />
                        {on && (
                          <span className="absolute inset-0 grid place-items-center bg-ink/60 text-accent">
                            <Check size={28} strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className="w-full truncate text-sm font-semibold" title={a.name}>
                        {a.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="sticky bottom-0 -mx-4 px-4 py-4 bg-ink/90 backdrop-blur flex items-center gap-3 border-t border-white/[.06]">
            <button className="btn btn-ghost" onClick={() => setStep(1)} disabled={busy}>
              Back
            </button>
            <button className="btn btn-primary" onClick={() => save(false)} disabled={busy}>
              {busy ? 'Saving…' : picked.length ? `Finish (${picked.length} picked)` : 'Finish'}
            </button>
            <button
              className="text-sm text-dim hover:text-mist px-2"
              disabled={busy}
              onClick={() => save(true)}
            >
              Skip
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
