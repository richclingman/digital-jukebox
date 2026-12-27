import { mount } from '@vue/test-utils';
import { defineComponent, onMounted } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DementiaClock from '../../components/DementiaClock.vue';
import SongButton from '../../components/SongButton.vue';
import Player from '../../components/Player.vue';

describe('DementiaClock', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows 12-hour midnight time and updates on the next minute', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 27, 0, 5, 0));

    const wrapper = mount(DementiaClock, {
      props: {
        location: 'NorthPark Assisted Living',
        city: 'Ozark',
        state: 'Missouri',
      },
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.get('[data-testid="dementia-clock"]').attributes('data-clock-ready')).toBe('true');
    expect(wrapper.get('[data-testid="clock-time"]').text()).toBe('12:05 AM');

    await vi.advanceTimersByTimeAsync(60_000);
    expect(wrapper.get('[data-testid="clock-time"]').text()).toBe('12:06 AM');

    wrapper.unmount();
  });
});

describe('SongButton', () => {
  it('emits the list index rather than rank - 1', async () => {
    const wrapper = mount(SongButton, {
      props: {
        song: { rank: '62', title: 'Orange Colored Sky', artist: 'Danny Kaye' },
        index: 60,
        selected: false,
      },
    });

    await wrapper.get('[data-testid="song-button"]').trigger('click');
    expect(wrapper.emitted('select')[0]).toEqual([60]);
  });

  it('shows a clear unavailable label', () => {
    const wrapper = mount(SongButton, {
      props: {
        song: { rank: '25', title: 'Unavailable Song', artist: 'Someone' },
        index: 24,
        unavailable: true,
      },
    });

    expect(wrapper.get('[data-testid="unavailable-label"]').text()).toBe('Not currently available');
  });

  it('uses a semantic button with aria-pressed and ignores a rapid second tap', async () => {
    const wrapper = mount(SongButton, {
      props: {
        song: { rank: '1', title: 'I Love', artist: 'Tom T. Hall' },
        index: 0,
        selected: true,
      },
    });

    const button = wrapper.get('[data-testid="song-button"]');
    expect(button.element.tagName).toBe('BUTTON');
    expect(button.attributes('aria-pressed')).toBe('true');

    await button.trigger('click');
    await button.trigger('click');
    expect(wrapper.emitted('select')).toHaveLength(1);
  });
});

describe('Player', () => {
  it('shows idle, unavailable, and stubbed playing states', async () => {
    const mountPlayer = (props) => mount(Player, {
      props,
      global: {
        stubs: { ScriptYouTubePlayer: true },
      },
    });

    const idle = mountPlayer({ song: {}, stubPlayer: true });
    expect(idle.get('[data-testid="playback-status"]').text()).toBe('Tap a song to play');

    const unavailable = mountPlayer({
      song: { title: 'Missing Song', artist: 'Nobody', ytVideoId: '' },
      unavailable: true,
      stubPlayer: true,
    });
    expect(unavailable.get('[data-testid="playback-status"]').text()).toBe('Not currently available');

    const playing = mountPlayer({
      song: { title: 'I Love', artist: 'Tom T. Hall', ytVideoId: '65AuuFpNFxY' },
      stubPlayer: true,
    });
    expect(playing.get('[data-testid="playback-status"]').text()).toBe('Now playing');
  });

  it('starts stubbed playback from a single song tap and supports transport controls', async () => {
    const wrapper = mount(Player, {
      props: {
        song: {},
        stubPlayer: true,
        playNonce: 0,
      },
      global: {
        stubs: { ScriptYouTubePlayer: true },
      },
    });

    expect(wrapper.get('[data-testid="playback-status"]').text()).toBe('Tap a song to play');

    await wrapper.setProps({
      song: { title: 'I Love', artist: 'Tom T. Hall', ytVideoId: '65AuuFpNFxY' },
      playNonce: 1,
    });
    expect(wrapper.get('[data-testid="playback-status"]').text()).toBe('Now playing');

    wrapper.vm.pausePlayback();
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="playback-status"]').text()).toBe('Paused');

    wrapper.vm.resumePlayback();
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="playback-status"]').text()).toBe('Now playing');

    wrapper.vm.stopPlayback();
    await wrapper.vm.$nextTick();
    expect(wrapper.get('[data-testid="playback-status"]').text()).toBe('Stopped');

    expect(wrapper.vm.changeVolume(-10)).toBe(70);
    expect(wrapper.vm.changeVolume(50)).toBe(100);
  });

  it('enforces 80% volume when YouTube initially reports 100%', async () => {
    const youtubePlayer = {
      loadVideoById: vi.fn(),
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      stopVideo: vi.fn(),
      setVolume: vi.fn(),
      getVolume: vi.fn(() => 100),
      mute: vi.fn(),
      unMute: vi.fn(),
    };

    const ScriptYouTubePlayer = defineComponent({
      name: 'ScriptYouTubePlayer',
      emits: ['ready'],
      setup(_, { emit, expose }) {
        expose({ player: youtubePlayer });
        onMounted(() => emit('ready'));
        return () => null;
      },
    });

    const wrapper = mount(Player, {
      props: {
        song: { title: 'I Love', artist: 'Tom T. Hall', ytVideoId: '65AuuFpNFxY' },
        stubPlayer: false,
      },
      attachTo: document.body,
      global: {
        stubs: { ScriptYouTubePlayer },
      },
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(youtubePlayer.getVolume).not.toHaveBeenCalled();
    expect(youtubePlayer.setVolume).toHaveBeenCalledWith(80);
    expect(wrapper.vm.volume).toBe(80);
    expect(wrapper.get('[data-testid="volume-readout"]').text()).toBe('Volume 80%');

    wrapper.unmount();
  });
});
