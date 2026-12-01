import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CourtsAndReservations1764600000003 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE court (
        id smallint PRIMARY KEY CHECK (id BETWEEN 1 AND 5),
        name varchar(50) NOT NULL UNIQUE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE reservation (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id uuid NOT NULL REFERENCES app_user (id),
        court_id smallint NOT NULL REFERENCES court (id),
        date date NOT NULL,
        start_hour smallint NOT NULL CHECK (start_hour BETWEEN 0 AND 23),
        status varchar(10) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
        created_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX ux_reservation_court_slot
      ON reservation (court_id, date, start_hour) WHERE status = 'active'
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX ux_reservation_user_slot
      ON reservation (user_id, date, start_hour) WHERE status = 'active'
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE reservation');
    await queryRunner.query('DROP TABLE court');
  }
}
