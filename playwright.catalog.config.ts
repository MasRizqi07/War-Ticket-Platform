import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  testDir: './tests/catalog',
  workers: 1,
  retries: 0,
  webServer: {
    ...base.webServer as Exclude<typeof base.webServer, unknown[] | undefined>,
    env: {
      DATABASE_URL: '',
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:45491',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'local-catalog-fixture',
    },
  },
})
