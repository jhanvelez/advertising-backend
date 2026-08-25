import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';

import { getConfig } from '@/src/shared/infrastructure/config/env';

/**
 * Pool de PostgreSQL compartido por todos los repositorios.
 *
 * Se guarda en `globalThis` porque el hot-reload de `next dev` re-evalua los
 * modulos y crearia un pool nuevo (y fugas de conexiones) en cada cambio.
 */
const GLOBAL_KEY = Symbol.for('advertising.pg.pool');

type GlobalWithPool = typeof globalThis & { [GLOBAL_KEY]?: Pool };

export function getPool(): Pool {
  const scope = globalThis as GlobalWithPool;
  if (scope[GLOBAL_KEY]) return scope[GLOBAL_KEY];

  const config = getConfig();
  const pool = new Pool({
    connectionString: config.DATABASE_URL,
    max: config.DATABASE_POOL_MAX,
    ssl: config.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
    application_name: 'advertising-backend',
  });

  pool.on('error', (error) => {
    console.error('[postgres] error en cliente inactivo', error);
  });

  scope[GLOBAL_KEY] = pool;
  return pool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params as unknown[]);
}

/** Ejecuta un bloque dentro de una transaccion y hace rollback ante cualquier error. */
export async function withTransaction<T>(handler: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await handler(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function closePool(): Promise<void> {
  const scope = globalThis as GlobalWithPool;
  if (scope[GLOBAL_KEY]) {
    await scope[GLOBAL_KEY].end();
    delete scope[GLOBAL_KEY];
  }
}
