import type { MigrationInterface, QueryRunner } from 'typeorm';

export class LoginAttempts1764600000002 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE login_attempt (
        email varchar(254) PRIMARY KEY,
        failed_count smallint NOT NULL CHECK (failed_count BETWEEN 1 AND 5),
        locked_until timestamptz
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE login_attempt');
  }
}
