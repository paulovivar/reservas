import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { User, UserCredentials, UserRepository } from '../../application/ports/auth.js';
import { DomainError } from '../../domain/errors.js';
import { violatedUnique } from './pgErrors.js';
import { UserEntity } from './user.entity.js';

@Injectable()
export class TypeOrmUserRepository implements UserRepository {
  constructor(@InjectRepository(UserEntity) private readonly repository: Repository<UserEntity>) {}

  async create(email: string, passwordHash: string): Promise<User> {
    try {
      const { id } = await this.repository.save({ email, passwordHash });
      return { id, email };
    } catch (error) {
      if (violatedUnique(error) !== undefined) throw new DomainError('EMAIL_TAKEN');
      throw error;
    }
  }

  findByEmail(email: string): Promise<UserCredentials | null> {
    return this.repository.findOneBy({ email });
  }

  async findById(id: string): Promise<User | null> {
    const user = await this.repository.findOneBy({ id });
    return user && { id: user.id, email: user.email };
  }
}
