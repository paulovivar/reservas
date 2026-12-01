import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CancelReservation } from '../../application/cancelReservation.js';
import { CreateReservation } from '../../application/createReservation.js';
import { ListMyReservations, type MyReservations } from '../../application/listMyReservations.js';
import type { ReservationView } from '../../application/reservationView.js';
import { parseStartTime } from '../../domain/slots.js';
import { CurrentUserId } from '../auth/currentUser.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateReservationDto } from './reservations.dto.js';

@Controller('reservations')
@UseGuards(SessionGuard)
export class ReservationsController {
  constructor(
    private readonly createReservation: CreateReservation,
    private readonly listMyReservations: ListMyReservations,
    private readonly cancelReservation: CancelReservation,
  ) {}

  @Post()
  create(
    @CurrentUserId() userId: string,
    @Body() { courtId, date, startTime }: CreateReservationDto,
  ): Promise<ReservationView> {
    return this.createReservation.execute(userId, {
      courtId,
      date,
      startHour: parseStartTime(startTime),
    });
  }

  @Get()
  list(@CurrentUserId() userId: string): Promise<MyReservations> {
    return this.listMyReservations.execute(userId);
  }

  @Delete(':reservationId')
  @HttpCode(204)
  cancel(
    @CurrentUserId() userId: string,
    @Param('reservationId', ParseUUIDPipe) reservationId: string,
  ): Promise<void> {
    return this.cancelReservation.execute(userId, reservationId);
  }
}
