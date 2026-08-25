import { ok } from '@/src/shared/infrastructure/http/ApiResponse';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';
import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

/** Tablas sin las cuales el API no puede atender ninguna peticion util. */
const REQUIRED_TABLES = ['users', 'refresh_tokens', 'venues', 'screens', 'media_assets', 'campaigns'] as const;

interface HealthReport {
  status: 'ok' | 'degraded';
  database: 'up' | 'down';
  /** `ready` = las migraciones estan aplicadas; `missing` = falta ejecutarlas. */
  schema: 'ready' | 'missing' | 'unknown';
  missingTables: string[];
  appliedMigrations: string[];
  hint: string | null;
  timestamp: string;
}

/**
 * GET /api/health - estado del servicio.
 *
 * Comprueba la conexion Y el esquema por separado: un `SELECT 1` correcto solo
 * prueba que PostgreSQL responde, no que las migraciones se hayan ejecutado. Sin
 * esa distincion una base conectada pero vacia se diagnostica como "BD caida".
 */
export const GET = withApiHandler(async () => {
  const report: HealthReport = {
    status: 'ok',
    database: 'up',
    schema: 'unknown',
    missingTables: [],
    appliedMigrations: [],
    hint: null,
    timestamp: new Date().toISOString(),
  };

  try {
    await query('SELECT 1');
  } catch {
    report.database = 'down';
    report.status = 'degraded';
    report.hint = 'No hay conexion con PostgreSQL: revise DATABASE_URL y que el contenedor este arriba.';
    return ok(report, undefined, { status: 503 });
  }

  try {
    const present = await query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.tables
       WHERE table_schema = current_schema() AND table_name = ANY($1)`,
      [[...REQUIRED_TABLES]],
    );

    const found = new Set(present.rows.map((row) => row.table_name));
    report.missingTables = REQUIRED_TABLES.filter((table) => !found.has(table));
    report.schema = report.missingTables.length === 0 ? 'ready' : 'missing';

    if (report.schema === 'missing') {
      report.status = 'degraded';
      report.hint =
        'PostgreSQL responde pero faltan tablas: ejecute las migraciones con ' +
        '`docker compose exec backend node scripts/migrate.mjs` y luego `node scripts/seed.mjs`.';
    }
  } catch (error) {
    report.schema = 'unknown';
    report.status = 'degraded';
    report.hint = `No se pudo inspeccionar el esquema: ${(error as Error).message}`;
    return ok(report, undefined, { status: 503 });
  }

  if (report.schema === 'ready') {
    try {
      const migrations = await query<{ name: string }>(
        'SELECT name FROM schema_migrations ORDER BY name',
      );
      report.appliedMigrations = migrations.rows.map((row) => row.name);
    } catch {
      // La tabla de control es informativa: su ausencia no degrada el servicio.
    }
  }

  return ok(report, undefined, { status: report.status === 'ok' ? 200 : 503 });
});
