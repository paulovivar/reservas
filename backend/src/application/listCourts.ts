import type { Court, CourtRepository } from './ports/reservations.js';

export class ListCourts {
  constructor(private readonly courts: CourtRepository) {}

  execute(): Promise<Court[]> {
    return this.courts.list();
  }
}
