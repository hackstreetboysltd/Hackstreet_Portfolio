import type { Express } from 'express'
import { createApp } from '../app.js'
import { loadEnvFiles } from './loadEnv.js'
import { loadConfig } from './config.js'
import { migrateAndSeed } from './migrate.js'

let boot: Promise<Express> | undefined

export function readyApp(): Promise<Express> {
  if (!boot) {
    boot = (async () => {
      loadEnvFiles()
      const config = loadConfig()
      if (config.DATABASE_URL) {
        const { ran } = await migrateAndSeed(config)
        if (ran.length) console.log('Applied migrations:', ran.join(', '))
      }
      return createApp()
    })().catch((err) => {
      boot = undefined
      console.error('boot_failed', err)
      throw err
    })
  }
  return boot
}