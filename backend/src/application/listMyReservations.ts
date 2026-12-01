import { hasEnded, toClubTime } from '../domain/clubTime.js';
import type { Clock } from './ports/clock.js';
import type { CourtRepository, Reservation, ReservationRepository } from './ports/reservations.js';
import { toReservationView, type ReservationView } from './reservationView.js';

export interface MyReservations {
  upcoming: ReservationView[];
  history: ReservationView[];
}

export class ListMyReservations {
  constructor(
    private readonly courts: CourtRepository,
    private readonly reservations: ReservationRepository,
    private readonly clock: Clock,
  ) {}

  async execute(userId: string): Promise<MyReservations> {
    const now = toClubTime(this.clock.now());
    const names = new Map((await this.courts.list()).map(({ id, name }) => [id, name]));
    const active = await this.reservations.listActive(userId);
    const ended = (item: Reservation) => hasEnded({ date: item.date, hour: item.startHour }, now);
    const view = (item: Reservation) =>
      toReservationView({ ...item, courtName: names.get(item.courtId) ?? '' }, now);
    return {
      upcoming: active.filter((item) => !ended(item)).map(view),
      history: active.filter(ended).reverse().map(view),
    };
  }
}
