import { describe, expect, it, vi } from 'vitest';
import { catalogueApi } from './catalogue';

describe('catalogueApi', () => {
  it('requests top artists with language and limit filters', async () => {
    const api = vi.fn().mockResolvedValue({ items: [] });
    await catalogueApi(api).topArtists(['pa', 'hi'], 12);
    expect(api).toHaveBeenCalledWith('/api/artists/top?languages=pa%2Chi&limit=12');
  });

  it('checks a batch of download ids', async () => {
    const api = vi.fn().mockResolvedValue({ removed: ['b'] });
    await catalogueApi(api).checkDownloads(['a', 'b c']);
    expect(api).toHaveBeenCalledWith('/api/downloads/check?id=a&id=b%20c');
  });

  it('uses browse language and genre endpoints', async () => {
    const api = vi.fn().mockResolvedValue({ items: [] });
    const catalogue = catalogueApi(api);
    await catalogue.browseLanguages();
    await catalogue.browseGenres();
    expect(api).toHaveBeenNthCalledWith(1, '/api/browse/languages');
    expect(api).toHaveBeenNthCalledWith(2, '/api/browse/genres');
  });
});
