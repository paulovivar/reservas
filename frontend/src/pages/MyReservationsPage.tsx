import { useState } from 'react';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ErrorMessage } from '../components/ErrorMessage';
import { ReservationList } from '../components/ReservationList';
import { useMyReservations, type Reservation } from '../hooks/useMyReservations';
import { useSession } from '../hooks/useSession';

export const MyReservationsPage = () => {
  const { handleError } = useSession();
  const { reservations, error, reload } = useMyReservations();
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const handleConfirm = async () => {
    if (!selected) return;
    setCancelError(null);
    try {
      await api('DELETE', `/reservations/${selected.id}`);
    } catch (cause) {
      setCancelError(handleError(cause));
    }
    setSelected(null);
    reload();
  };

  const isEmpty = reservations?.upcoming.length === 0 && reservations.history.length === 0;

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Mis Reservas</h1>
      <ErrorMessage message={cancelError ?? error} />
      {!reservations && !error && <p>Cargando…</p>}
      {isEmpty && <p>Aún no tienes reservas</p>}
      {reservations && !isEmpty && (
        <>
          <ReservationList
            title="Reservas futuras"
            emptyMessage="No tienes reservas futuras"
            reservations={reservations.upcoming}
            onCancel={setSelected}
          />
          <ReservationList
            title="Historial"
            emptyMessage="No tienes reservas pasadas"
            reservations={reservations.history}
            onCancel={setSelected}
          />
        </>
      )}
      {selected && (
        <ConfirmDialog
          title="Cancelar reserva"
          onConfirm={handleConfirm}
          onClose={() => setSelected(null)}
        >
          {selected.courtName}, {selected.date}, {selected.startTime}–{selected.endTime}
        </ConfirmDialog>
      )}
    </section>
  );
};
