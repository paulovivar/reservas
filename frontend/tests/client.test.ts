import { expect, it, vi } from 'vitest';
import { api } from '../src/api/client';

const generic = { code: 'INTERNAL_ERROR', message: 'Ocurrió un problema. Intenta de nuevo más tarde' };
const stub = (response: () => Promise<Response>) => vi.stubGlobal('fetch', vi.fn(response));

it('devuelve el cuerpo JSON', async () => {
  stub(async () => Response.json([{ id: 1 }]));
  expect(await api('GET', '/courts')).toEqual([{ id: 1 }]);
});

it('acepta 204 sin cuerpo', async () => {
  stub(async () => new Response(null, { status: 204 }));
  expect(await api('POST', '/auth/logout')).toBeUndefined();
});

it('lanza el error del servidor', async () => {
  const error = { code: 'COURT_TAKEN', message: 'La cancha ya fue reservada en este horario' };
  stub(async () => Response.json(error, { status: 409 }));
  await expect(api('POST', '/reservations', {})).rejects.toMatchObject(error);
});

it('usa el mensaje genérico sin conexión', async () => {
  stub(async () => Promise.reject(new TypeError('Failed to fetch')));
  await expect(api('GET', '/courts')).rejects.toMatchObject(generic);
});

it.each([
  ['HTML', () => new Response('<html>502</html>', { status: 502 })],
  ['JSON ajeno', () => Response.json({ error: 'stack' }, { status: 500 })],
  ['200 no JSON', () => new Response('<html>', { status: 200 })],
])('usa el mensaje genérico ante %s', async (_name, response) => {
  stub(async () => response());
  await expect(api('GET', '/courts')).rejects.toMatchObject(generic);
});
