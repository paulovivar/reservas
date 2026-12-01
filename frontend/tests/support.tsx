import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../src/App';

type Reply = { status?: number; body?: unknown };
export type Routes = Record<string, Reply | ((body: unknown) => Reply)>;

export const user = { id: 'u1', email: 'ana@prueba.ec' };
export const unauthenticated = {
  status: 401,
  body: { code: 'UNAUTHENTICATED', message: 'Inicia sesión para continuar' },
};

/** Sustituye la API: la clave es "MÉTODO /ruta" y se puede cambiar durante la prueba. */
export const renderApp = (path: string, routes: Routes) => {
  const calls: { key: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const key = `${init.method} ${url.replace('/api', '')}`;
      const body = init.body ? JSON.parse(init.body as string) : undefined;
      calls.push({ key, body });
      const route = routes[key];
      if (!route) throw new Error(`Petición inesperada: ${key}`);
      const { status = 200, body: payload } = typeof route === 'function' ? route(body) : route;
      return status === 204 ? new Response(null, { status }) : Response.json(payload, { status });
    }),
  );
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { calls, routes };
};
