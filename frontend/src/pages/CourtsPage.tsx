import { Link } from 'react-router';
import { ErrorMessage } from '../components/ErrorMessage';
import { useCourts } from '../hooks/useCourts';

export const CourtsPage = () => {
  const { courts, error } = useCourts();
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Canchas</h1>
      <ErrorMessage message={error} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {courts.map(({ id, name }) => (
          <li key={id}>
            <Link
              to={`/canchas/${id}`}
              className="block rounded-lg border border-gray-200 p-4 font-medium hover:border-emerald-600 hover:bg-emerald-50"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
