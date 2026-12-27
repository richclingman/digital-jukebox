import { describe, expect, it } from 'vitest';
import {
  collectUnavailableIds,
  isSongUnavailable,
  isValidYoutubeIdFormat,
} from '../../utils/youtube.js';

describe('unavailable song handling', () => {
  it('treats missing or malformed YouTube IDs as unavailable', () => {
    expect(isValidYoutubeIdFormat('')).toBe(false);
    expect(isValidYoutubeIdFormat('short')).toBe(false);
    expect(isValidYoutubeIdFormat('KaFtsqU2V6U')).toBe(true);
    expect(isSongUnavailable({ title: 'No ID', ytVideoId: '' })).toBe(true);
    expect(isSongUnavailable({ title: 'Bad ID', ytVideoId: 'nope' })).toBe(true);
    expect(isSongUnavailable({ title: 'Playable', ytVideoId: 'KaFtsqU2V6U' })).toBe(false);
  });

  it('honors catalog and runtime unavailable flags', () => {
    const song = { title: 'Too Young', rank: '1', ytVideoId: 'KaFtsqU2V6U' };
    expect(isSongUnavailable(song, { unavailableIds: ['KaFtsqU2V6U'] })).toBe(true);
    expect(isSongUnavailable(song, {
      runtimeUnavailableKeys: new Set(['KaFtsqU2V6U']),
    })).toBe(true);
    expect(collectUnavailableIds({ ids: ['abc', ''] })).toEqual(['abc']);
  });
});
