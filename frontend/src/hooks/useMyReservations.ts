import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useSession } from './useSession';

export interface Reservation {
  id: string;
  courtName: string;
  date: string;
  startTime: string;
  endTime: string;
  cancellable: boolean;
}

export interface MyReservations {
  upcoming: Reservation[];
  history: Reservation[];
}

export const useMyReservations = () => {
  const { handleError } = useSession();
  const [reservations, setReservations] = useState<MyReservations | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    api<MyReservations>('GET', '/reservations')
      .then((loaded) => {
        if (!current) return;
        setReservations(loaded);
        setError(null);
      })
      .catch((cause) => current && setError(handleError(cause)));
    return () => {
      current = false;
    };
  }, [version, handleError]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { reservations, error, reload };
};
