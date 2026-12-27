export const GENRES = [
  { name: 'Top 100', key: 'top-100-songs' },
  { name: 'Country', key: 'country' },
  { name: 'Rock & Roll', key: 'rock' },
  { name: 'R & B', key: 'rnb' },
];

export const DECADES = [1900, 1910, 1920, 1930, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

export const STARTUP_SETTINGS = {
  genreIndex: 1,
  decade: 1970,
  year: 1974,
  location: 'NorthPark Assisted Living',
  city: 'Ozark',
  state: 'Missouri',
};

export function decadeForYear(year) {
  return Math.floor(Number(year) / 10) * 10;
}

export function yearsInDecade(decade) {
  const start = Number(decade);
  return Array.from({ length: 10 }, (_, index) => start + index);
}

export function listDecades(songList, genreKey) {
  return Object.keys(songList?.[genreKey] || {})
    .map((decade) => Number.parseInt(decade, 10))
    .filter((decade) => Number.isFinite(decade))
    .sort((a, b) => a - b);
}

export function listYears(songList, genreKey, decade) {
  return Object.keys(songList?.[genreKey]?.[decade] || {})
    .map((year) => Number.parseInt(year, 10))
    .filter((year) => Number.isFinite(year))
    .sort((a, b) => a - b);
}

export function listSongs(songList, genreKey, decade, year) {
  const songs = songList?.[genreKey]?.[decade]?.[year];
  return Array.isArray(songs) ? songs : [];
}

export function resolveDecade(songList, genreKey, preferredDecade) {
  const validDecades = listDecades(songList, genreKey);
  if (validDecades.includes(Number(preferredDecade))) {
    return Number(preferredDecade);
  }
  return validDecades[0] ?? 0;
}

export function resolveYear(songList, genreKey, decade, preferredYear) {
  const validYears = listYears(songList, genreKey, decade);
  if (validYears.includes(Number(preferredYear))) {
    return Number(preferredYear);
  }
  return validYears[0] ?? 0;
}

export function getSongByIndex(songs, index) {
  if (!Array.isArray(songs) || !Number.isInteger(index) || index < 0 || index >= songs.length) {
    return null;
  }
  return songs[index];
}

export function createBrowseState(songList, {
  genre,
  decade,
  year,
} = {}) {
  const selectedGenre = genre || GENRES[STARTUP_SETTINGS.genreIndex];
  const selectedDecade = resolveDecade(songList, selectedGenre.key, decade ?? STARTUP_SETTINGS.decade);
  const selectedYear = resolveYear(
    songList,
    selectedGenre.key,
    selectedDecade,
    year ?? STARTUP_SETTINGS.year,
  );

  return {
    selectedGenre,
    selectedDecade,
    selectedYear,
    validDecades: listDecades(songList, selectedGenre.key),
    validYears: listYears(songList, selectedGenre.key, selectedDecade),
    years: yearsInDecade(selectedDecade),
    songs: listSongs(songList, selectedGenre.key, selectedDecade, selectedYear),
  };
}

export function createInitialJukeboxState(songList, startup = STARTUP_SETTINGS) {
  const genre = GENRES[startup.genreIndex] || GENRES[0];
  return {
    ...createBrowseState(songList, {
      genre,
      decade: startup.decade,
      year: startup.year,
    }),
    playing: null,
  };
}

export function applyGenreChange(songList, state, genre) {
  if (!genre || state.selectedGenre?.key === genre.key) {
    return state;
  }

  return {
    ...state,
    ...createBrowseState(songList, {
      genre,
      decade: state.selectedDecade,
      year: state.selectedYear,
    }),
    playing: state.playing,
  };
}

export function applyDecadeChange(songList, state, decade) {
  const nextDecade = resolveDecade(songList, state.selectedGenre.key, decade);
  return {
    ...state,
    ...createBrowseState(songList, {
      genre: state.selectedGenre,
      decade: nextDecade,
      year: state.selectedYear,
    }),
    playing: state.playing,
  };
}

export function applyYearChange(songList, state, year) {
  const nextYear = resolveYear(songList, state.selectedGenre.key, state.selectedDecade, year);
  return {
    ...state,
    ...createBrowseState(songList, {
      genre: state.selectedGenre,
      decade: state.selectedDecade,
      year: nextYear,
    }),
    playing: state.playing,
  };
}

export function applySongSelection(state, index) {
  const song = getSongByIndex(state.songs, index);
  if (!song) {
    return state;
  }

  return {
    ...state,
    playing: {
      song,
      index,
      genreKey: state.selectedGenre.key,
      genreName: state.selectedGenre.name,
      decade: state.selectedDecade,
      year: state.selectedYear,
    },
  };
}

export function playingIndexInCurrentList(state) {
  const playing = state.playing;
  if (!playing) {
    return -1;
  }
  if (playing.genreKey !== state.selectedGenre.key || playing.year !== state.selectedYear) {
    return -1;
  }
  return playing.index;
}
