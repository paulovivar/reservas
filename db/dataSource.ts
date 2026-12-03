import { DataSource } from 'typeorm';
import { InitUsersAndSessions1764600000001 } from './migrations/0001InitUsersAndSessions.ts';
import { LoginAttempts1764600000002 } from './migrations/0002LoginAttempts.ts';
import { CourtsAndReservations1764600000003 } from './migrations/0003CourtsAndReservations.ts';
import { BookingHours1764600000004 } from './migrations/0004BookingHours.ts';

export const createDataSource = (url: string): DataSource =>
  new DataSource({
    type: 'postgres',
    url,
    synchronize: false,
    migrations: [
      InitUsersAndSessions1764600000001,
      LoginAttempts1764600000002,
      CourtsAndReservations1764600000003,
      BookingHours1764600000004,
    ],
  });
