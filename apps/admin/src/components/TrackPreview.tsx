'use client';

import { useState } from 'react';
import { useMe } from '@/components/MeProvider';

/** Plays one song with the browser's own controls; the admin app has no player. */
export function TrackPreview({ trackId }: { trackId: string }) {
  const { api } = useMe();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      setUrl((await api<{ url: string }>(`/api/tracks/${trackId}/play`)).url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The song could not be played.');
    }
  }

  if (url) return <audio controls autoPlay src={url} />;
  return (
    <>
      <button className="btn btn-secondary" type="button" onClick={() => void load()}>
        Play full song
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </>
  );
}
