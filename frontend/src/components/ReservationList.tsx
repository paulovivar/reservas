import type { Reservation } from '../hooks/useMyReservations';

interface Props {
  title: string;
  emptyMessage: string;
  reservations: Reservation[];
  onCancel: (reservation: Reservation) => void;
}

export const ReservationList = ({ title, emptyMessage, reservations, onCancel }: Props) => (
  <section aria-label={title} className="space-y-3">
    <h2 className="text-xl font-semibold">{title}</h2>
    {reservations.length === 0 && <p className="text-gray-600">{emptyMessage}</p>}
    <ul className="space-y-2">
      {reservations.map((reservation) => (
        <li
          key={reservation.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-4"
        >
          <div>
            <p className="font-medium">{reservation.courtName}</p>
            <p className="text-sm text-gray-600">
              {reservation.date}, {reservation.startTime}–{reservation.endTime}
            </p>
          </div>
          {reservation.cancellable && (
            <button
              type="button"
              onClick={() => onCancel(reservation)}
              className="rounded-md border border-red-300 px-3 py-1 text-red-800 hover:bg-red-50"
            >
              Cancelar
            </button>
          )}
        </li>
      ))}
    </ul>
  </section>
);
