import { existsSync } from 'node:fs'
import { defineConfig } from '@playwright/test'
import { loadEnv } from 'vite'
const macChrome = existsSync('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
const env = loadEnv('test', process.cwd(), 'VITE_')
if (env.VITE_SUPABASE_URL !== 'http://127.0.0.1:54321' || !env.VITE_SUPABASE_PUBLISHABLE_KEY) {
  throw Error('E2E requires a local Supabase instance on 127.0.0.1:54321')
}
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  workers: 1,
  reporter: 'line',
  expect: { timeout: 8000 },
  use: {
    channel: process.env.PW_CHANNEL ?? (macChrome ? 'chrome' : undefined),
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
    baseURL: 'http://127.0.0.1:4173',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --mode test --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
