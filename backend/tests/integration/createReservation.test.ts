import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
let cookie: string;
beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await t.reset();
  ({ cookie } = await t.createUser());
});
afterAll(() => t.app.close());

const valid = { courtId: 4, date: '2026-12-02', startTime: '14:00' };
const reserve = (body: object, as = cookie) =>
  request(t.server).post('/api/reservations').set('Cookie', as).send(body);
const insertOwn = (courtId: number, date: string, hour: number) =>
  t.db.query(
    `INSERT INTO reservation (user_id, court_id, date, start_hour)
     SELECT id, $1, $2, $3 FROM app_user LIMIT 1`,
    [courtId, date, hour],
  );
const courtMessage = 'Ya tienes una reserva en esta cancha. Cancélala para hacer una nueva';

it('crea la reserva y otro usuario ve el bloque reservado', async () => {
  const res = await reserve(valid).expect(201);
  expect(res.body).toEqual({
    id: expect.any(String),
    courtName: 'Cancha Cañar',
    date: '2026-12-02',
    startTime: '14:00',
    endTime: '15:00',
    cancellable: true,
  });
  const other = await t.createUser();
  const grid = await request(t.server)
    .get('/api/courts/4/availability?date=2026-12-02')
    .set('Cookie', other.cookie)
    .expect(200);
  const block = grid.body.blocks.find((b: { startTime: string }) => b.startTime === '14:00');
  expect(block.status).toBe('reserved');
});

it('rechaza una segunda reserva en la misma cancha, a cualquier hora o fecha', async () => {
  await reserve(valid).expect(201);
  for (const change of [{ startTime: '15:00' }, { date: '2026-12-05', startTime: '09:00' }]) {
    const res = await reserve({ ...valid, ...change }).expect(409);
    expect(res.body).toEqual({ code: 'USER_COURT_TAKEN', message: courtMessage });
  }
  expect(await t.db.query('SELECT 1 FROM reservation')).toHaveLength(1);
});

it('permite reservar otra cancha en otro horario', async () => {
  await reserve(valid).expect(201);
  await reserve({ ...valid, courtId: 5, startTime: '15:00' }).expect(201);
});

it('libera la cancha al cancelar la reserva', async () => {
  const { body } = await reserve(valid).expect(201);
  await request(t.server).delete(`/api/reservations/${body.id}`).set('Cookie', cookie).expect(204);
  await reserve({ ...valid, startTime: '18:00' }).expect(201);
});

it('la reserva en curso bloquea la cancha hasta que termina', async () => {
  await insertOwn(4, '2026-12-01', 14);
  const during = await reserve(valid).expect(409);
  expect(during.body.code).toBe('USER_COURT_TAKEN');
  t.clock.current = new Date('2026-12-01T20:00:00Z');
  await reserve(valid).expect(201);
});

it('permite el siguiente bloque de hoy y el último día del horizonte', async () => {
  await reserve({ ...valid, date: '2026-12-01', startTime: '15:00' }).expect(201);
  await reserve({ ...valid, courtId: 5, date: '2026-12-08', startTime: '23:00' }).expect(201);
});

it('permite el primer bloque del día', async () => {
  await reserve({ ...valid, startTime: '07:00' }).expect(201);
});

it('permite volver a reservar un bloque cancelado', async () => {
  const { body } = await reserve(valid).expect(201);
  await t.db.query(`UPDATE reservation SET status = 'cancelled' WHERE id = $1`, [body.id]);
  await reserve(valid).expect(201);
});

it.each([
  [{ startTime: '10:30' }, 'VALIDATION_ERROR'],
  [{ startTime: '24:00' }, 'VALIDATION_ERROR'],
  [{ endTime: '16:00' }, 'VALIDATION_ERROR'],
  [{ duration: 2 }, 'VALIDATION_ERROR'],
  [{ date: '2026-02-30' }, 'VALIDATION_ERROR'],
  [{ date: '2026-12-02T00:00:00Z' }, 'VALIDATION_ERROR'],
  [{ courtId: '1' }, 'VALIDATION_ERROR'],
  [{ courtId: 6 }, 'INVALID_COURT'],
  [{ courtId: 99999999 }, 'INVALID_COURT'],
  [{ date: '2026-12-01', startTime: '13:00' }, 'PAST_BLOCK'],
  [{ date: '2026-12-01', startTime: '14:00' }, 'PAST_BLOCK'],
  [{ date: '2026-11-30', startTime: '23:00' }, 'PAST_BLOCK'],
  [{ date: '2026-12-09', startTime: '07:00' }, 'DATE_OUT_OF_RANGE'],
  [{ startTime: '05:00' }, 'OUTSIDE_BOOKING_HOURS'],
  [{ startTime: '06:00' }, 'OUTSIDE_BOOKING_HOURS'],
  [{ date: '2026-12-01', startTime: '05:00' }, 'OUTSIDE_BOOKING_HOURS'],
])('rechaza %j con %s', async (change, code) => {
  const res = await reserve({ ...valid, ...change }).expect(400);
  expect(res.body.code).toBe(code);
  expect(await t.db.query('SELECT 1 FROM reservation')).toHaveLength(0);
});

it('rechaza un bloque que inició con la grilla abierta', async () => {
  t.clock.current = new Date('2026-12-02T19:00:00Z');
  const res = await reserve(valid).expect(400);
  expect(res.body.message).toBe('No puedes reservar un horario que ya pasó');
});

it('exige sesión y no crea la reserva', async () => {
  await request(t.server).post('/api/reservations').send(valid).expect(401);
  expect(await t.db.query('SELECT 1 FROM reservation')).toHaveLength(0);
});
