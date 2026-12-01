import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Court, CourtRepository } from '../../application/ports/reservations.js';
import { CourtEntity } from './court.entity.js';

@Injectable()
export class TypeOrmCourtRepository implements CourtRepository {
  constructor(
    @InjectRepository(CourtEntity) private readonly repository: Repository<CourtEntity>,
  ) {}

  list(): Promise<Court[]> {
    return this.repository.find({ order: { id: 'ASC' } });
  }
}
