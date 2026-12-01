import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createTestApp, type TestApp } from './support.js';

let t: TestApp;
beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(() => t.reset());
afterAll(() => t.app.close());

const register = (body: object) => request(t.server).post('/api/auth/register').send(body);
const valid = { email: 'ana@prueba.ec', password: '12345678' };

it('crea la cuenta y deja la sesión activa', async () => {
  const agent = request.agent(t.server);
  const res = await agent.post('/api/auth/register').send(valid).expect(201);
  expect(res.body).toEqual({ id: expect.any(String), email: valid.email });
  expect(res.headers['set-cookie'][0]).toMatch(/^reservas\.sid=.*HttpOnly.*SameSite=Lax/);
  const me = await agent.get('/api/auth/me').expect(200);
  expect(me.body).toEqual(res.body);
});

it('guarda el hash y nunca la contraseña', async () => {
  await register(valid).expect(201);
  const [row] = await t.db.query('SELECT password_hash FROM app_user');
  expect(row.password_hash).not.toContain(valid.password);
});

it.each(['ana@prueba.ec', 'ANA@Prueba.EC', '  ana@prueba.ec '])(
  'rechaza el correo repetido %j',
  async (email) => {
    await register(valid).expect(201);
    const res = await register({ ...valid, email }).expect(409);
    expect(res.body).toEqual({ code: 'EMAIL_TAKEN', message: 'Este correo ya está registrado' });
  },
);

it('acepta un solo registro simultáneo por correo', async () => {
  const responses = await Promise.all(Array.from({ length: 5 }, () => register(valid)));
  expect(responses.map((res) => res.status).sort()).toEqual([201, 409, 409, 409, 409]);
});

it.each([
  [{ email: 'no-es-correo', password: '12345678' }, 'Ingresa un correo válido'],
  [{ email: 'ana@prueba.ec', password: '1234567' }, 'La contraseña debe tener al menos 8 caracteres'],
  [{ email: 'ana@prueba.ec' }, 'La contraseña debe tener al menos 8 caracteres'],
  [{ email: ['ana@prueba.ec'], password: 12345678 }, 'Ingresa un correo válido'],
  [{ ...valid, admin: true }, 'Revisa los datos ingresados'],
])('rechaza %j', async (body, message) => {
  const res = await register(body).expect(400);
  expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message });
});
