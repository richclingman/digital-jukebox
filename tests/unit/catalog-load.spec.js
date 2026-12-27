import { describe, expect, it } from 'vitest';
import { CATALOG_URL, UNAVAILABLE_CATALOG_URL, catalogLoadErrorMessage } from '../../utils/catalog.js';

describe('catalog loading helpers', () => {
  it('fetches the catalog from static public JSON rather than a JS bundle path', () => {
    expect(CATALOG_URL).toBe('/data/songList.json');
    expect(UNAVAILABLE_CATALOG_URL).toBe('/data/unavailableYoutubeIds.json');
  });

  it('returns a clear error message when the catalog cannot be loaded', () => {
    expect(catalogLoadErrorMessage(new Error('network'))).toBe('Could not load songs. Please try again.');
  });
});
