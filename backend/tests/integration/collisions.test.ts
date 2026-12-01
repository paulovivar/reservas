import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(() => t.reset());
afterAll(() => t.app.close());

const slot = { courtId: 1, date: '2026-12-02', startTime: '10:00' };
const reserve = (cookie: string, body: object = slot) =>
  request(t.server).post('/api/reservations').set('Cookie', cookie).send(body);
const codes = (responses: request.Response[]) =>
  responses.map((res) => (res.status === 201 ? '201' : `${res.status} ${res.body.code}`)).sort();
const activeRows = () => t.db.query(`SELECT 1 FROM reservation WHERE status = 'active'`);

it('SC-003: 50 usuarios simultáneos, una sola reserva', async () => {
  const users = await Promise.all(Array.from({ length: 50 }, () => t.createUser()));
  const responses = await Promise.all(users.map((user) => reserve(user.cookie)));
  expect(codes(responses)).toEqual(['201', ...Array(49).fill('409 COURT_TAKEN')]);
  expect(responses.find((res) => res.status === 409)?.body.message).toBe(
    'La cancha ya fue reservada en este horario',
  );
  expect(await activeRows()).toHaveLength(1);
});

it('un usuario no reserva dos canchas a la vez, ni en simultáneo', async () => {
  const { cookie } = await t.createUser();
  const responses = await Promise.all(
    [1, 2, 3, 4, 5].map((courtId) => reserve(cookie, { ...slot, courtId })),
  );
  expect(codes(responses)).toEqual(['201', ...Array(4).fill('409 USER_SLOT_TAKEN')]);
  expect(await activeRows()).toHaveLength(1);
});

it('repetir la propia reserva informa el conflicto del usuario', async () => {
  const { cookie } = await t.createUser();
  const responses = await Promise.all(Array.from({ length: 10 }, () => reserve(cookie)));
  expect(codes(responses)).toEqual(['201', ...Array(9).fill('409 USER_SLOT_TAKEN')]);
  const again = await reserve(cookie).expect(409);
  expect(again.body.message).toBe('Ya tienes una reserva en este horario');
});

it('informa la cancha ocupada fuera de una carrera', async () => {
  const [first, second] = [await t.createUser(), await t.createUser()];
  await reserve(first.cookie).expect(201);
  const res = await reserve(second.cookie).expect(409);
  expect(res.body.code).toBe('COURT_TAKEN');
});

it('la base rechaza por sí sola ambas colisiones', async () => {
  const [first, second] = [await t.createUser(), await t.createUser()];
  const insert = (userId: string, courtId: number) =>
    t.db.query(
      `INSERT INTO reservation (user_id, court_id, date, start_hour) VALUES ($1, $2, '2026-12-02', 10)`,
      [userId, courtId],
    );
  await insert(first.id, 1);
  await expect(insert(second.id, 1)).rejects.toThrow('ux_reservation_court_slot');
  await expect(insert(first.id, 2)).rejects.toThrow('ux_reservation_user_slot');
});
