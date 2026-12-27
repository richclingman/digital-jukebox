import { defineConfig } from '@playwright/test';

const liveBaseUrl = process.env.BASE_URL;
const localBaseUrl = 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: liveBaseUrl || localBaseUrl,
    viewport: { width: 1920, height: 1080 },
    hasTouch: true,
    trace: 'on-first-retry',
  },
  webServer: liveBaseUrl
    ? undefined
    : {
        command: 'NUXT_PUBLIC_STUB_YOUTUBE_PLAYER=1 NUXT_TELEMETRY_DISABLED=1 npm run generate && npx --yes serve .output/public -l tcp://127.0.0.1:4173',
        url: `${localBaseUrl}/jukebox`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
