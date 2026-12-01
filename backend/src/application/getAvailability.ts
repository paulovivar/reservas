import { toClubTime } from '../domain/clubTime.js';
import { assertQueryable, buildBlocks, lastBookableDate, type Block } from '../domain/slots.js';
import { findCourt } from './findCourt.js';
import type { Clock } from './ports/clock.js';
import type { CourtRepository, ReservationRepository } from './ports/reservations.js';

export interface Availability {
  courtId: number;
  date: string;
  minDate: string;
  maxDate: string;
  blocks: Block[];
}

export class GetAvailability {
  constructor(
    private readonly courts: CourtRepository,
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(courtId: number, requestedDate?: string): Promise<Availability> {
    await findCourt(this.courts, courtId);
    const now = toClubTime(this.clock.now());
    const date = requestedDate ?? now.date;
    assertQueryable(date, now);
    const takenHours = await this.reservations.takenHours(courtId, date);
    return {
      courtId,
      date,
      minDate: now.date,
      maxDate: lastBookableDate(now),
      blocks: buildBlocks(date, takenHours, now),
    };
  }
}
