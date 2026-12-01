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

  async create(userId: string, slot: Slot): Promise<string> {
    try {
      return await this.dataSource.transaction('READ COMMITTED', async (manager) => {
        const conflict = await this.findConflict(manager, userId, slot);
        if (conflict) throw new DomainError(conflict);
        const result = await manager.insert(ReservationEntity, { userId, ...slot });
        return result.identifiers[0].id as string;
      });
    } catch (error) {
      const constraint = violatedUnique(error);
      if (constraint === undefined) throw error;
      // PostgreSQL informa una sola restricción; se reclasifica para dar siempre el mismo mensaje.
      const conflict = await this.findConflict(this.dataSource.manager, userId, slot);
      throw new DomainError(
        conflict ?? (constraint === 'ux_reservation_user_slot' ? 'USER_SLOT_TAKEN' : 'COURT_TAKEN'),
      );
    }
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

  private async findConflict(
    manager: EntityManager,
    userId: string,
    { courtId, date, startHour }: Slot,
  ): Promise<ErrorCode | undefined> {
    const active = { date, startHour, status: 'active' as const };
    if (await manager.existsBy(ReservationEntity, { ...active, userId })) return 'USER_SLOT_TAKEN';
    if (await manager.existsBy(ReservationEntity, { ...active, courtId })) return 'COURT_TAKEN';
    return undefined;
  }
}
