import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

// The cloud dev container ships its own Chromium; CI installs one with `playwright install`.
const localChromium = '/opt/pw-browsers/chromium';

export default defineConfig({
  testDir: 'tests/live',
  // Keep concurrent Chromium instances from competing for software rendering on CI.
  ...(process.env.CI ? { workers: 1 } : {}),
  reporter: 'list',
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: false },
  use: {
    baseURL: 'http://localhost:4173',
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    ...(existsSync(localChromium) ? { launchOptions: { executablePath: localChromium } } : {}),
  },
});
