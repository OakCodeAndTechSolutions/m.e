import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:3483';

export default defineConfig({
  testDir: './journeys',
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        channel: 'chromium',
        launchOptions: { args: ['--enable-unsafe-swiftshader'] },
      },
    },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3483',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
