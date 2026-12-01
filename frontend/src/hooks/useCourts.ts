import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useSession } from './useSession';

export interface Court {
  id: number;
  name: string;
}

export const useCourts = () => {
  const { handleError } = useSession();
  const [courts, setCourts] = useState<Court[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<Court[]>('GET', '/courts')
      .then((loaded) => current && setCourts(loaded))
      .catch((cause) => current && setError(handleError(cause)));
    return () => {
      current = false;
    };
  }, [handleError]);

  return { courts, error };
};
