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
  const at = (startTime: string) => blocks.find((block) => block.startTime === startTime);

  it('genera 17 bloques consecutivos de 07:00 a 24:00', () => {
    expect(blocks).toHaveLength(17);
    expect(blocks[0]).toMatchObject({ startTime: '07:00', endTime: '08:00' });
    expect(blocks.at(-1)).toMatchObject({ startTime: '23:00', endTime: '24:00' });
    expect(at('06:00')).toBeUndefined();
  });

  it('conserva el estado real en los bloques iniciados', () => {
    expect(at('12:00')).toMatchObject({ status: 'available', started: true });
    expect(at('13:00')).toMatchObject({ status: 'reserved', started: true });
    expect(at('14:00')).toMatchObject({ status: 'available', started: true });
    expect(at('15:00')).toMatchObject({ status: 'available', started: false });
    expect(at('20:00')).toMatchObject({ status: 'reserved', started: false });
  });
});

describe('assertBookable', () => {
  it.each([
    ['2026-12-01', 15],
    ['2026-12-02', 7],
    ['2026-12-08', 23],
  ])('acepta %s %i', (date, hour) => {
    expect(() => assertBookable({ date, hour }, now)).not.toThrow();
  });

  it.each([
    ['2026-12-01', 14, 'PAST_BLOCK'],
    ['2026-11-30', 23, 'PAST_BLOCK'],
    ['2026-12-09', 7, 'DATE_OUT_OF_RANGE'],
    ['2026-12-02', 6, 'OUTSIDE_BOOKING_HOURS'],
    ['2026-12-02', 0, 'OUTSIDE_BOOKING_HOURS'],
    ['2026-12-01', 5, 'OUTSIDE_BOOKING_HOURS'],
    ['2026-12-09', 0, 'OUTSIDE_BOOKING_HOURS'],
  ])('rechaza %s %i con %s', (date, hour, code) => {
    expect(() => assertBookable({ date, hour }, now)).toThrow(expect.objectContaining({ code }));
  });

  it('explica el horario permitido', () => {
    expect(() => assertBookable({ date: '2026-12-02', hour: 6 }, now)).toThrow(
      'Solo se puede reservar de 07:00 a 24:00',
    );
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
