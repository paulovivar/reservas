import { Navigate, Outlet } from 'react-router';
import { useSession } from '../hooks/useSession';
import { ErrorMessage } from './ErrorMessage';

export const ProtectedRoute = () => {
  const { user, loading, error } = useSession();
  if (loading) return <p>Cargando…</p>;
  if (user) return <Outlet />;
  return error ? <ErrorMessage message={error} /> : <Navigate to="/ingreso" replace />;
};
