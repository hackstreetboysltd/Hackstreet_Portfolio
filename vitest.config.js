import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['server/**/*.test.ts', 'src/**/*.test.jsx'],
    environmentMatchGlobs: [
      ['src/**', 'jsdom'],
      ['server/**', 'node'],
    ],
  },
})