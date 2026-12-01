import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import type { Server } from 'node:http';
import { fileURLToPath } from 'node:url';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { sign } from 'cookie-signature';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module.js';
import { CLOCK } from '../../src/application/ports/clock.js';
import { SESSION_COOKIE } from '../../src/application/ports/session.js';
import { configureApp } from '../../src/configureApp.js';
import { SESSION_MAX_AGE_MS } from '../../src/infrastructure/session.js';

const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !new URL(testUrl).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL debe apuntar a una base terminada en _test');
}
process.env.DATABASE_URL = testUrl;
process.env.SESSION_SECRET = 'secreto-de-pruebas';

/** 2026-12-01 14:20 en el club. */
export const DEFAULT_NOW = '2026-12-01T19:20:00Z';

export const createTestApp = async (controllers: Type[] = []) => {
  const clock = { current: new Date(DEFAULT_NOW), now: () => clock.current };
  const module = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(CLOCK)
    .useValue(clock)
    .compile();
  const app: INestApplication = module.createNestApplication({ logger: false });
  configureApp(app);
  await app.listen(0, '127.0.0.1');
  const db = app.get(DataSource);

  const reset = async () => {
    clock.current = new Date(DEFAULT_NOW);
    const tables: { tablename: string }[] = await db.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'
       AND tablename IN ('reservation', 'login_attempt', 'user_session', 'app_user')`,
    );
    await db.query(`TRUNCATE ${tables.map((table) => table.tablename).join(', ')}`);
  };

  const createUser = async (email = `${randomUUID()}@prueba.ec`) => {
    const [{ id }] = await db.query(
      `INSERT INTO app_user (email, password_hash) VALUES ($1, 'sin-uso') RETURNING id`,
      [email],
    );
    const sid = randomUUID();
    const sess = { cookie: { originalMaxAge: SESSION_MAX_AGE_MS, path: '/' }, userId: id };
    await db.query(
      `INSERT INTO user_session (sid, sess, expire) VALUES ($1, $2, now() + interval '24 hours')`,
      [sid, JSON.stringify(sess)],
    );
    const signed = `s:${sign(sid, process.env.SESSION_SECRET!)}`;
    const cookie = `${SESSION_COOKIE}=${encodeURIComponent(signed)}`;
    return { id: id as string, email, sid, cookie };
  };

  return { app, db, clock, reset, createUser, server: app.getHttpServer() as Server };
};

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;
