import { loadEnvFiles } from '../server/lib/loadEnv.js'
import { runMigrations } from '../server/lib/migrate.js'

loadEnvFiles()
const { ran } = await runMigrations()
console.log(ran.length ? `Applied: ${ran.join(', ')}` : 'Migrations already up to date.')