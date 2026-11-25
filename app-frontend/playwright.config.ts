import { defineConfig, devices } from '@playwright/test';

// Runs against the local backend and Expo web server. Both start when they are
// not running already. The demo household is seeded before the tests.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  globalSetup: './e2e/global-setup.ts',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8081',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: [
    {
      command: 'make -C .. be-dev',
      url: 'http://localhost:8000/health',
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: 'npm run web',
      url: 'http://localhost:8081',
      reuseExistingServer: true,
      timeout: 180_000,
    },
  ],
});
