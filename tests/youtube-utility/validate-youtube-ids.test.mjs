import assert from 'node:assert/strict';
import test from 'node:test';
import { checkYoutubeId, collectSongs, validateSongs } from '../../scripts/validate-youtube-ids.mjs';

const catalog = {
  country: {
    1970: {
      1974: [
        { rank: '1', title: 'I Love', artist: 'Tom T. Hall', ytVideoId: '65AuuFpNFxY' },
        { rank: '2', title: 'Missing', artist: 'Nobody', ytVideoId: '' },
      ],
    },
  },
};

test('collectSongs filters by genre, year, and limit', () => {
  const songs = collectSongs(catalog, { genre: 'country', year: 1974, limit: 1 });
  assert.equal(songs.length, 1);
  assert.equal(songs[0].title, 'I Love');
});

test('checkYoutubeId treats oEmbed success and missing IDs correctly', async () => {
  const missing = await checkYoutubeId('');
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'missing-id');

  const ok = await checkYoutubeId('65AuuFpNFxY', {
    fetchImpl: async () => ({ status: 200 }),
  });
  assert.equal(ok.ok, true);

  const gone = await checkYoutubeId('xxxxxxxxxxx', {
    fetchImpl: async () => ({ status: 404 }),
    retries: 0,
  });
  assert.equal(gone.ok, false);
});

test('validateSongs records missing IDs and failed oEmbed lookups', async () => {
  const songs = collectSongs(catalog);
  const report = await validateSongs(songs, {
    delayMs: 0,
    fetchImpl: async (url) => ({
      status: String(url).includes('65AuuFpNFxY') ? 200 : 404,
    }),
  });

  assert.equal(report.songs.length, 1);
  assert.equal(report.songs[0].reason, 'missing-id');
});
