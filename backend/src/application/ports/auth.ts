export interface User {
  id: string;
  email: string;
}

export interface UserCredentials extends User {
  passwordHash: string;
}

export interface UserRepository {
  /** Lanza EMAIL_TAKEN si el correo ya existe. */
  create(email: string, passwordHash: string): Promise<User>;
  findByEmail(email: string): Promise<UserCredentials | null>;
  findById(id: string): Promise<User | null>;
}

export interface LoginAttemptRepository {
  /** Cuenta el intento de forma atómica; devuelve false si el correo está bloqueado. */
  countAttempt(email: string, now: Date, lockUntil: Date): Promise<boolean>;
  clear(email: string): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  /** Con hash nulo hace el mismo trabajo y devuelve false, para igualar los tiempos. */
  verify(password: string, hash: string | null): Promise<boolean>;
}
