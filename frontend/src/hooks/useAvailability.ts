import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useSession } from './useSession';

export interface Block {
  startTime: string;
  endTime: string;
  status: 'available' | 'reserved';
  started: boolean;
}

export interface Availability {
  courtId: number;
  date: string;
  minDate: string;
  maxDate: string;
  /** Reserva propia no terminada en esta cancha: si existe, no se puede seleccionar ningún bloque. */
  myReservation: { date: string; startTime: string; endTime: string } | null;
  blocks: Block[];
}

/** Sin fecha, el servidor responde con el día de hoy en la zona del club. */
export const useAvailability = (courtId: string, date: string | undefined) => {
  const { handleError } = useSession();
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    const query = date ? `?date=${date}` : '';
    api<Availability>('GET', `/courts/${encodeURIComponent(courtId)}/availability${query}`)
      .then((loaded) => {
        if (!current) return;
        setAvailability(loaded);
        setError(null);
      })
      .catch((cause) => current && setError(handleError(cause)));
    return () => {
      current = false;
    };
  }, [courtId, date, version, handleError]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { availability, error, reload };
};
