import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
execFileSync('npx', ['tsx', path.join(root, 'scripts/migrate.ts')], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})