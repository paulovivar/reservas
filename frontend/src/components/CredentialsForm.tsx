import { useState, type FormEvent } from 'react';
import { useSession } from '../hooks/useSession';
import { ErrorMessage } from './ErrorMessage';

interface Props {
  title: string;
  submitLabel: string;
  passwordAutoComplete: 'current-password' | 'new-password';
  onSubmit: (email: string, password: string) => Promise<void>;
}

const inputClass = 'mt-1 w-full rounded-md border border-gray-300 px-3 py-2';

export const CredentialsForm = ({ title, submitLabel, passwordAutoComplete, onSubmit }: Props) => {
  const { handleError } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      await onSubmit(email, password);
    } catch (cause) {
      setError(handleError(cause));
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <ErrorMessage message={error} />
      <label className="block">
        Correo electrónico
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="block">
        Contraseña
        <input
          type="password"
          autoComplete={passwordAutoComplete}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
        />
      </label>
      <button
        type="submit"
        disabled={sending}
        className="w-full rounded-md bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitLabel}
      </button>
    </form>
  );
};
