export const PLACEHOLDER_VIDEO_ID = '65AuuFpNFxY';

export const YOUTUBE_PLAYER_VARS = {
  autoplay: 1,
  playsinline: 1,
  rel: 0,
  modestbranding: 1,
  enablejsapi: 1,
  controls: 1,
  fs: 0,
  iv_load_policy: 3,
};

export const YOUTUBE_PRELOAD_VARS = {
  ...YOUTUBE_PLAYER_VARS,
  // Construct the persistent player without starting audio. Playback begins
  // from the resident's song tap via loadVideoById/playVideo.
  autoplay: 0,
};

export const DEFAULT_VOLUME = 80;
export const VOLUME_STEP = 10;
export const SONG_TAP_DEBOUNCE_MS = 300;

export function clampVolume(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return DEFAULT_VOLUME;
  }
  return Math.min(100, Math.max(0, Math.round(numeric)));
}

export function resolvePlayerInstance(videoComponent) {
  const exposed = videoComponent?.player ?? videoComponent;
  if (!exposed) {
    return null;
  }
  if (typeof exposed.playVideo === 'function' || typeof exposed.loadVideoById === 'function') {
    return exposed;
  }
  if (exposed.value && (typeof exposed.value.playVideo === 'function' || typeof exposed.value.loadVideoById === 'function')) {
    return exposed.value;
  }
  return null;
}

export function currentPlayerVideoId(player) {
  try {
    const dataId = player?.getVideoData?.()?.video_id;
    if (dataId) {
      return dataId;
    }
    const url = player?.getVideoUrl?.();
    const match = typeof url === 'string' ? url.match(/[?&]v=([A-Za-z0-9_-]{11})/) : null;
    return match?.[1] || '';
  } catch {
    return '';
  }
}

export function playVideoId(player, videoId) {
  if (!player || !videoId) {
    return false;
  }

  try {
    if (typeof player.unMute === 'function') {
      player.unMute();
    }
    const alreadyLoaded = currentPlayerVideoId(player) === videoId;
    if (!alreadyLoaded) {
      if (typeof player.loadVideoById === 'function') {
        player.loadVideoById(videoId);
      } else if (typeof player.cueVideoById === 'function') {
        player.cueVideoById(videoId);
      }
    }
    if (typeof player.playVideo === 'function') {
      player.playVideo();
    }
    return true;
  } catch {
    return false;
  }
}

export function pausePlayer(player) {
  try {
    player?.pauseVideo?.();
    return true;
  } catch {
    return false;
  }
}

export function stopPlayer(player) {
  try {
    if (typeof player.stopVideo === 'function') {
      player.stopVideo();
    } else {
      player?.pauseVideo?.();
    }
    return true;
  } catch {
    return false;
  }
}

export function setPlayerVolume(player, volume) {
  const next = clampVolume(volume);
  try {
    player?.setVolume?.(next);
    if (next === 0) {
      player?.mute?.();
    } else {
      player?.unMute?.();
    }
    return next;
  } catch {
    return next;
  }
}

export function getPlayerVolume(player, fallback = DEFAULT_VOLUME) {
  try {
    const volume = player?.getVolume?.();
    return Number.isFinite(volume) ? clampVolume(volume) : clampVolume(fallback);
  } catch {
    return clampVolume(fallback);
  }
}

export function shouldIgnoreSongTap(lastTapAt, now = Date.now(), windowMs = SONG_TAP_DEBOUNCE_MS) {
  return Number.isFinite(lastTapAt) && now - lastTapAt < windowMs;
}
