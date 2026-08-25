import type { HashedPassword, PlainPassword } from '../user/Password';

/**
 * Puerto de hashing de contrasenas (adaptador actual: bcrypt).
 *
 * `hash` exige un PlainPassword porque aplica la politica de contrasenas;
 * `verify` recibe texto plano crudo para poder validar credenciales antiguas
 * que fueron creadas bajo una politica anterior.
 */
export interface PasswordHasher {
  hash(password: PlainPassword): Promise<HashedPassword>;
  verify(plainText: string, hash: HashedPassword): Promise<boolean>;
}
