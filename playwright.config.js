import { defineConfig, devices } from '@playwright/test';

const TEST_URL = process.env.TEST_SUPABASE_URL;
const TEST_ANON = process.env.TEST_SUPABASE_ANON_KEY;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --host 127.0.0.1',
    port: 4173,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      VITE_ENABLE_APP: 'true',
      VITE_SUPABASE_URL: TEST_URL || '',
      VITE_SUPABASE_ANON: TEST_ANON || '',
    },
  },
  globalSetup: './e2e/global-setup.js',
});
