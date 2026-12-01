import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('court')
export class CourtEntity {
  @PrimaryColumn({ type: 'smallint' })
  id: number;

  @Column({ type: 'varchar', length: 50 })
  name: string;
}
