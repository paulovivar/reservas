import type { ClubTime } from '../../domain/clubTime.js';

export interface Court {
  id: number;
  name: string;
}

export interface Slot {
  courtId: number;
  date: string;
  startHour: number;
}

export interface Reservation extends Slot {
  id: string;
}

export interface CourtRepository {
  /** Las 5 canchas, ordenadas por id. */
  list(): Promise<Court[]>;
}

export interface ReservationRepository {
  takenHours(courtId: number, date: string): Promise<number[]>;
  /** Valida y escribe de forma atómica. Lanza USER_SLOT_TAKEN o COURT_TAKEN. Devuelve el id. */
  create(userId: string, slot: Slot): Promise<string>;
  /** Reservas activas del usuario, por fecha y hora ascendentes. */
  listActive(userId: string): Promise<Reservation[]>;
  /** Cancela solo si es propia, está activa y no ha iniciado; devuelve si lo hizo. */
  cancel(userId: string, reservationId: string, now: ClubTime): Promise<boolean>;
  isActive(userId: string, reservationId: string): Promise<boolean>;
}
