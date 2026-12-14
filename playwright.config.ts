import { defineConfig } from '@playwright/test'
const channel = process.env.CHANNEL || 'chrome'
const browserName = channel === 'webkit' || channel === 'firefox' ? channel : 'chromium'
export default defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  workers: 3,
  use: {
    baseURL: 'http://127.0.0.1:4194/circuit-detective/',
    browserName,
    channel: ['chrome', 'msedge'].includes(channel) ? channel : undefined,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 940 } } },
    {
      name: 'mobile',
      use: {
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: browserName !== 'firefox',
        reducedMotion: 'reduce',
      },
    },
  ],
  globalSetup: './e2e/server.ts',
})
