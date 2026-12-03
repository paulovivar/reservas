import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { SlotGrid } from '../components/SlotGrid';
import { useAvailability, type Availability, type Block } from '../hooks/useAvailability';
import { useCourts } from '../hooks/useCourts';
import type { Reservation } from '../hooks/useMyReservations';
import { useSession } from '../hooks/useSession';

const rangeError = (date: string, { minDate, maxDate }: Availability): string | null => {
  if (date < minDate) return 'No puedes consultar fechas pasadas';
  if (date > maxDate) return 'Solo puedes reservar hasta 7 días por adelantado';
  return null;
};

export const CourtPage = () => {
  const { courtId = '' } = useParams();
  const { handleError } = useSession();
  const { courts } = useCourts();
  const [date, setDate] = useState<string>();
  const [outOfRange, setOutOfRange] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Block | null>(null);
  /** Reserva recién creada en esta pantalla: se confirma en lugar del aviso (FR-010). */
  const [confirmed, setConfirmed] = useState<Reservation | null>(null);
  const { availability, error, reload } = useAvailability(courtId, date);

  const courtName = courts.find(({ id }) => String(id) === courtId)?.name ?? '';

  const handleDate = (value: string) => {
    if (!value || !availability) return;
    const message = rangeError(value, availability);
    setBookingError(null);
    setConfirmed(null);
    setOutOfRange(message);
    if (!message) setDate(value);
  };

  const handleConfirm = async () => {
    if (!selected || !availability) return;
    setBookingError(null);
    try {
      setConfirmed(
        await api<Reservation>('POST', '/reservations', {
          courtId: availability.courtId,
          date: availability.date,
          startTime: selected.startTime,
        }),
      );
    } catch (cause) {
      setBookingError(handleError(cause));
    }
    setSelected(null);
    setDate(availability.date);
    reload();
  };

  // Mientras se carga otra fecha no se muestra la grilla anterior.
  const current = availability && (!date || availability.date === date) ? availability : null;

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">{courtName}</h1>
      <ErrorMessage message={outOfRange ?? bookingError ?? error} />
      {availability && (
        <label className="block">
          Fecha
          <input
            type="date"
            min={availability.minDate}
            max={availability.maxDate}
            defaultValue={availability.date}
            onChange={(event) => handleDate(event.target.value)}
            className="ml-2 rounded-md border border-gray-300 px-3 py-2"
          />
        </label>
      )}
      {confirmed && (
        <p role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {`Reserva confirmada: ${confirmed.courtName}, ${confirmed.date}, ${confirmed.startTime}–${confirmed.endTime}`}
        </p>
      )}
      {!confirmed && current?.myReservation && (
        <p role="status" className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Tu reserva en esta cancha: {current.myReservation.date},{' '}
          {current.myReservation.startTime}–{current.myReservation.endTime}. Para elegir otro
          horario, cancélala en{' '}
          <Link to="/mis-reservas" className="font-medium underline">
            Mis Reservas
          </Link>
        </p>
      )}
      {!outOfRange && current && (
        <SlotGrid
          blocks={current.blocks}
          onSelect={setSelected}
          locked={current.myReservation !== null}
        />
      )}
      {!current && !error && <p>Cargando…</p>}
      {selected && current && (
        <ConfirmDialog
          title="Confirmar reserva"
          onConfirm={handleConfirm}
          onClose={() => setSelected(null)}
        >
          {courtName}, {current.date}, {selected.startTime}–{selected.endTime}
        </ConfirmDialog>
      )}
    </section>
  );
};
