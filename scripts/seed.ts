import { loadEnvFiles } from '../api/lib/loadEnv.js'
import { upsertAppCatalog } from '../api/lib/migrate.js'

loadEnvFiles()
const n = await upsertAppCatalog()
console.log(`Seeded ${n} apps.`)