import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

export class UserId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de usuario');
  }
}
