import { describe, expect, it } from 'vitest';
import {
  formatClockTime,
  getClockSnapshot,
  getPartOfDay,
  millisecondsUntilNextMinute,
} from '../../utils/clock.js';

describe('clock formatting', () => {
  it('formats midnight as 12:xx AM', () => {
    expect(formatClockTime(new Date(2026, 11, 27, 0, 5, 0))).toBe('12:05 AM');
    expect(formatClockTime(new Date(2026, 11, 27, 0, 0, 0))).toBe('12:00 AM');
  });

  it('formats noon as 12:xx PM', () => {
    expect(formatClockTime(new Date(2026, 11, 27, 12, 0, 0))).toBe('12:00 PM');
    expect(formatClockTime(new Date(2026, 11, 27, 12, 30, 0))).toBe('12:30 PM');
  });

  it('formats morning and evening hours accurately', () => {
    expect(formatClockTime(new Date(2026, 11, 27, 1, 7, 0))).toBe('1:07 AM');
    expect(formatClockTime(new Date(2026, 11, 27, 11, 9, 0))).toBe('11:09 AM');
    expect(formatClockTime(new Date(2026, 11, 27, 13, 7, 0))).toBe('1:07 PM');
    expect(formatClockTime(new Date(2026, 11, 27, 23, 59, 0))).toBe('11:59 PM');
  });

  it('labels parts of day at the boundaries', () => {
    expect(getPartOfDay(0)).toBe('Night');
    expect(getPartOfDay(5)).toBe('Night');
    expect(getPartOfDay(6)).toBe('Morning');
    expect(getPartOfDay(11)).toBe('Morning');
    expect(getPartOfDay(12)).toBe('Afternoon');
    expect(getPartOfDay(17)).toBe('Afternoon');
    expect(getPartOfDay(18)).toBe('Evening');
    expect(getPartOfDay(21)).toBe('Evening');
    expect(getPartOfDay(22)).toBe('Night');
  });

  it('builds a full snapshot and next-minute delay', () => {
    const date = new Date(2026, 11, 27, 0, 5, 12, 250);
    const snapshot = getClockSnapshot(date);
    expect(snapshot.time).toBe('12:05 AM');
    expect(snapshot.dayOfWeek).toBe('Sunday');
    expect(snapshot.partOfDay).toBe('Night');
    expect(snapshot.date).toContain('December 27, 2026');
    expect(millisecondsUntilNextMinute(date)).toBe(47_750);
  });

  it('formats using the runtime local timezone rather than a baked UTC clock', () => {
    const localMorning = new Date(2026, 11, 27, 8, 15, 0);
    expect(formatClockTime(localMorning)).toBe('8:15 AM');
    expect(getClockSnapshot(localMorning).partOfDay).toBe('Morning');
  });
});
