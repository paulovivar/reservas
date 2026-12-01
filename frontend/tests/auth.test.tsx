import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../src/components/ProtectedRoute';
import { SessionProvider } from '../src/hooks/useSession';
import { renderApp, unauthenticated, user } from './support';

const fill = async (email: string, password: string, button: string) => {
  await userEvent.type(await screen.findByLabelText('Correo electrónico'), email);
  await userEvent.type(screen.getByLabelText('Contraseña'), password);
  await userEvent.click(screen.getByRole('button', { name: button }));
};

it('ingresa y muestra la cabecera con sesión', async () => {
  const { calls } = renderApp('/ingreso', {
    'GET /auth/me': unauthenticated,
    'POST /auth/login': { body: user },
    'GET /courts': { body: [] },
  });
  await fill(user.email, '12345678', 'Ingresar');
  expect(await screen.findByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Mis Reservas' })).toBeTruthy();
  expect(calls.find((call) => call.key === 'POST /auth/login')?.body).toEqual({
    email: user.email,
    password: '12345678',
  });
});

it.each([
  ['Correo o contraseña incorrectos', 401, 'INVALID_CREDENTIALS'],
  ['Demasiados intentos fallidos. Intenta de nuevo más tarde', 429, 'TOO_MANY_ATTEMPTS'],
])('muestra "%s"', async (message, status, code) => {
  renderApp('/ingreso', {
    'GET /auth/me': unauthenticated,
    'POST /auth/login': { status, body: { code, message } },
  });
  await fill(user.email, 'incorrecta', 'Ingresar');
  expect((await screen.findByRole('alert')).textContent).toBe(message);
});

it('registra y deja la sesión activa', async () => {
  renderApp('/registro', {
    'GET /auth/me': unauthenticated,
    'POST /auth/register': { status: 201, body: user },
    'GET /courts': { body: [] },
  });
  await fill(user.email, '12345678', 'Crear cuenta');
  expect(await screen.findByRole('button', { name: 'Cerrar sesión' })).toBeTruthy();
});

it('muestra el correo repetido al registrar', async () => {
  const body = { code: 'EMAIL_TAKEN', message: 'Este correo ya está registrado' };
  renderApp('/registro', {
    'GET /auth/me': unauthenticated,
    'POST /auth/register': { status: 409, body },
  });
  await fill(user.email, '12345678', 'Crear cuenta');
  expect((await screen.findByRole('alert')).textContent).toBe(body.message);
});

it('cierra la sesión', async () => {
  renderApp('/ingreso', {
    'GET /auth/me': { body: user },
    'GET /courts': { body: [] },
    'POST /auth/logout': { status: 204 },
  });
  await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));
  expect(await screen.findByRole('link', { name: 'Ingresar' })).toBeTruthy();
});

const renderProtected = (status: number, body: unknown) => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })));
  render(
    <MemoryRouter initialEntries={['/privada']}>
      <SessionProvider>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/privada" element={<p>Contenido privado</p>} />
          </Route>
          <Route path="/ingreso" element={<p>Página de ingreso</p>} />
        </Routes>
      </SessionProvider>
    </MemoryRouter>,
  );
};

it('redirige al ingreso sin sesión', async () => {
  renderProtected(401, unauthenticated.body);
  expect(await screen.findByText('Página de ingreso')).toBeTruthy();
  expect(screen.queryByText('Contenido privado')).toBeNull();
});

it('muestra el contenido con sesión', async () => {
  renderProtected(200, user);
  expect(await screen.findByText('Contenido privado')).toBeTruthy();
});

it('no confunde una falla del servidor con falta de sesión', async () => {
  renderProtected(500, { code: 'INTERNAL_ERROR', message: 'Ocurrió un problema. Intenta de nuevo más tarde' });
  expect((await screen.findByRole('alert')).textContent).toContain('Ocurrió un problema');
});
