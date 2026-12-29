import { readyApp } from './lib/boot.js'

const port = Number(process.env.API_PORT || 3001)
const app = await readyApp()
app.listen(port, () => {
  console.log(`API http://localhost:${port}`)
})