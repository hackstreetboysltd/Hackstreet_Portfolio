import { loadEnvFiles } from '../api/lib/loadEnv.js'
import { runMigrations } from '../api/lib/migrate.js'

loadEnvFiles()
const { ran } = await runMigrations()
console.log(ran.length ? `Applied: ${ran.join(', ')}` : 'Migrations already up to date.')