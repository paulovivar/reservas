import { toClubTime } from '../domain/clubTime.js';
import { DomainError } from '../domain/errors.js';
import type { Clock } from './ports/clock.js';
import type { ReservationRepository } from './ports/reservations.js';

export class CancelReservation {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(userId: string, reservationId: string): Promise<void> {
    const now = toClubTime(this.clock.now());
    if (await this.reservations.cancel(userId, reservationId, now)) return;
    const started = await this.reservations.isActive(userId, reservationId);
    throw new DomainError(started ? 'RESERVATION_STARTED' : 'RESERVATION_NOT_FOUND');
  }
}
