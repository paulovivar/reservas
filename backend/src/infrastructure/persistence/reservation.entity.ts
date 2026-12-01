import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('reservation')
export class ReservationEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'court_id', type: 'smallint' })
  courtId: number;

  @Column({ type: 'date' })
  date: string;

  @Column({ name: 'start_hour', type: 'smallint' })
  startHour: number;

  @Column({ type: 'varchar', length: 10, default: 'active' })
  status: 'active' | 'cancelled';
}
