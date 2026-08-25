import { BusinessRuleError } from '@/src/shared/domain/errors';

import { VenueId } from '../venue/Venue';
import {
  Resolution,
  ScreenId,
  ScreenOrientation,
  ScreenStatus,
  type ScreenOrientationValue,
  type ScreenStatusValue,
} from './ScreenValueObjects';

export interface ScreenPrimitives {
  id: string;
  venueId: string;
  name: string;
  orientation: ScreenOrientationValue;
  widthPx: number;
  heightPx: number;
  status: ScreenStatusValue;
  apiKeyHash: string;
  lastSeenAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Pantalla fisica donde corre el reproductor Electron.
 *
 * Se autentica con una llave propia (`apiKeyHash`): el reproductor nunca usa
 * credenciales de usuario.
 */
export class Screen {
  private constructor(
    readonly id: ScreenId,
    private _venueId: VenueId,
    private _name: string,
    private _orientation: ScreenOrientation,
    private _resolution: Resolution,
    private _status: ScreenStatus,
    private _apiKeyHash: string,
    private _lastSeenAt: Date | null,
    readonly createdAt: Date,
    private _updatedAt: Date,
    private _deletedAt: Date | null,
  ) {}

  static create(params: {
    id: ScreenId;
    venueId: VenueId;
    name: string;
    orientation?: ScreenOrientation;
    resolution?: Resolution;
    apiKeyHash: string;
    now: Date;
  }): Screen {
    return new Screen(
      params.id,
      params.venueId,
      Screen.assertName(params.name),
      params.orientation ?? ScreenOrientation.portrait(),
      params.resolution ?? Resolution.fullHdPortrait(),
      ScreenStatus.active(),
      params.apiKeyHash,
      null,
      params.now,
      params.now,
      null,
    );
  }

  static fromPrimitives(primitives: ScreenPrimitives): Screen {
    return new Screen(
      new ScreenId(primitives.id),
      new VenueId(primitives.venueId),
      primitives.name,
      new ScreenOrientation(primitives.orientation),
      new Resolution(primitives.widthPx, primitives.heightPx),
      new ScreenStatus(primitives.status),
      primitives.apiKeyHash,
      primitives.lastSeenAt,
      primitives.createdAt,
      primitives.updatedAt,
      primitives.deletedAt,
    );
  }

  private static assertName(name: string): string {
    const trimmed = (name ?? '').trim();
    if (trimmed.length < 2 || trimmed.length > 150) {
      throw new BusinessRuleError(
        'El nombre de la pantalla debe tener entre 2 y 150 caracteres',
        'INVALID_SCREEN_NAME',
      );
    }
    return trimmed;
  }

  get venueId(): VenueId {
    return this._venueId;
  }

  get name(): string {
    return this._name;
  }

  get orientation(): ScreenOrientation {
    return this._orientation;
  }

  get resolution(): Resolution {
    return this._resolution;
  }

  get status(): ScreenStatus {
    return this._status;
  }

  get apiKeyHash(): string {
    return this._apiKeyHash;
  }

  get lastSeenAt(): Date | null {
    return this._lastSeenAt;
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

  canReceivePlaylist(): boolean {
    return !this.isDeleted && this._status.canPlay();
  }

  rename(name: string, now: Date): void {
    this._name = Screen.assertName(name);
    this._updatedAt = now;
  }

  moveTo(venueId: VenueId, now: Date): void {
    this._venueId = venueId;
    this._updatedAt = now;
  }

  reconfigure(orientation: ScreenOrientation, resolution: Resolution, now: Date): void {
    this._orientation = orientation;
    this._resolution = resolution;
    this._updatedAt = now;
  }

  changeStatus(status: ScreenStatus, now: Date): void {
    this._status = status;
    this._updatedAt = now;
  }

  /** Rota la llave del dispositivo; la anterior deja de servir de inmediato. */
  rotateApiKey(apiKeyHash: string, now: Date): void {
    this._apiKeyHash = apiKeyHash;
    this._updatedAt = now;
  }

  registerHeartbeat(now: Date): void {
    this._lastSeenAt = now;
  }

  softDelete(now: Date): void {
    if (this.isDeleted) {
      throw new BusinessRuleError('La pantalla ya fue eliminada', 'SCREEN_ALREADY_DELETED');
    }
    this._deletedAt = now;
    this._updatedAt = now;
  }

  toPrimitives(): ScreenPrimitives {
    return {
      id: this.id.value,
      venueId: this._venueId.value,
      name: this._name,
      orientation: this._orientation.value,
      widthPx: this._resolution.width,
      heightPx: this._resolution.height,
      status: this._status.value,
      apiKeyHash: this._apiKeyHash,
      lastSeenAt: this._lastSeenAt,
      createdAt: this.createdAt,
      updatedAt: this._updatedAt,
      deletedAt: this._deletedAt,
    };
  }
}
