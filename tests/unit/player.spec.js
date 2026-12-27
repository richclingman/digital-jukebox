import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_VOLUME,
  YOUTUBE_PLAYER_VARS,
  YOUTUBE_PRELOAD_VARS,
  clampVolume,
  getPlayerVolume,
  pausePlayer,
  playVideoId,
  resolvePlayerInstance,
  setPlayerVolume,
  shouldIgnoreSongTap,
  stopPlayer,
} from '../../utils/player.js';

function mockPlayer(overrides = {}) {
  return {
    loadVideoById: vi.fn(),
    playVideo: vi.fn(),
    pauseVideo: vi.fn(),
    stopVideo: vi.fn(),
    setVolume: vi.fn(),
    getVolume: vi.fn(() => 80),
    mute: vi.fn(),
    unMute: vi.fn(),
    ...overrides,
  };
}

describe('YouTube player helpers', () => {
  it('requests autoplay-friendly player vars', () => {
    expect(YOUTUBE_PLAYER_VARS).toMatchObject({
      autoplay: 1,
      playsinline: 1,
      rel: 0,
      modestbranding: 1,
    });
    expect(YOUTUBE_PRELOAD_VARS.autoplay).toBe(0);
    expect(YOUTUBE_PRELOAD_VARS.playsinline).toBe(1);
  });

  it('loads and plays a video on a persistent player instance', () => {
    const player = mockPlayer();
    expect(playVideoId(player, '65AuuFpNFxY')).toBe(true);
    expect(player.unMute).toHaveBeenCalled();
    expect(player.loadVideoById).toHaveBeenCalledWith('65AuuFpNFxY');
    expect(player.playVideo).toHaveBeenCalled();
  });

  it('plays the already cued video without reloading it', () => {
    const player = mockPlayer({
      getVideoData: () => ({ video_id: '65AuuFpNFxY' }),
    });
    expect(playVideoId(player, '65AuuFpNFxY')).toBe(true);
    expect(player.loadVideoById).not.toHaveBeenCalled();
    expect(player.playVideo).toHaveBeenCalled();
  });

  it('unwraps a Vue ref-style exposed player', () => {
    const player = mockPlayer();
    expect(resolvePlayerInstance({ player: { value: player } })).toBe(player);
    expect(resolvePlayerInstance({ player })).toBe(player);
  });

  it('supports pause, stop, and volume changes', () => {
    const player = mockPlayer();
    pausePlayer(player);
    stopPlayer(player);
    expect(player.pauseVideo).toHaveBeenCalled();
    expect(player.stopVideo).toHaveBeenCalled();
    expect(setPlayerVolume(player, 140)).toBe(100);
    expect(player.setVolume).toHaveBeenCalledWith(100);
    expect(getPlayerVolume(player)).toBe(80);
    expect(clampVolume('nope')).toBe(DEFAULT_VOLUME);
  });

  it('applies the 80% default even when YouTube initially reports 100%', () => {
    const player = mockPlayer({
      getVolume: vi.fn(() => 100),
    });

    expect(getPlayerVolume(player)).toBe(100);
    expect(setPlayerVolume(player, DEFAULT_VOLUME)).toBe(80);
    expect(player.setVolume).toHaveBeenCalledWith(80);
  });

  it('debounces accidental rapid song taps', () => {
    expect(shouldIgnoreSongTap(1000, 1200)).toBe(true);
    expect(shouldIgnoreSongTap(1000, 1400)).toBe(false);
    expect(shouldIgnoreSongTap(null, 1400)).toBe(false);
  });
});
