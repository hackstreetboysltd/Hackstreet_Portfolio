import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))

export function loadEnvFiles(): void {
  if (process.env.VERCEL) return
  dotenv.config({ path: path.join(root, '.env') })
}