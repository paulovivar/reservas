import type { PasswordHasher, User, UserRepository } from './ports/auth.js';

export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(email: string, password: string): Promise<User> {
    return this.users.create(email, await this.hasher.hash(password));
  }
}
