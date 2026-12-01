import { describe, expect, it } from 'vitest';
import { addDays, hasEnded, hasStarted, toClubTime } from '../../src/domain/clubTime.js';

describe('toClubTime', () => {
  it.each([
    ['2026-12-01T04:59:59Z', '2026-11-30', 23],
    ['2026-12-01T05:00:00Z', '2026-12-01', 0],
    ['2026-12-01T19:20:00Z', '2026-12-01', 14],
    ['2027-01-01T03:00:00Z', '2026-12-31', 22],
  ])('%s es %s a las %i', (instant, date, hour) => {
    expect(toClubTime(new Date(instant))).toEqual({ date, hour });
  });
});

describe('inicio y fin de bloque', () => {
  const now = { date: '2026-12-01', hour: 14 };
  it.each([
    ['2026-12-01', 13, true, true],
    ['2026-12-01', 14, true, false],
    ['2026-12-01', 15, false, false],
    ['2026-11-30', 23, true, true],
    ['2026-12-02', 0, false, false],
  ])('%s %i', (date, hour, started, ended) => {
    expect(hasStarted({ date, hour }, now)).toBe(started);
    expect(hasEnded({ date, hour }, now)).toBe(ended);
  });
});

describe('addDays', () => {
  it.each([
    ['2026-12-01', '2026-12-08'],
    ['2026-11-28', '2026-12-05'],
    ['2026-12-28', '2027-01-04'],
    ['2028-02-25', '2028-03-03'],
  ])('%s + 7 = %s', (from, to) => {
    expect(addDays(from, 7)).toBe(to);
  });
});
