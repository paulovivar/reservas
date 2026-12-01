import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LogIn } from './application/logIn.js';
import { CLOCK, type Clock } from './application/ports/clock.js';
import { RegisterUser } from './application/registerUser.js';
import { PgLoginAttemptRepository } from './infrastructure/persistence/loginAttempt.repository.js';
import { UserEntity } from './infrastructure/persistence/user.entity.js';
import { TypeOrmUserRepository } from './infrastructure/persistence/user.repository.js';
import { ScryptHasher } from './infrastructure/scryptHasher.js';
import { AuthController } from './presentation/auth/auth.controller.js';
import { USER_REPOSITORY } from './presentation/auth/tokens.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity])],
  controllers: [AuthController],
  providers: [
    ScryptHasher,
    PgLoginAttemptRepository,
    { provide: USER_REPOSITORY, useClass: TypeOrmUserRepository },
    {
      provide: RegisterUser,
      inject: [USER_REPOSITORY, ScryptHasher],
      useFactory: (users: TypeOrmUserRepository, hasher: ScryptHasher) =>
        new RegisterUser(users, hasher),
    },
    {
      provide: LogIn,
      inject: [USER_REPOSITORY, PgLoginAttemptRepository, ScryptHasher, CLOCK],
      useFactory: (
        users: TypeOrmUserRepository,
        attempts: PgLoginAttemptRepository,
        hasher: ScryptHasher,
        clock: Clock,
      ) => new LogIn(users, attempts, hasher, clock),
    },
  ],
})
export class AuthModule {}
