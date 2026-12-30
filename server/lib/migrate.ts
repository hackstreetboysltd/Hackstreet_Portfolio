import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type pg from 'pg'
import { loadConfig, type Config } from './config.js'
import { getPool } from './db.js'

const repoRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))

async function migrationsDir(): Promise<string> {
  const candidates = [
    path.join(process.cwd(), 'db/migrations'),
    path.join(repoRoot, 'db/migrations'),
  ]
  for (const dir of candidates) {
    try {
      await readFile(path.join(dir, '001_init.sql'), 'utf8')
      return dir
    } catch {
      /* try next */
    }
  }
  throw new Error('missing_migration_sql')
}

export type TrackedMigration = { id: string; sql: string }

export async function loadTrackedMigrationFiles(): Promise<TrackedMigration[]> {
  const dir = await migrationsDir()
  const names = (await readdir(dir))
    .filter((name) => /^\d+_.*\.sql$/.test(name))
    .sort()
  const files: TrackedMigration[] = []
  for (const name of names) {
    files.push({
      id: name.replace(/\.sql$/, ''),
      sql: await readFile(path.join(dir, name), 'utf8'),
    })
  }
  return files
}

export async function applyTrackedMigrations(pool: pg.Pool, files: TrackedMigration[]): Promise<string[]> {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    id VARCHAR(64) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`)
  const ran: string[] = []
  for (const file of files) {
    const { rows } = await pool.query('SELECT id FROM schema_migrations WHERE id = $1', [file.id])
    if (rows.length) continue
    await pool.query(file.sql)
    await pool.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file.id])
    ran.push(file.id)
  }
  return ran
}

async function seedAppsIfEmpty(pool: pg.Pool): Promise<void> {
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM apps')
  if ((rows[0] as { n: number }).n > 0) return
  void pool
  await upsertAppCatalog()
}

export async function runMigrations(config?: Config): Promise<{ ran: string[] }> {
  const cfg = config ?? loadConfig()
  if (!cfg.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  const pool = getPool(cfg)
  const files = await loadTrackedMigrationFiles()
  const ran = await applyTrackedMigrations(pool, files)
  return { ran }
}

export async function migrateAndSeed(config?: Config): Promise<{ ran: string[] }> {
  const result = await runMigrations(config)
  const cfg = config ?? loadConfig()
  const pool = getPool(cfg)
  await seedAppsIfEmpty(pool)
  return result
}

export async function upsertAppCatalog(config?: Config): Promise<number> {
  const cfg = config ?? loadConfig()
  if (!cfg.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  const pool = getPool(cfg)
  const { suites } = await import('../../src/data/suites.js')
  for (const suite of suites) {
    await pool.query(
      `INSERT INTO apps (
        slug, name, brand_name, aliases, logo, card_hue, job, description, audience, sector, does,
        featured, image, alt, card_image, card_alt, price_ksh, launch_url, published
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        brand_name = EXCLUDED.brand_name,
        aliases = EXCLUDED.aliases,
        logo = EXCLUDED.logo,
        card_hue = EXCLUDED.card_hue,
        job = EXCLUDED.job,
        description = EXCLUDED.description,
        audience = EXCLUDED.audience,
        sector = EXCLUDED.sector,
        does = EXCLUDED.does,
        featured = EXCLUDED.featured,
        image = EXCLUDED.image,
        alt = EXCLUDED.alt,
        card_image = EXCLUDED.card_image,
        card_alt = EXCLUDED.card_alt,
        updated_at = now()`,
      [
        suite.slug,
        suite.name,
        suite.brandName ?? '',
        JSON.stringify(suite.aliases ?? []),
        suite.logo ?? '',
        JSON.stringify(suite.cardHue ?? []),
        suite.job ?? '',
        suite.description ?? '',
        suite.audience ?? '',
        suite.sector ?? '',
        JSON.stringify(suite.does ?? []),
        Boolean(suite.featured),
        suite.image ?? '',
        suite.alt ?? '',
        suite.cardImage ?? '',
        suite.cardAlt ?? '',
        null,
        null,
        true,
      ],
    )
  }
  return suites.length
}