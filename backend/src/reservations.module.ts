import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CancelReservation } from './application/cancelReservation.js';
import { CreateReservation } from './application/createReservation.js';
import { GetAvailability } from './application/getAvailability.js';
import { ListCourts } from './application/listCourts.js';
import { ListMyReservations } from './application/listMyReservations.js';
import { CLOCK, type Clock } from './application/ports/clock.js';
import { CourtEntity } from './infrastructure/persistence/court.entity.js';
import { TypeOrmCourtRepository } from './infrastructure/persistence/court.repository.js';
import { ReservationEntity } from './infrastructure/persistence/reservation.entity.js';
import { TypeOrmReservationRepository } from './infrastructure/persistence/reservation.repository.js';
import { CourtsController } from './presentation/courts/courts.controller.js';
import { ReservationsController } from './presentation/reservations/reservations.controller.js';

type Courts = TypeOrmCourtRepository;
type Reservations = TypeOrmReservationRepository;

@Module({
  imports: [TypeOrmModule.forFeature([CourtEntity, ReservationEntity])],
  controllers: [CourtsController, ReservationsController],
  providers: [
    TypeOrmCourtRepository,
    TypeOrmReservationRepository,
    {
      provide: ListCourts,
      inject: [TypeOrmCourtRepository],
      useFactory: (courts: Courts) => new ListCourts(courts),
    },
    {
      provide: GetAvailability,
      inject: [TypeOrmCourtRepository, TypeOrmReservationRepository, CLOCK],
      useFactory: (courts: Courts, reservations: Reservations, clock: Clock) =>
        new GetAvailability(courts, reservations, clock),
    },
    {
      provide: CreateReservation,
      inject: [TypeOrmCourtRepository, TypeOrmReservationRepository, CLOCK],
      useFactory: (courts: Courts, reservations: Reservations, clock: Clock) =>
        new CreateReservation(courts, reservations, clock),
    },
    {
      provide: ListMyReservations,
      inject: [TypeOrmCourtRepository, TypeOrmReservationRepository, CLOCK],
      useFactory: (courts: Courts, reservations: Reservations, clock: Clock) =>
        new ListMyReservations(courts, reservations, clock),
    },
    {
      provide: CancelReservation,
      inject: [TypeOrmReservationRepository, CLOCK],
      useFactory: (reservations: Reservations, clock: Clock) =>
        new CancelReservation(reservations, clock),
    },
  ],
})
export class ReservationsModule {}
