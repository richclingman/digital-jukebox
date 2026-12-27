import { describe, expect, it } from 'vitest';
import { canPage, pageScrollOffset } from '../../utils/paging.js';

describe('song list paging', () => {
  it('pages down and up by most of the visible list height', () => {
    expect(pageScrollOffset({
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 1600,
      direction: 'down',
    })).toBe(360);

    expect(pageScrollOffset({
      scrollTop: 360,
      clientHeight: 400,
      scrollHeight: 1600,
      direction: 'up',
    })).toBe(0);
  });

  it('reports whether more songs remain above or below', () => {
    expect(canPage({
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 1600,
      direction: 'up',
    })).toBe(false);
    expect(canPage({
      scrollTop: 0,
      clientHeight: 400,
      scrollHeight: 1600,
      direction: 'down',
    })).toBe(true);
    expect(canPage({
      scrollTop: 1200,
      clientHeight: 400,
      scrollHeight: 1600,
      direction: 'down',
    })).toBe(false);
  });
});
