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
  expect(grid.body.blocks[14].status).toBe('reserved');
});

it('permite reservas consecutivas independientes', async () => {
  await reserve(valid).expect(201);
  await reserve({ ...valid, startTime: '15:00' }).expect(201);
});

it('permite el siguiente bloque de hoy y el último día del horizonte', async () => {
  await reserve({ ...valid, date: '2026-12-01', startTime: '15:00' }).expect(201);
  await reserve({ ...valid, date: '2026-12-08', startTime: '23:00' }).expect(201);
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
  [{ date: '2026-12-09', startTime: '00:00' }, 'DATE_OUT_OF_RANGE'],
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
