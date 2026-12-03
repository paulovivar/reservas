import { toClubTime } from '../domain/clubTime.js';
import { assertBookable } from '../domain/slots.js';
import { findCourt } from './findCourt.js';
import type { Clock } from './ports/clock.js';
import type { CourtRepository, ReservationRepository, Slot } from './ports/reservations.js';
import { toReservationView, type ReservationView } from './reservationView.js';

export class CreateReservation {
  constructor(
    private readonly courts: CourtRepository,
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(userId: string, slot: Slot): Promise<ReservationView> {
    const court = await findCourt(this.courts, slot.courtId);
    const now = toClubTime(this.clock.now());
    assertBookable({ date: slot.date, hour: slot.startHour }, now);
    const id = await this.reservations.create(userId, slot, now);
    return toReservationView({ ...slot, id, courtName: court.name }, now);
  }
}
