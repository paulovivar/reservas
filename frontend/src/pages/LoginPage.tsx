import { Navigate } from 'react-router';
import { CredentialsForm } from '../components/CredentialsForm';
import { useSession } from '../hooks/useSession';

export const LoginPage = () => {
  const { user, logIn } = useSession();
  if (user) return <Navigate to="/" replace />;
  return (
    <CredentialsForm
      title="Ingresar"
      submitLabel="Ingresar"
      passwordAutoComplete="current-password"
      onSubmit={logIn}
    />
  );
};
