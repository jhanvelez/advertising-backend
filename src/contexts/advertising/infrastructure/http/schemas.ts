import { z } from 'zod';

import { ValidationError } from '@/src/shared/domain/errors';

import { CAMPAIGN_STATUSES } from '@/src/contexts/advertising/domain/campaign/CampaignStatus';
import { AGE_GROUPS, TARGET_GENDERS } from '@/src/contexts/advertising/domain/campaign/TargetAudience';

/** "ALL"/"TODOS" se acepta y el dominio lo expande a los cuatro grupos. */
const ageGroupsSchema = z
  .array(z.string().min(1))
  .min(1, 'Debe seleccionar al menos un grupo de edad');

export const createCampaignSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio'),
  description: z.string().min(1, 'La descripcion es obligatoria'),
  mediaAssetId: z.string().min(1, 'Debe adjuntar una imagen o video (mediaAssetId)'),
  targetGender: z.enum(TARGET_GENDERS),
  ageGroups: ageGroupsSchema,
  screenIds: z.array(z.string().min(1)).min(1, 'Debe asignar al menos una pantalla'),
  startsAt: z.string().min(1, 'La fecha inicial de vigencia es obligatoria'),
  endsAt: z.string().min(1, 'La fecha final de vigencia es obligatoria'),
  status: z.enum(CAMPAIGN_STATUSES).optional(),
  priority: z.number().int().min(-100).max(100).optional(),
  displayDurationSeconds: z.number().int().min(1).max(3600).optional(),
});

export const updateCampaignSchema = z
  .object({
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    mediaAssetId: z.string().min(1).optional(),
    targetGender: z.enum(TARGET_GENDERS).optional(),
    ageGroups: ageGroupsSchema.optional(),
    screenIds: z.array(z.string().min(1)).min(1).optional(),
    startsAt: z.string().min(1).optional(),
    endsAt: z.string().min(1).optional(),
    status: z.enum(CAMPAIGN_STATUSES).optional(),
    priority: z.number().int().min(-100).max(100).optional(),
    displayDurationSeconds: z.number().int().min(1).max(3600).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

export const changeStatusSchema = z.object({
  status: z.enum(CAMPAIGN_STATUSES),
});

const csvOrArray = z.union([z.string(), z.array(z.string())]).optional();

export const listCampaignsQuerySchema = z.object({
  page: z.string().optional(),
  perPage: z.string().optional(),
  search: z.string().optional(),
  status: csvOrArray,
  screenId: z.string().optional(),
  venueId: z.string().optional(),
  gender: z.enum(TARGET_GENDERS).optional(),
  ageGroup: z.enum(AGE_GROUPS).optional(),
  availableAt: z.string().optional(),
  available: z.enum(['true', 'false']).optional(),
  startsAfter: z.string().optional(),
  endsBefore: z.string().optional(),
  includeDeleted: z.enum(['true', 'false']).optional(),
});

export const availabilityQuerySchema = z.object({
  at: z.string().optional(),
  screenId: z.string().optional(),
  gender: z.enum(TARGET_GENDERS).optional(),
  ageGroup: z.enum(AGE_GROUPS).optional(),
});

/** Convierte "ACTIVE,PAUSED" o ?status=A&status=B en un arreglo. */
export function toStatusList(raw: string | string[] | undefined) {
  if (!raw) return undefined;

  const values = (Array.isArray(raw) ? raw : raw.split(','))
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);

  return values.length ? (values as (typeof CAMPAIGN_STATUSES)[number][]) : undefined;
}

/** Interpreta una fecha ISO de query param. */
export function toDate(raw: string | undefined, fallback?: Date): Date | undefined {
  if (!raw) return fallback;

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`"${raw}" no es una fecha ISO valida`, { received: raw });
  }

  return date;
}
