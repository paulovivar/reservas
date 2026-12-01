import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '../hooks/useSession';
import { ErrorMessage } from './ErrorMessage';

const linkClass = 'rounded px-2 py-1 hover:bg-emerald-800';

export const Header = () => {
  const { user, loading, logOut, handleError } = useSession();
  const [error, setError] = useState<string | null>(null);

  const handleLogOut = async () => {
    try {
      await logOut();
      setError(null);
    } catch (cause) {
      setError(handleError(cause));
    }
  };

  return (
    <header className="bg-emerald-700 text-white">
      <nav className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
        <Link to="/" className="mr-auto text-lg font-semibold">
          Reservas de Fútbol
        </Link>
        {user && (
          <>
            <Link to="/mis-reservas" className={linkClass}>
              Mis Reservas
            </Link>
            <button type="button" onClick={handleLogOut} className={linkClass}>
              Cerrar sesión
            </button>
          </>
        )}
        {!user && !loading && (
          <>
            <Link to="/ingreso" className={linkClass}>
              Ingresar
            </Link>
            <Link to="/registro" className={linkClass}>
              Registrarse
            </Link>
          </>
        )}
      </nav>
      <ErrorMessage message={error} />
    </header>
  );
};
