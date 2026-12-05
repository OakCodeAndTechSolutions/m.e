import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3483';

export default defineConfig({
  testDir: './journeys',
  use: {
    baseURL,
    channel: 'chromium',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3483',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
