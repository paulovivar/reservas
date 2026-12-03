import { addDays, hasStarted, type ClubTime } from './clubTime.js';
import { DomainError } from './errors.js';

/** Horario de reservas: el primer bloque empieza a la apertura y el último termina al cierre. */
const BOOKING_HOURS = { opening: 7, closing: 24 } as const;
const BOOKING_HORIZON_DAYS = 7;

export interface Block {
  startTime: string;
  endTime: string;
  status: 'available' | 'reserved';
  started: boolean;
}

export const formatHour = (hour: number): string => `${String(hour).padStart(2, '0')}:00`;

/** Espera HH:00, ya validado en la entrada. */
export const parseStartTime = (startTime: string): number => Number(startTime.slice(0, 2));

export const lastBookableDate = (now: ClubTime): string => addDays(now.date, BOOKING_HORIZON_DAYS);

export const buildBlocks = (date: string, takenHours: number[], now: ClubTime): Block[] =>
  Array.from({ length: BOOKING_HOURS.closing - BOOKING_HOURS.opening }, (_, index) => {
    const hour = BOOKING_HOURS.opening + index;
    return {
      startTime: formatHour(hour),
      endTime: formatHour(hour + 1),
      status: takenHours.includes(hour) ? 'reserved' : 'available',
      started: hasStarted({ date, hour }, now),
    };
  });

const assertWithinHorizon = (date: string, now: ClubTime): void => {
  if (date > lastBookableDate(now)) throw new DomainError('DATE_OUT_OF_RANGE');
};

export const assertBookable = (block: ClubTime, now: ClubTime): void => {
  if (block.hour < BOOKING_HOURS.opening || block.hour >= BOOKING_HOURS.closing) {
    throw new DomainError('OUTSIDE_BOOKING_HOURS');
  }
  if (hasStarted(block, now)) throw new DomainError('PAST_BLOCK');
  assertWithinHorizon(block.date, now);
};

export const assertQueryable = (date: string, now: ClubTime): void => {
  if (date < now.date) {
    throw new DomainError('DATE_OUT_OF_RANGE', 'No puedes consultar fechas pasadas');
  }
  assertWithinHorizon(date, now);
};
