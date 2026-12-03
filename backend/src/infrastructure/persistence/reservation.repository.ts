import { Injectable } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import type {
  Reservation,
  ReservationRepository,
  Slot,
} from '../../application/ports/reservations.js';
import type { ClubTime } from '../../domain/clubTime.js';
import { DomainError, type ErrorCode } from '../../domain/errors.js';
import { violatedUnique } from './pgErrors.js';
import { ReservationEntity } from './reservation.entity.js';

@Injectable()
export class TypeOrmReservationRepository implements ReservationRepository {
  constructor(private readonly dataSource: DataSource) {}

  async takenHours(courtId: number, date: string): Promise<number[]> {
    const rows = await this.dataSource.manager.find(ReservationEntity, {
      select: { startHour: true },
      where: { courtId, date, status: 'active' },
    });
    return rows.map(({ startHour }) => startHour);
  }

  async create(userId: string, slot: Slot, now: ClubTime): Promise<string> {
    try {
      return await this.dataSource.transaction('READ COMMITTED', async (manager) => {
        // Serializa las reservas de este usuario: el límite por cancha depende de la hora y
        // ningún índice lo garantiza (research.md R11).
        await manager.query('SELECT id FROM app_user WHERE id = $1 FOR UPDATE', [userId]);
        const conflict = await this.findConflict(manager, userId, slot, now);
        if (conflict) throw new DomainError(conflict);
        const result = await manager.insert(ReservationEntity, { userId, ...slot });
        return result.identifiers[0].id as string;
      });
    } catch (error) {
      const constraint = violatedUnique(error);
      if (constraint === undefined) throw error;
      // PostgreSQL informa una sola restricción; se reclasifica para dar siempre el mismo mensaje.
      const conflict = await this.findConflict(this.dataSource.manager, userId, slot, now);
      throw new DomainError(
        conflict ?? (constraint === 'ux_reservation_user_slot' ? 'USER_SLOT_TAKEN' : 'COURT_TAKEN'),
      );
    }
  }

  activeOnCourt(userId: string, courtId: number, now: ClubTime): Promise<Slot | null> {
    return this.notEnded(this.dataSource.manager, userId, courtId, now).getOne();
  }

  listActive(userId: string): Promise<Reservation[]> {
    return this.dataSource.manager.find(ReservationEntity, {
      where: { userId, status: 'active' },
      order: { date: 'ASC', startHour: 'ASC' },
    });
  }

  async cancel(userId: string, reservationId: string, now: ClubTime): Promise<boolean> {
    const result = await this.dataSource.manager
      .createQueryBuilder()
      .update(ReservationEntity)
      .set({ status: 'cancelled' })
      .where('id = :reservationId AND user_id = :userId', { reservationId, userId })
      .andWhere(`status = 'active' AND (date, start_hour) > (:date, :hour)`, now)
      .execute();
    return result.affected === 1;
  }

  isActive(userId: string, reservationId: string): Promise<boolean> {
    return this.dataSource.manager.existsBy(ReservationEntity, {
      id: reservationId,
      userId,
      status: 'active',
    });
  }

  /** Reservas activas del usuario en la cancha cuyo bloque no ha terminado. */
  private notEnded(manager: EntityManager, userId: string, courtId: number, now: ClubTime) {
    return manager
      .createQueryBuilder(ReservationEntity, 'r')
      .select(['r.courtId', 'r.date', 'r.startHour'])
      .where("r.user_id = :userId AND r.court_id = :courtId AND r.status = 'active'", {
        userId,
        courtId,
      })
      .andWhere('(r.date, r.start_hour) >= (:date, :hour)', now)
      .orderBy('r.date')
      .addOrderBy('r.start_hour');
  }

  private async findConflict(
    manager: EntityManager,
    userId: string,
    { courtId, date, startHour }: Slot,
    now: ClubTime,
  ): Promise<ErrorCode | undefined> {
    if (await this.notEnded(manager, userId, courtId, now).getExists()) return 'USER_COURT_TAKEN';
    const active = { date, startHour, status: 'active' as const };
    if (await manager.existsBy(ReservationEntity, { ...active, userId })) return 'USER_SLOT_TAKEN';
    if (await manager.existsBy(ReservationEntity, { ...active, courtId })) return 'COURT_TAKEN';
    return undefined;
  }
}
