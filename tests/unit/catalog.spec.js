import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isValidYoutubeIdFormat } from '../../utils/youtube.js';

const songList = JSON.parse(readFileSync(resolve('static/data/songList.json'), 'utf8'));

describe('catalog integrity', () => {
  it('contains the four expected genres with nested decade/year song lists', () => {
    expect(Object.keys(songList)).toEqual(['top-100-songs', 'rock', 'country', 'rnb']);

    for (const [genre, decades] of Object.entries(songList)) {
      expect(Object.keys(decades).length).toBeGreaterThan(0);
      for (const years of Object.values(decades)) {
        for (const songs of Object.values(years)) {
          expect(Array.isArray(songs)).toBe(true);
          expect(songs.length).toBeGreaterThan(0);
          for (const song of songs) {
            expect(song.title).toBeTruthy();
            expect(song.artist).toBeTruthy();
            expect(song.rank).toBeTruthy();
          }
        }
      }
      expect(genre).toBeTruthy();
    }
  });

  it('documents known rank gaps and duplicate ranks used by regression tests', () => {
    const y1951 = songList['top-100-songs'][1950][1951];
    expect(y1951.some((song) => song.rank === '61')).toBe(false);
    expect(y1951[60].title).toBe('Orange Colored Sky');

    const rock2012 = songList.rock[2010][2012];
    expect(rock2012.filter((song) => song.rank === '98')).toHaveLength(2);

    const rnb2020 = songList.rnb[2020][2020];
    expect(rnb2020.filter((song) => song.rank === '87')).toHaveLength(2);
  });

  it('keeps songs with missing YouTube IDs in the catalog', () => {
    const missing = [];
    for (const [genre, decades] of Object.entries(songList)) {
      for (const years of Object.values(decades)) {
        for (const [year, songs] of Object.entries(years)) {
          for (const song of songs) {
            if (!isValidYoutubeIdFormat(song.ytVideoId)) {
              missing.push(`${genre}/${year}#${song.rank}`);
            }
          }
        }
      }
    }

    expect(missing).toEqual([
      'top-100-songs/1907#14',
      'top-100-songs/1910#19',
      'rnb/1950#93',
      'rnb/1951#75',
      'rnb/1985#25',
    ]);
  });
});
