import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { renderApp, unauthenticated, user, type Routes } from './support';

const courts = [
  { id: 1, name: 'Cancha Azogues' },
  { id: 2, name: 'Cancha Cuenca' },
];

const time = (hour: number) => `${String(hour).padStart(2, '0')}:00`;
const grid = (date: string, reserved: number[], myReservation: unknown = null) => ({
  courtId: 1,
  date,
  minDate: '2026-12-01',
  maxDate: '2026-12-08',
  myReservation,
  blocks: Array.from({ length: 17 }, (_, index) => index + 7).map((hour) => ({
    startTime: time(hour),
    endTime: time(hour + 1),
    status: reserved.includes(hour) ? 'reserved' : 'available',
    started: date === '2026-12-01' && hour <= 14,
  })),
});

const routes = (): Routes => ({
  'GET /auth/me': { body: user },
  'GET /courts': { body: courts },
  'GET /courts/1/availability': { body: grid('2026-12-01', [13, 20]) },
});

const block = (name: string) => screen.findByRole<HTMLButtonElement>('button', { name });

it('lista las canchas sin sesión', async () => {
  renderApp('/', { 'GET /auth/me': unauthenticated, 'GET /courts': { body: courts } });
  const link = await screen.findByRole('link', { name: 'Cancha Cuenca' });
  expect(link.getAttribute('href')).toBe('/canchas/2');
});

it('pide ingresar para ver la grilla', async () => {
  renderApp('/canchas/1', { 'GET /auth/me': unauthenticated });
  expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeTruthy();
});

it('muestra 24 bloques con su etiqueta; los iniciados en gris y no seleccionables', async () => {
  renderApp('/canchas/1', routes());
  const pastFree = await block('12:00–13:00 Disponible');
  const pastReserved = await block('13:00–14:00 Reservado');
  const current = await block('14:00–15:00 Disponible');
  const free = await block('15:00–16:00 Disponible');
  const reserved = await block('20:00–21:00 Reservado');
  expect(screen.getAllByRole('button', { name: /Disponible|Reservado/ })).toHaveLength(17);
  expect(screen.queryByRole('button', { name: /^06:00/ })).toBeNull();
  expect([pastFree, pastReserved, current, free, reserved].map((b) => b.disabled)).toEqual([
    true, true, true, false, true,
  ]);
  expect(pastFree.className).toContain('bg-gray-');
  expect(pastReserved.className).toContain('bg-gray-');
  expect(free.className).not.toContain('bg-gray-');
});

it('limita el calendario y consulta la fecha elegida', async () => {
  renderApp('/canchas/1', {
    ...routes(),
    'GET /courts/1/availability?date=2026-12-03': { body: grid('2026-12-03', [8]) },
  });
  const input = await screen.findByLabelText<HTMLInputElement>('Fecha');
  expect([input.min, input.max, input.value]).toEqual(['2026-12-01', '2026-12-08', '2026-12-01']);
  fireEvent.change(input, { target: { value: '2026-12-03' } });
  expect(await block('08:00–09:00 Reservado')).toBeTruthy();
});

it.each([
  ['2026-12-09', 'Solo puedes reservar hasta 7 días por adelantado'],
  ['2026-11-30', 'No puedes consultar fechas pasadas'],
])('no consulta la fecha %s', async (date, message) => {
  const { calls } = renderApp('/canchas/1', routes());
  fireEvent.change(await screen.findByLabelText('Fecha'), { target: { value: date } });
  expect((await screen.findByRole('alert')).textContent).toBe(message);
  expect(calls.some((call) => call.key.includes(date))).toBe(false);
  expect(screen.queryByRole('button', { name: /Disponible/ })).toBeNull();
});

it('reserva tras confirmar, confirma y recarga la grilla', async () => {
  const app = renderApp('/canchas/1', routes());
  const created = {
    id: 'r1',
    courtName: 'Cancha Azogues',
    date: '2026-12-01',
    startTime: '15:00',
    endTime: '16:00',
    cancellable: true,
  };
  const mine = { date: '2026-12-01', startTime: '15:00', endTime: '16:00' };
  app.routes['POST /reservations'] = () => {
    app.routes['GET /courts/1/availability?date=2026-12-01'] = {
      body: grid('2026-12-01', [13, 15, 20], mine),
    };
    app.routes['GET /courts/1/availability?date=2026-12-03'] = {
      body: grid('2026-12-03', [], mine),
    };
    return { status: 201, body: created };
  };
  await userEvent.click(await block('15:00–16:00 Disponible'));
  const dialog = await screen.findByRole('dialog');
  expect(dialog.textContent).toContain('Cancha Azogues');
  expect(app.calls.some((call) => call.key === 'POST /reservations')).toBe(false);
  await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));
  expect(await block('15:00–16:00 Reservado')).toBeTruthy();
  expect(app.calls.find((call) => call.key === 'POST /reservations')?.body).toEqual({
    courtId: 1,
    date: '2026-12-01',
    startTime: '15:00',
  });
  expect(screen.queryByRole('dialog')).toBeNull();

  const confirmation = await screen.findByText(
    'Reserva confirmada: Cancha Azogues, 2026-12-01, 15:00–16:00',
  );
  expect(confirmation.className).toContain('emerald');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByText(/Tu reserva en esta cancha/)).toBeNull();

  fireEvent.change(screen.getByLabelText('Fecha'), { target: { value: '2026-12-03' } });
  expect(await screen.findByText(/Tu reserva en esta cancha/)).toBeTruthy();
  expect(screen.queryByText(/Reserva confirmada/)).toBeNull();
});

it('no reserva si se vuelve atrás', async () => {
  const { calls } = renderApp('/canchas/1', routes());
  await userEvent.click(await block('15:00–16:00 Disponible'));
  await userEvent.click(screen.getByRole('button', { name: 'Volver' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(calls.some((call) => call.key === 'POST /reservations')).toBe(false);
});

it('ante un conflicto muestra el mensaje y recarga la grilla', async () => {
  const message = 'La cancha ya fue reservada en este horario';
  renderApp('/canchas/1', {
    ...routes(),
    'POST /reservations': { status: 409, body: { code: 'COURT_TAKEN', message } },
    'GET /courts/1/availability?date=2026-12-01': { body: grid('2026-12-01', [13, 15, 20]) },
  });
  await userEvent.click(await block('15:00–16:00 Disponible'));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(await block('15:00–16:00 Reservado')).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toBe(message);
});

it('lleva al ingreso si la sesión expira al confirmar', async () => {
  renderApp('/canchas/1', { ...routes(), 'POST /reservations': unauthenticated });
  await userEvent.click(await block('15:00–16:00 Disponible'));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect(await screen.findByRole('button', { name: 'Ingresar' })).toBeTruthy();
});

it('con una reserva propia en la cancha muestra el aviso y bloquea la grilla', async () => {
  const myReservation = { date: '2026-12-03', startTime: '18:00', endTime: '19:00' };
  renderApp('/canchas/1', {
    ...routes(),
    'GET /courts/1/availability': { body: grid('2026-12-01', [13, 20], myReservation) },
  });
  const notice = await screen.findByRole('status');
  expect(notice.textContent).toBe(
    'Tu reserva en esta cancha: 2026-12-03, 18:00–19:00. Para elegir otro horario, cancélala en Mis Reservas',
  );
  expect(notice.className).toContain('amber');
  expect(within(notice).getByRole('link', { name: 'Mis Reservas' }).getAttribute('href')).toBe(
    '/mis-reservas',
  );
  const buttons = screen.getAllByRole<HTMLButtonElement>('button', { name: /Disponible|Reservado/ });
  expect(buttons.every((button) => button.disabled)).toBe(true);
  expect(await block('15:00–16:00 Disponible')).toBeTruthy();
});

it('muestra el mensaje del límite por cancha al confirmar', async () => {
  const message = 'Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva';
  renderApp('/canchas/1', {
    ...routes(),
    'POST /reservations': { status: 409, body: { code: 'USER_COURT_TAKEN', message } },
    'GET /courts/1/availability?date=2026-12-01': { body: grid('2026-12-01', [13, 20]) },
  });
  await userEvent.click(await block('15:00–16:00 Disponible'));
  await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  expect((await screen.findByRole('alert')).textContent).toBe(message);
});
