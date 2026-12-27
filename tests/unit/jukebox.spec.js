import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GENRES,
  STARTUP_SETTINGS,
  applyDecadeChange,
  applyGenreChange,
  applySongSelection,
  applyYearChange,
  createInitialJukeboxState,
  getSongByIndex,
  playingIndexInCurrentList,
} from '../../utils/jukebox.js';

const songList = JSON.parse(readFileSync(resolve('static/data/songList.json'), 'utf8'));

describe('jukebox selection and navigation', () => {
  it('starts on Country / 1970s / 1974', () => {
    const state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    expect(state.selectedGenre.key).toBe('country');
    expect(state.selectedDecade).toBe(1970);
    expect(state.selectedYear).toBe(1974);
    expect(state.songs[0].title).toBe('I Love');
    expect(state.playing).toBeNull();
  });

  it('reloads the song list when switching genres with the same valid decade and year', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    expect(state.songs[0].title).toBe('I Love');

    state = applyGenreChange(songList, state, GENRES[0]);
    expect(state.selectedGenre.key).toBe('top-100-songs');
    expect(state.selectedDecade).toBe(1970);
    expect(state.selectedYear).toBe(1974);
    expect(state.songs[0].title).toBe('Kung Fu Fighting');
  });

  it('falls back when the current decade or year is invalid in the new genre', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    state = applyDecadeChange(songList, state, 1940);
    state = applyYearChange(songList, state, 1944);
    expect(state.selectedYear).toBe(1944);

    state = applyGenreChange(songList, state, GENRES[2]);
    expect(state.selectedGenre.key).toBe('rock');
    expect(state.selectedDecade).toBe(1950);
    expect(state.validYears).toContain(state.selectedYear);
    expect(state.songs.length).toBeGreaterThan(0);
    expect(state.songs[0].title).not.toBe(songList.country[1940][1944][0].title);
  });

  it('falls back to a valid year when the preferred year is missing', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    state = applyGenreChange(songList, state, GENRES[2]);
    state = applyDecadeChange(songList, state, 1950);
    expect(state.validYears).toEqual([1955, 1956, 1957, 1958, 1959]);
    expect(state.selectedYear).toBe(1955);
  });

  it('keeps the current song playing while browsing other genres, decades, and years', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    state = applySongSelection(state, 0);
    const playingTitle = state.playing.song.title;

    state = applyGenreChange(songList, state, GENRES[0]);
    expect(state.playing.song.title).toBe(playingTitle);
    expect(state.songs[0].title).toBe('Kung Fu Fighting');
    expect(playingIndexInCurrentList(state)).toBe(-1);

    state = applyDecadeChange(songList, state, 1950);
    state = applyYearChange(songList, state, 1951);
    expect(state.playing.song.title).toBe(playingTitle);
    expect(state.selectedYear).toBe(1951);
  });
});

describe('song indexing', () => {
  it('selects songs by list index rather than rank', () => {
    const songs = songList['top-100-songs'][1950][1951];
    expect(songs).toHaveLength(99);
    expect(songs[60].rank).toBe('62');
    expect(songs[60].title).toBe('Orange Colored Sky');
    expect(getSongByIndex(songs, 60).title).toBe('Orange Colored Sky');
    expect(getSongByIndex(songs, Number(songs[60].rank) - 1).title).toBe('My Truly Truly Fair');
  });

  it('selects the tapped duplicate-rank song in rock/2012', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    state = applyGenreChange(songList, state, GENRES[2]);
    state = applyDecadeChange(songList, state, 2010);
    state = applyYearChange(songList, state, 2012);

    expect(state.songs[97].rank).toBe('98');
    expect(state.songs[98].rank).toBe('98');
    expect(state.songs[97].title).toBe('Settle Down');
    expect(state.songs[98].title).toBe('Soldiers');

    state = applySongSelection(state, 98);
    expect(state.playing.song.title).toBe('Soldiers');
    expect(playingIndexInCurrentList(state)).toBe(98);
  });

  it('selects the tapped duplicate-rank song in rnb/2020', () => {
    let state = createInitialJukeboxState(songList, STARTUP_SETTINGS);
    state = applyGenreChange(songList, state, GENRES[3]);
    state = applyDecadeChange(songList, state, 2020);
    state = applyYearChange(songList, state, 2020);

    expect(state.songs[86].title).toBe('Bigger Than Life');
    expect(state.songs[87].title).toBe('Hot Girl Bummer');
    state = applySongSelection(state, 87);
    expect(state.playing.song.title).toBe('Hot Girl Bummer');
  });
});
