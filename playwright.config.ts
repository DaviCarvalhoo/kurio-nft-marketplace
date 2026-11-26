import { defineConfig, devices } from '@playwright/test'

// PLAYWRIGHT_BASE_URL aponta a suíte para um deploy (ex.: a URL pública), sem subir o Vite.
const remote = process.env.PLAYWRIGHT_BASE_URL

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: remote ?? 'http://127.0.0.1:5177',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: remote
    ? undefined
    : {
        command: process.env.PLAYWRIGHT_VITE_COMMAND || 'pnpm dev',
        url: 'http://127.0.0.1:5177',
        reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === 'true',
      },
})
