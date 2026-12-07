import { defineConfig } from '@playwright/test';
import { createRequire } from 'node:module';

const baseURL = 'http://127.0.0.1:3483';
// The official browser-only package installs the fixed Firefox build; the test API stays stable.
const browserRequire = createRequire(require.resolve('@playwright/browser-firefox/package.json'));
const patchedFirefox = (
  browserRequire('playwright-core') as { firefox: { executablePath(): string } }
).firefox;

export default defineConfig({
  testDir: './journeys',
  workers: 2,
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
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
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        isMobile: false,
        hasTouch: false,
        // On the Linux runner Firefox needs the virtual display for the 3D room.
        headless: !(process.platform === 'linux' && process.env.CI && process.env.DISPLAY),
        launchOptions: { executablePath: patchedFirefox.executablePath() },
      },
    },
  ],
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3483',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
