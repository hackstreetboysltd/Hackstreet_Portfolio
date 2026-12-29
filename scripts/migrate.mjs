import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is required')
  process.exit(1)
}

const sqlPath = path.join(__dirname, '../db/migrations/001_init.sql')
const sql = fs.readFileSync(sqlPath, 'utf8')
const pool = new pg.Pool({ connectionString: url, ssl: url.includes('localhost') ? false : { rejectUnauthorized: false } })

try {
  await pool.query(sql)
  console.log('Migration applied.')
} finally {
  await pool.end()
}