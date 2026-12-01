import { Module } from '@nestjs/common';
import { AuthModule } from './auth.module.js';
import { ClockModule } from './infrastructure/clock.module.js';
import { DatabaseModule } from './infrastructure/persistence/database.module.js';
import { SessionMiddleware } from './infrastructure/session.js';
import { ReservationsModule } from './reservations.module.js';

@Module({
  imports: [DatabaseModule, ClockModule, AuthModule, ReservationsModule],
  providers: [SessionMiddleware],
})
export class AppModule {}
