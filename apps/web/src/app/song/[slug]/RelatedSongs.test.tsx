import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { Track } from '@/components/player/types';
import { RelatedSongs } from './RelatedSongs';

afterEach(cleanup);

const relatedTrack: Track = {
  id: '00000000-0000-0000-0000-000000000001',
  publicId: 'abc123def456',
  title: 'Related Song',
  artist: 'Related Artist',
};

describe('RelatedSongs', () => {
  it('renders canonical song links for the related tracks', () => {
    render(<RelatedSongs tracks={[relatedTrack]} />);

    expect(
      screen.getByRole('link', { name: 'Related Song by Related Artist' }).getAttribute('href'),
    ).toBe('/song/related-song-abc123def456');
  });

  it('does not render a legacy URL for a track without a public ID', () => {
    render(<RelatedSongs tracks={[{ ...relatedTrack, publicId: undefined }]} />);

    expect(screen.queryByRole('link')).toBeNull();
  });
});
