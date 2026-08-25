import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

import type { SecretGenerator } from '@/src/contexts/iam/domain/ports/TokenService';

/**
 * Secretos opacos para refresh tokens y llaves de pantalla.
 *
 * Se guarda el SHA-256 del secreto: al ser aleatorio de alta entropia no hace
 * falta bcrypt, y un hash deterministico permite buscarlo por indice unico.
 */
export class CryptoSecretGenerator implements SecretGenerator {
  generate(byteLength = 32): string {
    return randomBytes(byteLength).toString('base64url');
  }

  hash(secret: string): string {
    return createHash('sha256').update(secret, 'utf8').digest('hex');
  }

  matches(secret: string, expectedHash: string): boolean {
    const actual = Buffer.from(this.hash(secret), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');

    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
