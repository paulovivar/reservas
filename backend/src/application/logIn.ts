import { DomainError } from '../domain/errors.js';
import type { LoginAttemptRepository, PasswordHasher, User, UserRepository } from './ports/auth.js';
import type { Clock } from './ports/clock.js';

const LOCK_MS = 15 * 60 * 1000;

export class LogIn {
  constructor(
    private readonly users: UserRepository,
    private readonly attempts: LoginAttemptRepository,
    private readonly hasher: PasswordHasher,
    private readonly clock: Clock,
  ) {}

  async execute(email: string, password: string): Promise<User> {
    const now = this.clock.now();
    const lockUntil = new Date(now.getTime() + LOCK_MS);
    // Se cuenta antes de verificar para que las peticiones simultáneas no evadan el límite.
    if (!(await this.attempts.countAttempt(email, now, lockUntil))) {
      throw new DomainError('TOO_MANY_ATTEMPTS');
    }
    const user = await this.users.findByEmail(email);
    const matches = await this.hasher.verify(password, user?.passwordHash ?? null);
    if (!user || !matches) throw new DomainError('INVALID_CREDENTIALS');
    await this.attempts.clear(email);
    return { id: user.id, email: user.email };
  }
}
