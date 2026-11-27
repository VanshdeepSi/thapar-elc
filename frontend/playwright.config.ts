import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1440, height: 1000 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
      args: ['--no-sandbox'],
    },
  },
  projects: [
    { name: 'site', testIgnore: /portal-cycles\.spec\.ts/ },
    // Switching the active cycle would break the portal suites if it ran beside them.
    { name: 'cycle-switch', testMatch: /portal-cycles\.spec\.ts/, dependencies: ['site'] },
  ],
  // The portal suites need the API. `dev:e2e` rebuilds the local database from the seed, so a
  // Postgres server must be running first (npm run db:start).
  webServer: [
    {
      command: 'npm run dev:e2e --workspace @elc/backend',
      cwd: '..',
      url: 'http://localhost:8787/health',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
    },
  ],
})
