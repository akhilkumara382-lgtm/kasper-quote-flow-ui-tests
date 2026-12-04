import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'https://dev.kasperpro.com';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL,
    headless: true,
    trace: 'retain-on-failure',
  },
});
