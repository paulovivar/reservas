import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { LoginAttemptRepository } from '../../application/ports/auth.js';

@Injectable()
export class PgLoginAttemptRepository implements LoginAttemptRepository {
  constructor(private readonly dataSource: DataSource) {}

  async countAttempt(email: string, now: Date, lockUntil: Date): Promise<boolean> {
    const rows: unknown[] = await this.dataSource.query(
      `INSERT INTO login_attempt AS a (email, failed_count)
       VALUES ($1, 1)
       ON CONFLICT (email) DO UPDATE SET
         failed_count = CASE WHEN a.locked_until IS NULL THEN a.failed_count + 1 ELSE 1 END,
         locked_until = CASE WHEN a.locked_until IS NULL AND a.failed_count + 1 = 5
                             THEN $3::timestamptz END
       WHERE a.locked_until IS NULL OR a.locked_until <= $2::timestamptz
       RETURNING a.email`,
      [email, now, lockUntil],
    );
    return rows.length > 0;
  }

  async clear(email: string): Promise<void> {
    await this.dataSource.query('DELETE FROM login_attempt WHERE email = $1', [email]);
  }
}
