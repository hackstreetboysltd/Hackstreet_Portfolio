import express from 'express'
import cookieParser from 'cookie-parser'
import { loadConfig } from './lib/config.js'
import { getPool } from './lib/db.js'
import { attachSession } from './lib/session.js'
import { authRouter } from './routes/auth.js'
import { appsRouter } from './routes/apps.js'
import { meRouter } from './routes/me.js'
import { checkoutRouter } from './routes/checkout.js'
import { webhooksRouter } from './routes/webhooks.js'
import { adminRouter } from './routes/admin.js'
import { emailRouter } from './routes/email.js'

export function createApp() {
  const config = loadConfig()
  const app = express()
  const pool = config.DATABASE_URL ? getPool(config) : null

  app.use(cookieParser())

  const webhooks = express.Router()
  webhooks.use(express.raw({ type: 'application/json', limit: '256kb' }))
  webhooks.use((req, res, next) => {
    if (!pool) {
      res.status(503).json({ detail: 'Database not configured.' })
      return
    }
    webhooksRouter(pool, config)(req, res, next)
  })
  app.use('/api/webhooks', webhooks)

  app.use(express.json({ limit: '512kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, db: Boolean(pool) })
  })

  app.use((req, res, next) => {
    if (!pool) {
      res.status(503).json({
        detail: 'Database is not configured. Set DATABASE_URL and run migrations.',
      })
      return
    }
    attachSession(pool, config)(req, res, next)
  })

  app.use('/api/auth', authRouter(pool!, config))
  app.use('/api/apps', appsRouter(pool!))
  app.use('/api/me', meRouter(pool!))
  app.use('/api/checkout', checkoutRouter(pool!, config))
  app.use('/api/email', emailRouter(pool!, config))
  app.use('/api/admin', adminRouter(pool!, config))

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err)
    res.status(500).json({ detail: 'Internal server error.' })
  })

  return app
}