import { z } from 'zod';

import { USER_ROLES } from '@/src/contexts/iam/domain/user/UserRole';
import { USER_STATUSES } from '@/src/contexts/iam/domain/user/UserStatus';

export const registerSchema = z.object({
  email: z.string().min(1),
  name: z.string().min(1),
  password: z.string().min(1),
});

export const loginSchema = z.object({
  email: z.string().min(1, 'El correo es obligatorio'),
  password: z.string().min(1, 'La contrasena es obligatoria'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'El refresh token es obligatorio'),
});

export const logoutSchema = z.object({
  refreshToken: z.string().min(1).optional(),
  allDevices: z.boolean().optional(),
});

export const createUserSchema = z.object({
  email: z.string().min(1),
  name: z.string().min(1),
  password: z.string().min(1),
  role: z.enum(USER_ROLES).optional(),
});

export const updateUserSchema = z
  .object({
    email: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    role: z.enum(USER_ROLES).optional(),
    status: z.enum(USER_STATUSES).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).optional(),
  newPassword: z.string().min(1, 'La nueva contrasena es obligatoria'),
});

export const listUsersQuerySchema = z.object({
  page: z.string().optional(),
  perPage: z.string().optional(),
  search: z.string().optional(),
  role: z.enum(USER_ROLES).optional(),
  status: z.enum(USER_STATUSES).optional(),
  includeDeleted: z.enum(['true', 'false']).optional(),
});
