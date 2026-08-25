#!/usr/bin/env node
/**
 * Ejecuta las migraciones SQL de database/migrations en orden alfabetico.
 * Cada archivo se aplica una sola vez y queda registrado en schema_migrations.
 *
 *   npm run db:migrate
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import pg from 'pg';

loadEnv();

const MIGRATIONS_DIR = path.resolve(process.cwd(), 'database/migrations');

function loadEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      process.loadEnvFile(path.resolve(process.cwd(), file));
    } catch {
      // El archivo puede no existir: se usan las variables del entorno.
    }
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Falta DATABASE_URL (defina el archivo .env o la variable de entorno)');
  }

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name        TEXT PRIMARY KEY,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    const applied = new Set(
      (await client.query('SELECT name FROM schema_migrations')).rows.map((row) => row.name),
    );

    const files = (await readdir(MIGRATIONS_DIR)).filter((file) => file.endsWith('.sql')).sort();

    let executed = 0;

    for (const file of files) {
      if (applied.has(file)) {
        console.log(`= ${file} (ya aplicada)`);
        continue;
      }

      const sql = await readFile(path.join(MIGRATIONS_DIR, file), 'utf8');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
        executed += 1;
        console.log(`+ ${file}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Fallo la migracion ${file}: ${error.message}`);
      }
    }

    console.log(executed === 0 ? 'Base de datos al dia.' : `${executed} migracion(es) aplicada(s).`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
