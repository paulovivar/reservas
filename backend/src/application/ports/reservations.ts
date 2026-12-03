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
  /**
   * Valida y escribe de forma atómica; devuelve el id. Lanza, en este orden de precedencia:
   * USER_COURT_TAKEN (reserva propia no terminada en esa cancha), USER_SLOT_TAKEN, COURT_TAKEN.
   */
  create(userId: string, slot: Slot, now: ClubTime): Promise<string>;
  /** Reserva activa del usuario en la cancha cuyo bloque no ha terminado, o null. */
  activeOnCourt(userId: string, courtId: number, now: ClubTime): Promise<Slot | null>;
  /** Reservas activas del usuario, por fecha y hora ascendentes. */
  listActive(userId: string): Promise<Reservation[]>;
  /** Cancela solo si es propia, está activa y no ha iniciado; devuelve si lo hizo. */
  cancel(userId: string, reservationId: string, now: ClubTime): Promise<boolean>;
  isActive(userId: string, reservationId: string): Promise<boolean>;
}
