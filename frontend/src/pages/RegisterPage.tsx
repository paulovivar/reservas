import { Navigate } from 'react-router';
import { CredentialsForm } from '../components/CredentialsForm';
import { useSession } from '../hooks/useSession';

export const RegisterPage = () => {
  const { user, register } = useSession();
  if (user) return <Navigate to="/" replace />;
  return (
    <CredentialsForm
      title="Crear cuenta"
      submitLabel="Crear cuenta"
      passwordAutoComplete="new-password"
      onSubmit={register}
    />
  );
};
