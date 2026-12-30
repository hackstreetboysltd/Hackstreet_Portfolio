import { loadEnvFiles } from '../server/lib/loadEnv.js'
import { upsertAppCatalog } from '../server/lib/migrate.js'

loadEnvFiles()
const n = await upsertAppCatalog()
console.log(`Seeded ${n} apps.`)