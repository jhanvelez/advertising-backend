import { z } from 'zod';

/**
 * Configuracion de la aplicacion. Se lee una sola vez y de forma perezosa para
 * que `next build` no falle en entornos donde todavia no hay variables.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).default(10),
  DATABASE_SSL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres'),
  JWT_ISSUER: z.string().default('advertising-backend'),
  JWT_AUDIENCE: z.string().default('advertising-clients'),
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).default(30),

  STORAGE_DIR: z.string().default('./storage/media'),
  MAX_UPLOAD_BYTES: z.coerce.number().int().min(1).default(524_288_000),
  PUBLIC_BASE_URL: z.string().default('http://localhost:3000'),
  CORS_ALLOWED_ORIGINS: z.string().default('*'),
});

export type AppConfig = z.infer<typeof envSchema>;

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Configuracion invalida:\n${issues}`);
  }

  cached = parsed.data;
  return cached;
}

/** Solo para tests: descarta la configuracion memorizada. */
export function resetConfigCache(): void {
  cached = null;
}
