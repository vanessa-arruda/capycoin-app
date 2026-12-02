import { defineConfig, devices } from '@playwright/test';

// Runs against the local backend and Expo web server. Both start when they are
// not running already. The demo household is seeded before the tests.
// With E2E_BASE_URL (the compose stack) nothing is started or seeded: run `make up-seed` first.
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  globalSetup: external ? undefined : './e2e/global-setup.ts',
  use: {
    baseURL: external ?? 'http://localhost:8081',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone',
      testIgnore: /desktop\.spec/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 } },
    },
    {
      name: 'desktop',
      testMatch: /desktop\.spec/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
  ],
  webServer: external
    ? undefined
    : [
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
