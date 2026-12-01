import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, toApiError } from '../api/client';

export interface User {
  id: string;
  email: string;
}

interface Session {
  user: User | null;
  loading: boolean;
  /** Falla al consultar la sesión distinta de no tenerla. */
  error: string | null;
  register: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  /** Devuelve el mensaje del error y, si la sesión terminó, la cierra en la interfaz. */
  handleError: (error: unknown) => string;
}

const SessionContext = createContext<Session | null>(null);

export const SessionProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handleError = useCallback((cause: unknown) => {
    const { code, message } = toApiError(cause);
    if (code === 'UNAUTHENTICATED') setUser(null);
    return message;
  }, []);

  useEffect(() => {
    let current = true;
    api<User>('GET', '/auth/me')
      .then((me) => current && setUser(me))
      .catch((cause) => {
        const { code, message } = toApiError(cause);
        if (current && code !== 'UNAUTHENTICATED') setError(message);
      })
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, []);

  const session = useMemo<Session>(() => {
    const enter = async (path: string, email: string, password: string) => {
      setUser(await api<User>('POST', path, { email, password }));
      setError(null);
    };
    return {
      user,
      loading,
      error,
      register: (email, password) => enter('/auth/register', email, password),
      logIn: (email, password) => enter('/auth/login', email, password),
      logOut: async () => {
        await api('POST', '/auth/logout');
        setUser(null);
      },
      handleError,
    };
  }, [user, loading, error, handleError]);

  return <SessionContext value={session}>{children}</SessionContext>;
};

export const useSession = (): Session => {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession requiere SessionProvider');
  return session;
};
