import { BusinessRuleError, ValidationError } from '@/src/shared/domain/errors';
import { DateTimeRange } from '@/src/shared/domain/value-objects/DateTimeRange';

import { ScreenId } from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

import { MediaAssetId } from '../media/MediaAsset';
import {
  CampaignId,
  CampaignStatus,
  type AvailabilityState,
  type CampaignStatusValue,
} from './CampaignStatus';
import { TargetAudience, type AgeGroupValue, type TargetGenderValue } from './TargetAudience';

export const MIN_DISPLAY_SECONDS = 1;
export const MAX_DISPLAY_SECONDS = 3600;
export const DEFAULT_DISPLAY_SECONDS = 15;

export interface CampaignPrimitives {
  id: string;
  name: string;
  description: string;
  mediaAssetId: string;
  targetGender: TargetGenderValue;
  ageGroups: AgeGroupValue[];
  startsAt: Date;
  endsAt: Date;
  status: CampaignStatusValue;
  priority: number;
  displayDurationSeconds: number;
  screenIds: string[];
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Agregado raiz de la publicidad.
 *
 * Reune el contenido (media), a quien va dirigido (audiencia), donde se emite
 * (pantallas) y cuando esta disponible (vigencia + estado).
 */
export class Campaign {
  private constructor(
    readonly id: CampaignId,
    private _name: string,
    private _description: string,
    private _mediaAssetId: MediaAssetId,
    private _audience: TargetAudience,
    private _schedule: DateTimeRange,
    private _status: CampaignStatus,
    private _priority: number,
    private _displayDurationSeconds: number,
    private _screenIds: ScreenId[],
    readonly createdBy: string | null,
    readonly createdAt: Date,
    private _updatedAt: Date,
    private _deletedAt: Date | null,
  ) {}

  static create(params: {
    id: CampaignId;
    name: string;
    description: string;
    mediaAssetId: MediaAssetId;
    audience: TargetAudience;
    schedule: DateTimeRange;
    status?: CampaignStatus;
    priority?: number;
    displayDurationSeconds?: number;
    screenIds: ScreenId[];
    createdBy: string | null;
    now: Date;
  }): Campaign {
    return new Campaign(
      params.id,
      Campaign.assertName(params.name),
      Campaign.assertDescription(params.description),
      params.mediaAssetId,
      params.audience,
      params.schedule,
      params.status ?? CampaignStatus.scheduled(),
      Campaign.assertPriority(params.priority ?? 0),
      Campaign.assertDisplayDuration(params.displayDurationSeconds ?? DEFAULT_DISPLAY_SECONDS),
      Campaign.assertScreens(params.screenIds),
      params.createdBy,
      params.now,
      params.now,
      null,
    );
  }

  static fromPrimitives(primitives: CampaignPrimitives): Campaign {
    return new Campaign(
      new CampaignId(primitives.id),
      primitives.name,
      primitives.description,
      new MediaAssetId(primitives.mediaAssetId),
      TargetAudience.create(primitives.targetGender, primitives.ageGroups),
      DateTimeRange.create(primitives.startsAt, primitives.endsAt),
      new CampaignStatus(primitives.status),
      primitives.priority,
      primitives.displayDurationSeconds,
      primitives.screenIds.map((id) => new ScreenId(id)),
      primitives.createdBy,
      primitives.createdAt,
      primitives.updatedAt,
      primitives.deletedAt,
    );
  }

  private static assertName(name: string): string {
    const trimmed = (name ?? '').trim();
    if (trimmed.length < 3 || trimmed.length > 150) {
      throw new ValidationError('El nombre de la campana debe tener entre 3 y 150 caracteres');
    }
    return trimmed;
  }

  private static assertDescription(description: string): string {
    const trimmed = (description ?? '').trim();
    if (trimmed.length < 3 || trimmed.length > 2000) {
      throw new ValidationError('La descripcion debe tener entre 3 y 2000 caracteres');
    }
    return trimmed;
  }

  private static assertPriority(priority: number): number {
    if (!Number.isInteger(priority) || priority < -100 || priority > 100) {
      throw new ValidationError('La prioridad debe ser un entero entre -100 y 100');
    }
    return priority;
  }

  private static assertDisplayDuration(seconds: number): number {
    if (!Number.isInteger(seconds) || seconds < MIN_DISPLAY_SECONDS || seconds > MAX_DISPLAY_SECONDS) {
      throw new ValidationError(
        `La duracion en pantalla debe ser un entero entre ${MIN_DISPLAY_SECONDS} y ${MAX_DISPLAY_SECONDS} segundos`,
      );
    }
    return seconds;
  }

  private static assertScreens(screenIds: ScreenId[]): ScreenId[] {
    if (!screenIds || screenIds.length === 0) {
      throw new ValidationError('La campana debe tener al menos una pantalla asignada');
    }

    const unique = new Map(screenIds.map((id) => [id.value, id]));
    return [...unique.values()];
  }

  get name(): string {
    return this._name;
  }

  get description(): string {
    return this._description;
  }

  get mediaAssetId(): MediaAssetId {
    return this._mediaAssetId;
  }

  get audience(): TargetAudience {
    return this._audience;
  }

  get schedule(): DateTimeRange {
    return this._schedule;
  }

  get status(): CampaignStatus {
    return this._status;
  }

  get priority(): number {
    return this._priority;
  }

  get displayDurationSeconds(): number {
    return this._displayDurationSeconds;
  }

  get screenIds(): readonly ScreenId[] {
    return this._screenIds;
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

  /**
   * Disponibilidad efectiva en un instante dado. Es la regla que alimenta el
   * endpoint del reproductor.
   */
  availabilityAt(now: Date): AvailabilityState {
    if (this.isDeleted || !this._status.allowsBroadcast()) return 'INACTIVE';
    if (this._schedule.startsAfter(now)) return 'PENDING';
    if (this._schedule.endedBefore(now)) return 'EXPIRED';
    return 'AVAILABLE';
  }

  isAvailableAt(now: Date): boolean {
    return this.availabilityAt(now) === 'AVAILABLE';
  }

  isAssignedTo(screenId: ScreenId): boolean {
    return this._screenIds.some((id) => id.equals(screenId));
  }

  rename(name: string, now: Date): void {
    this._name = Campaign.assertName(name);
    this.touch(now);
  }

  describe(description: string, now: Date): void {
    this._description = Campaign.assertDescription(description);
    this.touch(now);
  }

  replaceMedia(mediaAssetId: MediaAssetId, now: Date): void {
    this._mediaAssetId = mediaAssetId;
    this.touch(now);
  }

  retarget(audience: TargetAudience, now: Date): void {
    this._audience = audience;
    this.touch(now);
  }

  reschedule(schedule: DateTimeRange, now: Date): void {
    this._schedule = schedule;
    this.touch(now);
  }

  changeStatus(status: CampaignStatus, now: Date): void {
    if (this._status.equals(status)) return;

    this._status.assertCanTransitionTo(status);
    this._status = status;
    this.touch(now);
  }

  changePriority(priority: number, now: Date): void {
    this._priority = Campaign.assertPriority(priority);
    this.touch(now);
  }

  changeDisplayDuration(seconds: number, now: Date): void {
    this._displayDurationSeconds = Campaign.assertDisplayDuration(seconds);
    this.touch(now);
  }

  assignScreens(screenIds: ScreenId[], now: Date): void {
    this._screenIds = Campaign.assertScreens(screenIds);
    this.touch(now);
  }

  /** Borrado logico: la campana desaparece del panel y de las pantallas. */
  softDelete(now: Date): void {
    if (this.isDeleted) {
      throw new BusinessRuleError('La campana ya fue eliminada', 'CAMPAIGN_ALREADY_DELETED');
    }
    this._deletedAt = now;
    this.touch(now);
  }

  restore(now: Date): void {
    if (!this.isDeleted) {
      throw new BusinessRuleError('La campana no esta eliminada', 'CAMPAIGN_NOT_DELETED');
    }
    this._deletedAt = null;
    this.touch(now);
  }

  private touch(now: Date): void {
    this._updatedAt = now;
  }

  toPrimitives(): CampaignPrimitives {
    return {
      id: this.id.value,
      name: this._name,
      description: this._description,
      mediaAssetId: this._mediaAssetId.value,
      targetGender: this._audience.gender.value,
      ageGroups: this._audience.ageGroups.toArray(),
      startsAt: this._schedule.start,
      endsAt: this._schedule.end,
      status: this._status.value,
      priority: this._priority,
      displayDurationSeconds: this._displayDurationSeconds,
      screenIds: this._screenIds.map((id) => id.value),
      createdBy: this.createdBy,
      createdAt: this.createdAt,
      updatedAt: this._updatedAt,
      deletedAt: this._deletedAt,
    };
  }
}
