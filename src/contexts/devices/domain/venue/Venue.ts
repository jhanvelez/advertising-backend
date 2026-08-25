import { BusinessRuleError } from '@/src/shared/domain/errors';
import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

export class VenueId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de centro comercial');
  }
}

export interface VenuePrimitives {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/** Centro comercial (o sede) que agrupa pantallas. */
export class Venue {
  private constructor(
    readonly id: VenueId,
    private _name: string,
    private _address: string | null,
    private _city: string | null,
    readonly createdAt: Date,
    private _updatedAt: Date,
    private _deletedAt: Date | null,
  ) {}

  static create(params: {
    id: VenueId;
    name: string;
    address?: string | null;
    city?: string | null;
    now: Date;
  }): Venue {
    return new Venue(
      params.id,
      Venue.assertName(params.name),
      Venue.normalize(params.address),
      Venue.normalize(params.city),
      params.now,
      params.now,
      null,
    );
  }

  static fromPrimitives(primitives: VenuePrimitives): Venue {
    return new Venue(
      new VenueId(primitives.id),
      primitives.name,
      primitives.address,
      primitives.city,
      primitives.createdAt,
      primitives.updatedAt,
      primitives.deletedAt,
    );
  }

  private static assertName(name: string): string {
    const trimmed = (name ?? '').trim();
    if (trimmed.length < 2 || trimmed.length > 150) {
      throw new BusinessRuleError(
        'El nombre del centro comercial debe tener entre 2 y 150 caracteres',
        'INVALID_VENUE_NAME',
      );
    }
    return trimmed;
  }

  private static normalize(value?: string | null): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed.length ? trimmed : null;
  }

  get name(): string {
    return this._name;
  }

  get address(): string | null {
    return this._address;
  }

  get city(): string | null {
    return this._city;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get deletedAt(): Date | null {
    return this._deletedAt;
  }

  get isDeleted(): boolean {
    return this._deletedAt !== null;
  }

  rename(name: string, now: Date): void {
    this._name = Venue.assertName(name);
    this._updatedAt = now;
  }

  relocate(address: string | null | undefined, city: string | null | undefined, now: Date): void {
    if (address !== undefined) this._address = Venue.normalize(address);
    if (city !== undefined) this._city = Venue.normalize(city);
    this._updatedAt = now;
  }

  softDelete(now: Date): void {
    if (this.isDeleted) {
      throw new BusinessRuleError('El centro comercial ya fue eliminado', 'VENUE_ALREADY_DELETED');
    }
    this._deletedAt = now;
    this._updatedAt = now;
  }

  toPrimitives(): VenuePrimitives {
    return {
      id: this.id.value,
      name: this._name,
      address: this._address,
      city: this._city,
      createdAt: this.createdAt,
      updatedAt: this._updatedAt,
      deletedAt: this._deletedAt,
    };
  }
}
