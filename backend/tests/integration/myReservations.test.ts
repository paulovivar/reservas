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

const insert = (date: string, hour: number, { status = 'active', owner = userId, court = 1 } = {}) =>
  t.db.query(
    `INSERT INTO reservation (user_id, court_id, date, start_hour, status)
     VALUES ($1, $2, $3, $4, $5)`,
    [owner, court, date, hour, status],
  );

const list = async () => {
  const res = await request(t.server).get('/api/reservations').set('Cookie', cookie).expect(200);
  return res.body as Record<'upcoming' | 'history', Record<string, unknown>[]>;
};
const keys = (items: Record<string, unknown>[]) =>
  items.map(({ date, startTime }) => `${date} ${startTime}`);

it('responde listas vacías', async () => {
  expect(await list()).toEqual({ upcoming: [], history: [] });
});

it('ordena futuras en ascenso e historial en descenso', async () => {
  await insert('2026-12-03', 9);
  await insert('2026-12-02', 20);
  await insert('2026-12-02', 8);
  await insert('2026-11-30', 22);
  await insert('2026-12-01', 10);
  await insert('2026-11-30', 23);
  const { upcoming, history } = await list();
  expect(keys(upcoming)).toEqual(['2026-12-02 08:00', '2026-12-02 20:00', '2026-12-03 09:00']);
  expect(keys(history)).toEqual(['2026-12-01 10:00', '2026-11-30 23:00', '2026-11-30 22:00']);
});

it('muestra cancha, fecha y hora, con fin a las 24:00', async () => {
  await insert('2026-12-02', 23, { court: 5 });
  const { upcoming } = await list();
  expect(upcoming).toEqual([
    {
      id: expect.any(String),
      courtName: 'Cancha Loja',
      date: '2026-12-02',
      startTime: '23:00',
      endTime: '24:00',
      cancellable: true,
    },
  ]);
});

it('mantiene la reserva en curso en futuras hasta que termina', async () => {
  await insert('2026-12-01', 14);
  const during = await list();
  expect(during.upcoming).toMatchObject([{ startTime: '14:00', cancellable: false }]);
  expect(during.history).toEqual([]);

  t.clock.current = new Date('2026-12-01T20:00:00Z');
  const after = await list();
  expect(after.upcoming).toEqual([]);
  expect(after.history).toMatchObject([{ startTime: '14:00', cancellable: false }]);
});

it('excluye canceladas y ajenas', async () => {
  const other = await t.createUser();
  await insert('2026-12-02', 10, { status: 'cancelled' });
  await insert('2026-11-30', 10, { status: 'cancelled' });
  await insert('2026-12-02', 11, { owner: other.id });
  expect(await list()).toEqual({ upcoming: [], history: [] });
});

it('exige sesión', async () => {
  await request(t.server).get('/api/reservations').expect(401);
});
