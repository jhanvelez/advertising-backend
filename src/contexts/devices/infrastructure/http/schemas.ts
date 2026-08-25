import { z } from 'zod';

import {
  SCREEN_ORIENTATIONS,
  SCREEN_STATUSES,
} from '@/src/contexts/devices/domain/screen/ScreenValueObjects';

export const createVenueSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio'),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
});

export const updateVenueSchema = z
  .object({
    name: z.string().min(1).optional(),
    address: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

const resolutionSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const createScreenSchema = z.object({
  venueId: z.string().min(1, 'El centro comercial es obligatorio'),
  name: z.string().min(1, 'El nombre es obligatorio'),
  orientation: z.enum(SCREEN_ORIENTATIONS).optional(),
  resolution: resolutionSchema.optional(),
});

export const updateScreenSchema = z
  .object({
    venueId: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    orientation: z.enum(SCREEN_ORIENTATIONS).optional(),
    resolution: resolutionSchema.optional(),
    status: z.enum(SCREEN_STATUSES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

export const listVenuesQuerySchema = z.object({
  page: z.string().optional(),
  perPage: z.string().optional(),
  search: z.string().optional(),
  includeDeleted: z.enum(['true', 'false']).optional(),
});

export const listScreensQuerySchema = z.object({
  page: z.string().optional(),
  perPage: z.string().optional(),
  search: z.string().optional(),
  venueId: z.string().optional(),
  status: z.enum(SCREEN_STATUSES).optional(),
  includeDeleted: z.enum(['true', 'false']).optional(),
});
