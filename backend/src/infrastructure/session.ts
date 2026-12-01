import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import connectPgSimple from 'connect-pg-simple';
import type { RequestHandler } from 'express';
import session from 'express-session';
import { SESSION_COOKIE } from '../application/ports/session.js';
import { requireEnv } from './env.js';

export const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const PgStore = connectPgSimple(session);

@Injectable()
export class SessionMiddleware implements OnModuleDestroy {
  private readonly store = new PgStore({
    conObject: { connectionString: requireEnv('DATABASE_URL') },
    tableName: 'user_session',
  });

  readonly handler: RequestHandler = session({
    store: this.store,
    name: SESSION_COOKIE,
    secret: requireEnv('SESSION_SECRET'),
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_MAX_AGE_MS,
    },
  });

  async onModuleDestroy(): Promise<void> {
    await this.store.close();
  }
}
