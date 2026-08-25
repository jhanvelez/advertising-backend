import { randomUUID } from 'node:crypto';

import type { IdGenerator } from '@/src/shared/domain/ports/IdGenerator';

export class UuidGenerator implements IdGenerator {
  generate(): string {
    return randomUUID();
  }
}
