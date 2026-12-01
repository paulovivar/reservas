import { Controller, Get, Post, UseGuards } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { CurrentUserId } from '../../src/presentation/auth/currentUser.decorator.js';
import { SessionGuard } from '../../src/presentation/auth/session.guard.js';
import { createTestApp, type TestApp } from './support.js';

@Controller('probe')
class ProbeController {
  @Get('boom')
  boom() {
    throw new Error('detalle secreto de postgres');
  }

  @Post('echo')
  echo() {
    return {};
  }

  @Get('private')
  @UseGuards(SessionGuard)
  private(@CurrentUserId() userId: string) {
    return { userId };
  }
}

let t: TestApp;
beforeAll(async () => {
  t = await createTestApp([ProbeController]);
});
beforeEach(() => t.reset());
afterAll(() => t.app.close());

it('oculta los detalles de un error interno', async () => {
  const res = await request(t.server).get('/api/probe/boom').expect(500);
  expect(res.body).toEqual({
    code: 'INTERNAL_ERROR',
    message: 'Ocurrió un problema. Intenta de nuevo más tarde',
  });
});

it('traduce JSON malformado a 400', async () => {
  const res = await request(t.server)
    .post('/api/probe/echo')
    .set('Content-Type', 'application/json')
    .send('{mal')
    .expect(400);
  expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message: 'Revisa los datos ingresados' });
});

it('no expone detalles en rutas inexistentes', async () => {
  const res = await request(t.server).get('/api/nada').expect(404);
  expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message: 'Revisa los datos ingresados' });
});

it('responde 401 sin sesión o con una cookie alterada', async () => {
  const res = await request(t.server).get('/api/probe/private').expect(401);
  expect(res.body).toEqual({ code: 'UNAUTHENTICATED', message: 'Inicia sesión para continuar' });
  const { cookie } = await t.createUser();
  await request(t.server).get('/api/probe/private').set('Cookie', `${cookie}x`).expect(401);
});

it('acepta una sesión válida', async () => {
  const user = await t.createUser();
  const res = await request(t.server)
    .get('/api/probe/private')
    .set('Cookie', user.cookie)
    .expect(200);
  expect(res.body).toEqual({ userId: user.id });
});

it('rechaza un cuerpo demasiado grande sin exponer detalles', async () => {
  const res = await request(t.server)
    .post('/api/probe/echo')
    .send({ texto: 'a'.repeat(200_000) })
    .expect(413);
  expect(res.body).toEqual({ code: 'VALIDATION_ERROR', message: 'Revisa los datos ingresados' });
});
