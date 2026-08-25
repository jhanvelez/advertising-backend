import bcrypt from 'bcryptjs';

import type { PasswordHasher } from '@/src/contexts/iam/domain/ports/PasswordHasher';
import { HashedPassword, type PlainPassword } from '@/src/contexts/iam/domain/user/Password';

const DEFAULT_COST = 12;

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number = DEFAULT_COST) {}

  async hash(password: PlainPassword): Promise<HashedPassword> {
    return new HashedPassword(await bcrypt.hash(password.value, this.cost));
  }

  async verify(plainText: string, hash: HashedPassword): Promise<boolean> {
    if (!plainText) return false;

    try {
      return await bcrypt.compare(plainText, hash.value);
    } catch {
      return false;
    }
  }
}
