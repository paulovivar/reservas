import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { GetAvailability, type Availability } from '../../application/getAvailability.js';
import { ListCourts } from '../../application/listCourts.js';
import type { Court } from '../../application/ports/reservations.js';
import { CurrentUserId } from '../auth/currentUser.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { AvailabilityQueryDto } from '../reservations/reservations.dto.js';

@Controller('courts')
export class CourtsController {
  constructor(
    private readonly listCourts: ListCourts,
    private readonly getAvailability: GetAvailability,
  ) {}

  @Get()
  list(): Promise<Court[]> {
    return this.listCourts.execute();
  }

  @Get(':courtId/availability')
  @UseGuards(SessionGuard)
  availability(
    @CurrentUserId() userId: string,
    @Param('courtId', ParseIntPipe) courtId: number,
    @Query() query: AvailabilityQueryDto,
  ): Promise<Availability> {
    return this.getAvailability.execute(userId, courtId, query.date);
  }
}
