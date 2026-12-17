'use client';

import { useEffect, useState } from 'react';

export type TrackFields = {
  title: string;
  artist: string;
  album: string;
  language: string;
  genre: string;
  credits: {
    composer: string;
    lyricist: string;
    producer: string;
    music_director: string;
  };
};
type EditableTrackField = 'title' | 'artist' | 'album' | 'language' | 'genre';

const FIELDS: { k: EditableTrackField; l: string; req?: boolean; max: number }[] = [
  { k: 'title', l: 'Title', req: true, max: 120 },
  { k: 'artist', l: 'Artist', req: true, max: 120 },
  { k: 'album', l: 'Album', max: 120 },
  { k: 'language', l: 'Language', max: 12 },
  { k: 'genre', l: 'Genre', max: 40 },
];

/** Controlled track form: inline validation, and it tells the screen when edits are unsaved. */
export function TrackEditor({
  init,
  onSave,
  onDirty,
}: {
  init: TrackFields;
  onSave: (v: TrackFields) => Promise<void>;
  onDirty: (dirty: boolean) => void;
}) {
  const [v, setV] = useState(init);
  const [base, setBase] = useState(init);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const dirty = JSON.stringify(v) !== JSON.stringify(base);
  useEffect(() => onDirty(dirty), [dirty, onDirty]);
  useEffect(() => () => onDirty(false), [onDirty]);
  const err = (f: (typeof FIELDS)[number]) =>
    !touched[f.k]
      ? ''
      : f.req && !v[f.k].trim()
        ? 'Required.'
        : v[f.k].length > f.max
          ? `Max ${f.max} characters.`
          : '';

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        setTouched({ title: true, artist: true, album: true, language: true, genre: true });
        if (FIELDS.some((f) => (f.req && !v[f.k].trim()) || v[f.k].length > f.max)) return;
        await onSave(v);
        setBase(v);
      }}
    >
      {FIELDS.map((f) => (
        <div className="ad-fld" key={f.k}>
          <label htmlFor={`te-${f.k}`}>
            <span>
              {f.l}
              {f.req ? ' *' : ''}
            </span>
            <span className="ad-mut">
              {v[f.k].length}/{f.max}
            </span>
          </label>
          <input
            id={`te-${f.k}`}
            value={v[f.k]}
            aria-invalid={!!err(f)}
            aria-describedby={`te-${f.k}-e`}
            onChange={(e) => setV({ ...v, [f.k]: e.target.value })}
            onBlur={() => setTouched({ ...touched, [f.k]: true })}
          />
          <span className="ad-err" id={`te-${f.k}-e`} role="alert">
            {err(f)}
          </span>
        </div>
      ))}
      {(
        [
          ['composer', 'Composer'],
          ['lyricist', 'Lyricist'],
          ['producer', 'Producer'],
          ['music_director', 'Music director'],
        ] as const
      ).map(([key, label]) => (
        <div className="ad-fld" key={key}>
          <label htmlFor={`te-${key}`}>{label}</label>
          <input
            id={`te-${key}`}
            value={v.credits[key]}
            onChange={(e) => setV({ ...v, credits: { ...v.credits, [key]: e.target.value } })}
          />
        </div>
      ))}
      <button type="submit" className="ad-btn ad-primary" disabled={!dirty}>
        Save changes
      </button>
    </form>
  );
}
