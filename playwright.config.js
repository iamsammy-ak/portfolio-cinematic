import { defineConfig } from '@playwright/test'

const PORT = 4417

// Runs against the production build, served by `vite preview`, in the Chrome
// that is already installed (no browser download). Headless WebGL falls back to
// software rendering, so the timeouts are generous.
export default defineConfig({
  testDir: './tests',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    channel: 'chrome',
    headless: true,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
