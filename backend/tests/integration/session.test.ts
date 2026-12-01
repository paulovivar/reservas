import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
beforeAll(async () => {
  t = await createTestApp();
});
afterAll(() => t.app.close());

const credentials = { email: 'ana@prueba.ec', password: '12345678' };
beforeEach(async () => {
  await t.reset();
  await request(t.server).post('/api/auth/register').send(credentials).expect(201);
});

const login = (body: object) => request(t.server).post('/api/auth/login').send(body);
const me = (cookie: string) => request(t.server).get('/api/auth/me').set('Cookie', cookie);

it('inicia sesión, sin distinguir mayúsculas en el correo', async () => {
  const agent = request.agent(t.server);
  await agent
    .post('/api/auth/login')
    .send({ ...credentials, email: 'Ana@Prueba.ec' })
    .expect(200);
  const res = await agent.get('/api/auth/me').expect(200);
  expect(res.body.email).toBe(credentials.email);
});

it('responde igual ante correo inexistente y contraseña errónea', async () => {
  const wrong = await login({ ...credentials, password: 'incorrecta' }).expect(401);
  const unknown = await login({ ...credentials, email: 'otra@prueba.ec' }).expect(401);
  expect(wrong.body).toEqual({
    code: 'INVALID_CREDENTIALS',
    message: 'Correo o contraseña incorrectos',
  });
  expect(unknown.body).toEqual(wrong.body);
});

it('regenera el identificador de sesión al ingresar', async () => {
  const user = await t.createUser();
  const res = await login(credentials).set('Cookie', user.cookie).expect(200);
  expect(res.headers['set-cookie'][0]).not.toContain(user.sid);
  await me(user.cookie).expect(401);
});

it('cierra la sesión en el servidor y es idempotente', async () => {
  const user = await t.createUser();
  const logout = () => request(t.server).post('/api/auth/logout').set('Cookie', user.cookie);
  await logout().expect(204);
  await me(user.cookie).expect(401);
  await logout().expect(204);
  await request(t.server).post('/api/auth/logout').expect(204);
});

it('rechaza una sesión vencida', async () => {
  const user = await t.createUser();
  await t.db.query(`UPDATE user_session SET expire = now() - interval '1 second' WHERE sid = $1`, [
    user.sid,
  ]);
  await me(user.cookie).expect(401);
});

it('la actividad extiende la sesión a 24 horas', async () => {
  const user = await t.createUser();
  await t.db.query(`UPDATE user_session SET expire = now() + interval '1 hour' WHERE sid = $1`, [
    user.sid,
  ]);
  const res = await me(user.cookie).expect(200);
  expect(res.headers['set-cookie'][0]).toContain('Expires=');
  const [{ minutes }] = await t.db.query(
    `SELECT extract(epoch FROM expire - now()::timestamp) / 60 AS minutes
     FROM user_session WHERE sid = $1`,
    [user.sid],
  );
  expect(Number(minutes)).toBeGreaterThan(24 * 60 - 2);
  expect(Number(minutes)).toBeLessThanOrEqual(24 * 60 + 1);
});

it('valida el cuerpo del ingreso', async () => {
  await login({ email: 'x', password: 'y' }).expect(400);
  await login({ email: credentials.email }).expect(400);
});
