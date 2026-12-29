import { Router } from 'express'
import type pg from 'pg'
import { parseAppRow, rowToPublicApp } from '../lib/apps.js'

export function appsRouter(pool: pg.Pool): Router {
  const r = Router()

  r.get('/', async (_req, res, next) => {
    try {
      const { rows } = await pool.query(
        `SELECT * FROM apps WHERE published = true ORDER BY featured DESC, name ASC`,
      )
      res.json({ apps: rows.map((row) => rowToPublicApp(parseAppRow(row))) })
    } catch (err) {
      next(err)
    }
  })

  r.get('/:slug', async (req, res, next) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM apps WHERE slug = $1 AND published = true`, [
        req.params.slug,
      ])
      const row = rows[0]
      if (!row) {
        res.status(404).json({ detail: 'App not found.' })
        return
      }
      res.json({ app: rowToPublicApp(parseAppRow(row)) })
    } catch (err) {
      next(err)
    }
  })

  return r
}