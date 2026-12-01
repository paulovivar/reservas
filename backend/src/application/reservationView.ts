import { hasStarted, type ClubTime } from '../domain/clubTime.js';
import { formatHour } from '../domain/slots.js';

export interface ReservationView {
  id: string;
  courtName: string;
  date: string;
  startTime: string;
  endTime: string;
  cancellable: boolean;
}

interface ReservationData {
  id: string;
  courtName: string;
  date: string;
  startHour: number;
}

export const toReservationView = (
  { id, courtName, date, startHour }: ReservationData,
  now: ClubTime,
): ReservationView => ({
  id,
  courtName,
  date,
  startTime: formatHour(startHour),
  endTime: formatHour(startHour + 1),
  cancellable: !hasStarted({ date, hour: startHour }, now),
});
