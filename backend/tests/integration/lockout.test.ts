import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
beforeAll(async () => {
  t = await createTestApp();
});
afterAll(() => t.app.close());

const email = 'ana@prueba.ec';
const password = '12345678';
beforeEach(async () => {
  await t.reset();
  await request(t.server).post('/api/auth/register').send({ email, password }).expect(201);
});

const login = (attempt: string, to = email) =>
  request(t.server).post('/api/auth/login').send({ email: to, password: attempt });

const fail = async (times: number, to = email) => {
  for (let i = 0; i < times; i++) await login('incorrecta', to).expect(401);
};

const advance = (ms: number) => {
  t.clock.current = new Date(t.clock.current.getTime() + ms);
};
const MINUTE = 60_000;

it('bloquea tras 5 fallos, aun con la contraseña correcta', async () => {
  await fail(5);
  const res = await login(password).expect(429);
  expect(res.body).toEqual({
    code: 'TOO_MANY_ATTEMPTS',
    message: 'Demasiados intentos fallidos. Intenta de nuevo más tarde',
  });
});

it('permite el quinto intento si es correcto', async () => {
  await fail(4);
  await login(password).expect(200);
});

it('libera a los 15 minutos del quinto fallo y reinicia el conteo', async () => {
  await fail(5);
  advance(15 * MINUTE - 1);
  await login(password).expect(429);
  advance(1);
  await fail(4);
  await login(password).expect(200);
});

it('los intentos durante el bloqueo no lo prolongan', async () => {
  await fail(5);
  advance(10 * MINUTE);
  await login('incorrecta').expect(429);
  advance(5 * MINUTE);
  await login(password).expect(200);
});

it('un acierto reinicia el conteo', async () => {
  await fail(4);
  await login(password).expect(200);
  await fail(4);
  await login(password).expect(200);
});

it('no se evade con peticiones simultáneas', async () => {
  const responses = await Promise.all(Array.from({ length: 20 }, () => login('incorrecta')));
  const statuses = responses.map((res) => res.status);
  expect(statuses.filter((status) => status === 401)).toHaveLength(5);
  expect(statuses.filter((status) => status === 429)).toHaveLength(15);
});

it('no se evade cambiando mayúsculas', async () => {
  await fail(3);
  await fail(2, 'ANA@prueba.ec');
  await login(password).expect(429);
});

it('trata igual a un correo no registrado', async () => {
  await fail(5, 'nadie@prueba.ec');
  await login('incorrecta', 'nadie@prueba.ec').expect(429);
});

it('no afecta a otros correos ni a sesiones activas', async () => {
  const agent = request.agent(t.server);
  await agent.post('/api/auth/login').send({ email, password }).expect(200);
  await fail(5);
  await agent.get('/api/auth/me').expect(200);
  await login('incorrecta', 'otra@prueba.ec').expect(401);
});
