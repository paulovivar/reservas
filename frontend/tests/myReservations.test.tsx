import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { renderApp, unauthenticated, user } from './support';

const reservation = (id: string, date: string, startTime: string, cancellable: boolean) => ({
  id,
  courtName: 'Cancha Loja',
  date,
  startTime,
  endTime: `${Number(startTime.slice(0, 2)) + 1}:00`,
  cancellable,
});
const next = reservation('r1', '2026-12-02', '18:00', true);
const current = reservation('r2', '2026-12-01', '14:00', false);
const past = reservation('r3', '2026-11-30', '10:00', false);

const session = { 'GET /auth/me': { body: user } };

it('muestra ambas listas y solo permite cancelar lo cancelable', async () => {
  renderApp('/mis-reservas', {
    ...session,
    'GET /reservations': { body: { upcoming: [current, next], history: [past] } },
  });
  const upcoming = await screen.findByRole('region', { name: 'Reservas futuras' });
  const history = screen.getByRole('region', { name: 'Historial' });
  const [first, second] = within(upcoming).getAllByRole('listitem');
  expect(first.textContent).toContain('14:00–15:00');
  expect(within(first).queryByRole('button')).toBeNull();
  expect(second.textContent).toContain('Cancha Loja');
  expect(second.textContent).toContain('2026-12-02');
  expect(within(second).getByRole('button', { name: 'Cancelar' })).toBeTruthy();
  expect(within(history).getAllByRole('listitem')).toHaveLength(1);
  expect(within(history).queryByRole('button')).toBeNull();
});

it('informa que aún no hay reservas', async () => {
  renderApp('/mis-reservas', {
    ...session,
    'GET /reservations': { body: { upcoming: [], history: [] } },
  });
  expect(await screen.findByText('Aún no tienes reservas')).toBeTruthy();
});

it('cancela tras confirmar y recarga', async () => {
  const app = renderApp('/mis-reservas', {
    ...session,
    'GET /reservations': { body: { upcoming: [next], history: [past] } },
  });
  app.routes['DELETE /reservations/r1'] = () => {
    app.routes['GET /reservations'] = { body: { upcoming: [], history: [past] } };
    return { status: 204 };
  };
  await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
  expect(app.calls.some((call) => call.key.startsWith('DELETE'))).toBe(false);
  const dialog = screen.getByRole('dialog');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
  expect(await screen.findByText('No tienes reservas futuras')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Cancelar' })).toBeNull();
});

it('muestra el error si la reserva ya inició y recarga', async () => {
  const message = 'No puedes cancelar una reserva que ya inició';
  renderApp('/mis-reservas', {
    ...session,
    'GET /reservations': { body: { upcoming: [next], history: [] } },
    'DELETE /reservations/r1': { status: 409, body: { code: 'RESERVATION_STARTED', message } },
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect((await screen.findByRole('alert')).textContent).toBe(message);
});

it('pide ingresar sin sesión', async () => {
  renderApp('/mis-reservas', { 'GET /auth/me': unauthenticated });
  expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeTruthy();
});
