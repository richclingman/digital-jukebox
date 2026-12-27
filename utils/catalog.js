export const CATALOG_URL = '/data/songList.json';
export const UNAVAILABLE_CATALOG_URL = '/data/unavailableYoutubeIds.json';

export function catalogLoadErrorMessage(error) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'No internet connection';
  }
  if (error?.message) {
    return 'Could not load songs. Please try again.';
  }
  return 'Could not load songs. Please try again.';
}
