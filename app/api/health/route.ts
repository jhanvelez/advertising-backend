import { ok } from '@/src/shared/infrastructure/http/ApiResponse';
import { withApiHandler } from '@/src/shared/infrastructure/http/withApiHandler';
import { query } from '@/src/shared/infrastructure/persistence/PostgresConnection';

/** GET /api/health - estado del servicio y de la base de datos. */
export const GET = withApiHandler(async () => {
  let database: 'up' | 'down' = 'up';

  try {
    await query('SELECT 1');
  } catch {
    database = 'down';
  }

  return ok(
    {
      status: database === 'up' ? 'ok' : 'degraded',
      database,
      timestamp: new Date().toISOString(),
    },
    undefined,
    { status: database === 'up' ? 200 : 503 },
  );
});
