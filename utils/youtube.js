export const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export const UNAVAILABLE_SONG_LABEL = 'Not currently available';

export function isValidYoutubeIdFormat(id) {
  return typeof id === 'string' && YOUTUBE_ID_PATTERN.test(id.trim());
}

export function youtubeOembedUrl(id) {
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;
  return `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`;
}

export function songUnavailableKey(song, context = {}) {
  const genre = context.genreKey || context.genre || '';
  const year = context.year || '';
  const rank = song?.rank ?? '';
  const title = song?.title ?? '';
  const id = song?.ytVideoId ?? '';
  return `${genre}|${year}|${rank}|${title}|${id}`;
}

export function isSongUnavailable(song, options = {}) {
  if (!song) {
    return true;
  }

  const videoId = typeof song.ytVideoId === 'string' ? song.ytVideoId.trim() : '';
  if (!isValidYoutubeIdFormat(videoId)) {
    return true;
  }

  const unavailableIds = options.unavailableIds;
  if (unavailableIds) {
    const idSet = unavailableIds instanceof Set ? unavailableIds : new Set(unavailableIds);
    if (idSet.has(videoId)) {
      return true;
    }
  }

  const runtimeUnavailableKeys = options.runtimeUnavailableKeys;
  if (runtimeUnavailableKeys) {
    const keySet = runtimeUnavailableKeys instanceof Set
      ? runtimeUnavailableKeys
      : new Set(runtimeUnavailableKeys);
    if (keySet.has(songUnavailableKey(song, options.context))) {
      return true;
    }
    if (videoId && keySet.has(videoId)) {
      return true;
    }
  }

  return false;
}

export function collectUnavailableIds(unavailableCatalog) {
  if (!unavailableCatalog) {
    return [];
  }
  if (Array.isArray(unavailableCatalog)) {
    return unavailableCatalog.filter(Boolean);
  }
  if (Array.isArray(unavailableCatalog.ids)) {
    return unavailableCatalog.ids.filter(Boolean);
  }
  return [];
}
