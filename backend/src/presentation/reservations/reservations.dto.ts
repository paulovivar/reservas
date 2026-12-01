import { IsInt, IsISO8601, IsOptional, Matches } from 'class-validator';

const CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

export class AvailabilityQueryDto {
  @IsOptional()
  @Matches(CALENDAR_DATE)
  @IsISO8601({ strict: true })
  date?: string;
}

export class CreateReservationDto {
  @IsInt()
  courtId: number;

  @Matches(CALENDAR_DATE)
  @IsISO8601({ strict: true })
  date: string;

  @Matches(/^([01][0-9]|2[0-3]):00$/)
  startTime: string;
}
