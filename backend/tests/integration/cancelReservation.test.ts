import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
let cookie: string;
let userId: string;
beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await t.reset();
  ({ cookie, id: userId } = await t.createUser());
});
afterAll(() => t.app.close());

const insert = async (hour = 10, date = '2026-12-02', owner = userId): Promise<string> => {
  const [{ id }] = await t.db.query(
    `INSERT INTO reservation (user_id, court_id, date, start_hour) VALUES ($1, 1, $2, $3) RETURNING id`,
    [owner, date, hour],
  );
  return id;
};
const status = async (id: string) =>
  (await t.db.query('SELECT status FROM reservation WHERE id = $1', [id]))[0].status;
const cancel = (id: string, as = cookie) =>
  request(t.server).delete(`/api/reservations/${id}`).set('Cookie', as);

it('cancela, conserva la fila y libera el bloque', async () => {
  const id = await insert();
  await cancel(id).expect(204);
  expect(await status(id)).toBe('cancelled');
  const other = await t.createUser();
  await request(t.server)
    .post('/api/reservations')
    .set('Cookie', other.cookie)
    .send({ courtId: 1, date: '2026-12-02', startTime: '10:00' })
    .expect(201);
});

it.each([
  ['en curso', 14, '2026-12-01'],
  ['pasada', 10, '2026-11-30'],
])('rechaza una reserva %s', async (_name, hour, date) => {
  const id = await insert(hour, date);
  const res = await cancel(id).expect(409);
  expect(res.body).toEqual({
    code: 'RESERVATION_STARTED',
    message: 'No puedes cancelar una reserva que ya inició',
  });
  expect(await status(id)).toBe('active');
});

it('permite cancelar hasta el último instante antes del inicio', async () => {
  const id = await insert(15, '2026-12-01');
  t.clock.current = new Date('2026-12-01T19:59:59.999Z');
  await cancel(id).expect(204);
});

it('responde igual ante ajena, inexistente y ya cancelada', async () => {
  const other = await t.createUser();
  const foreign = await insert(10, '2026-12-02', other.id);
  const foreignStarted = await insert(10, '2026-11-30', other.id);
  const cancelled = await insert(11);
  await cancel(cancelled).expect(204);
  for (const id of [foreign, foreignStarted, cancelled, randomUUID()]) {
    const res = await cancel(id).expect(404);
    expect(res.body).toEqual({
      code: 'RESERVATION_NOT_FOUND',
      message: 'No encontramos esa reserva',
    });
  }
  expect(await status(foreign)).toBe('active');
});

it('acepta una sola de dos cancelaciones simultáneas', async () => {
  const id = await insert();
  const responses = await Promise.all([cancel(id), cancel(id)]);
  expect(responses.map((res) => res.status).sort()).toEqual([204, 404]);
});

it('rechaza un identificador inválido', async () => {
  const res = await cancel('123').expect(400);
  expect(res.body.code).toBe('VALIDATION_ERROR');
});

it('exige sesión', async () => {
  const id = await insert();
  await request(t.server).delete(`/api/reservations/${id}`).expect(401);
  expect(await status(id)).toBe('active');
});
