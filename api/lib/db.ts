import pg from 'pg'
import type { Config } from './config.js'

const { Pool } = pg

let pool: pg.Pool | null = null

export function getPool(config: Config): pg.Pool {
  if (!config.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }
  if (!pool) {
    pool = new Pool({
      connectionString: config.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(config.DATABASE_URL) ? undefined : { rejectUnauthorized: false },
      max: 5,
    })
  }
  return pool
}

export type QueryResult<T> = pg.QueryResult<T>