import { BusinessRuleError, ValidationError } from '@/src/shared/domain/errors';
import { UniqueId } from '@/src/shared/domain/value-objects/UniqueId';

export class CampaignId extends UniqueId {
  constructor(value: string) {
    super(value, 'El id de campana');
  }
}

export const CAMPAIGN_STATUSES = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'ARCHIVED'] as const;
export type CampaignStatusValue = (typeof CAMPAIGN_STATUSES)[number];

/** Etiquetas del panel (columna "Estado"). */
export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatusValue, string> = {
  DRAFT: 'Borrador',
  SCHEDULED: 'Programada',
  ACTIVE: 'Activa',
  PAUSED: 'Pausada',
  ARCHIVED: 'Archivada',
};

/**
 * Estado declarado por el operador.
 *
 * Solo SCHEDULED y ACTIVE habilitan la emision; la disponibilidad real ademas
 * exige que el instante consultado caiga dentro de la vigencia.
 */
export class CampaignStatus {
  private static readonly TRANSITIONS: Record<CampaignStatusValue, readonly CampaignStatusValue[]> = {
    DRAFT: ['DRAFT', 'SCHEDULED', 'ACTIVE', 'ARCHIVED'],
    SCHEDULED: ['SCHEDULED', 'ACTIVE', 'PAUSED', 'DRAFT', 'ARCHIVED'],
    ACTIVE: ['ACTIVE', 'PAUSED', 'SCHEDULED', 'ARCHIVED'],
    PAUSED: ['PAUSED', 'ACTIVE', 'SCHEDULED', 'ARCHIVED'],
    ARCHIVED: ['ARCHIVED', 'DRAFT'],
  };

  readonly value: CampaignStatusValue;

  constructor(value: string) {
    const normalized = String(value ?? '').toUpperCase() as CampaignStatusValue;
    if (!CAMPAIGN_STATUSES.includes(normalized)) {
      throw new ValidationError(`El estado debe ser uno de: ${CAMPAIGN_STATUSES.join(', ')}`, {
        received: value,
      });
    }
    this.value = normalized;
  }

  static scheduled(): CampaignStatus {
    return new CampaignStatus('SCHEDULED');
  }

  /** Estados que el reproductor puede llegar a emitir. */
  static broadcastable(): CampaignStatusValue[] {
    return ['SCHEDULED', 'ACTIVE'];
  }

  allowsBroadcast(): boolean {
    return this.value === 'SCHEDULED' || this.value === 'ACTIVE';
  }

  assertCanTransitionTo(next: CampaignStatus): void {
    if (!CampaignStatus.TRANSITIONS[this.value].includes(next.value)) {
      throw new BusinessRuleError(
        `No se puede pasar de ${CAMPAIGN_STATUS_LABELS[this.value]} a ${CAMPAIGN_STATUS_LABELS[next.value]}`,
        'INVALID_STATUS_TRANSITION',
        { from: this.value, to: next.value },
      );
    }
  }

  equals(other: CampaignStatus): boolean {
    return other.value === this.value;
  }

  toString(): string {
    return this.value;
  }
}

export const AVAILABILITY_STATES = ['AVAILABLE', 'PENDING', 'EXPIRED', 'INACTIVE'] as const;
export type AvailabilityState = (typeof AVAILABILITY_STATES)[number];
