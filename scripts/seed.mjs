#!/usr/bin/env node
/**
 * Crea el primer administrador a partir de las variables BOOTSTRAP_ADMIN_*.
 * Es idempotente: si el correo ya existe, no hace nada.
 *
 *   npm run db:seed
 */
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import process from 'node:process';

import bcrypt from 'bcryptjs';
import pg from 'pg';

for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(path.resolve(process.cwd(), file));
  } catch {
    // opcional
  }
}

const email = (process.env.BOOTSTRAP_ADMIN_EMAIL ?? 'admin@ecored.local').trim().toLowerCase();
const name = process.env.BOOTSTRAP_ADMIN_NAME ?? 'Administrador';
const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? 'Admin12345';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Falta DATABASE_URL');
  }
  if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD debe tener 8+ caracteres, con letras y numeros');
  }

  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  try {
    const existing = await client.query(
      'SELECT id FROM users WHERE email = $1 AND deleted_at IS NULL',
      [email],
    );

    if (existing.rowCount > 0) {
      console.log(`El usuario ${email} ya existe. Nada que hacer.`);
      return;
    }

    const now = new Date();

    await client.query(
      `INSERT INTO users (id, email, name, password_hash, role, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'ADMIN', 'ACTIVE', $5, $5)`,
      [randomUUID(), email, name, await bcrypt.hash(password, 12), now],
    );

    console.log(`Administrador creado: ${email}`);
    console.log('Cambie la contrasena despues del primer ingreso.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
