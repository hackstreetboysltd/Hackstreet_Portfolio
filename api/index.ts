import type { VercelRequest, VercelResponse } from '@vercel/node'
import { readyApp } from './lib/boot.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const app = await readyApp()
  return app(req, res)
}