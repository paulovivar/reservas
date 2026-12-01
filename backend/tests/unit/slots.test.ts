import { describe, expect, it } from 'vitest';
import {
  assertBookable,
  assertQueryable,
  buildBlocks,
  formatHour,
  parseStartTime,
} from '../../src/domain/slots.js';

const now = { date: '2026-12-01', hour: 14 };

describe('buildBlocks', () => {
  const blocks = buildBlocks('2026-12-01', [13, 20], now);

  it('genera 24 bloques consecutivos de 00:00 a 24:00', () => {
    expect(blocks).toHaveLength(24);
    expect(blocks[0]).toMatchObject({ startTime: '00:00', endTime: '01:00' });
    expect(blocks[23]).toMatchObject({ startTime: '23:00', endTime: '24:00' });
  });

  it('conserva el estado real en los bloques iniciados', () => {
    expect(blocks[12]).toMatchObject({ status: 'available', started: true });
    expect(blocks[13]).toMatchObject({ status: 'reserved', started: true });
    expect(blocks[14]).toMatchObject({ status: 'available', started: true });
    expect(blocks[15]).toMatchObject({ status: 'available', started: false });
    expect(blocks[20]).toMatchObject({ status: 'reserved', started: false });
  });
});

describe('assertBookable', () => {
  it.each([
    ['2026-12-01', 15],
    ['2026-12-08', 23],
  ])('acepta %s %i', (date, hour) => {
    expect(() => assertBookable({ date, hour }, now)).not.toThrow();
  });

  it.each([
    ['2026-12-01', 14, 'PAST_BLOCK'],
    ['2026-11-30', 23, 'PAST_BLOCK'],
    ['2026-12-09', 0, 'DATE_OUT_OF_RANGE'],
  ])('rechaza %s %i con %s', (date, hour, code) => {
    expect(() => assertBookable({ date, hour }, now)).toThrow(expect.objectContaining({ code }));
  });
});

describe('assertQueryable', () => {
  it.each(['2026-12-01', '2026-12-08'])('acepta %s', (date) => {
    expect(() => assertQueryable(date, now)).not.toThrow();
  });

  it.each([
    ['2026-11-30', 'No puedes consultar fechas pasadas'],
    ['2026-12-09', 'Solo puedes reservar hasta 7 días por adelantado'],
  ])('rechaza %s', (date, message) => {
    expect(() => assertQueryable(date, now)).toThrow(
      expect.objectContaining({ code: 'DATE_OUT_OF_RANGE', message }),
    );
  });
});

it('convierte horas', () => {
  expect(formatHour(0)).toBe('00:00');
  expect(formatHour(24)).toBe('24:00');
  expect(parseStartTime('09:00')).toBe(9);
});
