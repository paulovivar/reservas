import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Horario de reservas 07:00–24:00 (constitución 2.0.0). NOT VALID: no revisa filas anteriores. */
export class BookingHours1764600000004 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE reservation DROP CONSTRAINT reservation_start_hour_check');
    await queryRunner.query(
      'ALTER TABLE reservation ADD CONSTRAINT ck_reservation_start_hour CHECK (start_hour BETWEEN 7 AND 23) NOT VALID',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE reservation DROP CONSTRAINT ck_reservation_start_hour');
    await queryRunner.query(
      'ALTER TABLE reservation ADD CONSTRAINT reservation_start_hour_check CHECK (start_hour BETWEEN 0 AND 23)',
    );
  }
}
