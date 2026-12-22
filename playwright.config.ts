import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3207'
export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: { env: { TOON_LIVE:'1', OPENAI_API_KEY:'' }, command: 'npm run dev -- --hostname 127.0.0.1 --port 3207', url: baseURL },
})
