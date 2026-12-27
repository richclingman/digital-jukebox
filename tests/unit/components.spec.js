import { mount } from '@vue/test-utils';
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
});
