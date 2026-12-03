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

const availability = (path: string) =>
  request(t.server).get(`/api/courts/${path}`).set('Cookie', cookie);

it('lista las 5 canchas sin sesión', async () => {
  const res = await request(t.server).get('/api/courts').expect(200);
  expect(res.body).toEqual([
    { id: 1, name: 'Cancha Azogues' },
    { id: 2, name: 'Cancha Cuenca' },
    { id: 3, name: 'Cancha Biblian' },
    { id: 4, name: 'Cancha Cañar' },
    { id: 5, name: 'Cancha Loja' },
  ]);
});

it('exige sesión para la grilla', async () => {
  const res = await request(t.server).get('/api/courts/1/availability').expect(401);
  expect(res.body.code).toBe('UNAUTHENTICATED');
});

it('muestra hoy por defecto, con 24 bloques y los límites del calendario', async () => {
  const res = await availability('1/availability').expect(200);
  expect(res.body).toMatchObject({
    courtId: 1,
    date: '2026-12-01',
    minDate: '2026-12-01',
    maxDate: '2026-12-08',
    myReservation: null,
  });
  expect(res.body.blocks).toHaveLength(17);
  expect(res.body.blocks[0].startTime).toBe('07:00');
  const at = (time: string) =>
    res.body.blocks.find((block: { startTime: string }) => block.startTime === time);
  expect(at('06:00')).toBeUndefined();
  expect(at('14:00')).toEqual({
    startTime: '14:00',
    endTime: '15:00',
    status: 'available',
    started: true,
  });
});

it('marca solo las reservas activas de esa cancha y fecha', async () => {
  const insert = (court: number, date: string, hour: number, status: string) =>
    t.db.query(
      `INSERT INTO reservation (user_id, court_id, date, start_hour, status)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, court, date, hour, status],
    );
  await insert(1, '2026-12-02', 10, 'active');
  await insert(1, '2026-12-02', 11, 'cancelled');
  await insert(2, '2026-12-02', 12, 'active');
  await insert(1, '2026-12-03', 13, 'active');
  const res = await availability('1/availability?date=2026-12-02').expect(200);
  const reserved = res.body.blocks.filter((block: { status: string }) => block.status === 'reserved');
  expect(reserved.map((block: { startTime: string }) => block.startTime)).toEqual(['10:00']);
});

const insertFor = (owner: string, court: number, date: string, hour: number, status = 'active') =>
  t.db.query(
    `INSERT INTO reservation (user_id, court_id, date, start_hour, status) VALUES ($1, $2, $3, $4, $5)`,
    [owner, court, date, hour, status],
  );
const mine = async (date = '2026-12-01') =>
  (await availability(`1/availability?date=${date}`).expect(200)).body.myReservation;

it('indica la reserva propia no terminada en esa cancha, en cualquier fecha', async () => {
  await insertFor(userId, 1, '2026-12-03', 18);
  const expected = { date: '2026-12-03', startTime: '18:00', endTime: '19:00' };
  expect(await mine('2026-12-01')).toEqual(expected);
  expect(await mine('2026-12-05')).toEqual(expected);
});

it('incluye la reserva en curso y no la terminada', async () => {
  await insertFor(userId, 1, '2026-12-01', 14);
  expect(await mine()).toEqual({ date: '2026-12-01', startTime: '14:00', endTime: '15:00' });
  t.clock.current = new Date('2026-12-01T20:00:00Z');
  expect(await mine()).toBeNull();
});

it('ignora canceladas, otras canchas y otros usuarios', async () => {
  const other = await t.createUser();
  await insertFor(userId, 1, '2026-12-03', 18, 'cancelled');
  await insertFor(userId, 2, '2026-12-03', 18);
  await insertFor(other.id, 1, '2026-12-03', 19);
  expect(await mine()).toBeNull();
});

it.each([
  ['6/availability', 'INVALID_COURT'],
  ['0/availability', 'INVALID_COURT'],
  ['99999999/availability', 'INVALID_COURT'],
  ['abc/availability', 'VALIDATION_ERROR'],
  ['1/availability?date=2026-11-30', 'DATE_OUT_OF_RANGE'],
  ['1/availability?date=2026-12-09', 'DATE_OUT_OF_RANGE'],
  ['1/availability?date=2026-02-30', 'VALIDATION_ERROR'],
  ['1/availability?date=ayer', 'VALIDATION_ERROR'],
])('rechaza %s', async (path, code) => {
  const res = await availability(path).expect(400);
  expect(res.body.code).toBe(code);
});
