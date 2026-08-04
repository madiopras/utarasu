import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: 'ssr.spec.ts',
  reporter: 'line',
  use: { baseURL: 'http://127.0.0.1:4174', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npm run preview:ssr',
    url: 'http://127.0.0.1:4174/id',
    reuseExistingServer: true,
  },
});
