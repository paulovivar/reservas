import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { PasswordHasher } from '../application/ports/auth.js';

const KEY_LENGTH = 32;
const OPTIONS = { N: 2 ** 16, r: 8, p: 2, maxmem: 256 * 1024 * 1024 };

const derive = (password: string, salt: Buffer): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, OPTIONS, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });

const DUMMY_HASH = `${randomBytes(16).toString('base64')}:${randomBytes(KEY_LENGTH).toString('base64')}`;

export class ScryptHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    return `${salt.toString('base64')}:${(await derive(password, salt)).toString('base64')}`;
  }

  async verify(password: string, hash: string | null): Promise<boolean> {
    const [salt, expected] = (hash ?? DUMMY_HASH)
      .split(':')
      .map((part) => Buffer.from(part, 'base64'));
    const key = await derive(password, salt);
    return hash !== null && timingSafeEqual(key, expected);
  }
}
