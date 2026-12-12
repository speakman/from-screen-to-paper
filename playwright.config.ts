import { defineConfig, devices } from '@playwright/test'

// `npm run test:e2e` builds both sites under this base path before Playwright starts.
const basePath = '/from-screen-to-paper/'
const liveURL = process.env.PLAYWRIGHT_SITE_URL
const liveSite = liveURL ? new URL(liveURL.endsWith('/') ? liveURL : `${liveURL}/`) : undefined

// Only the job checking the packaged Pages build omits local fixtures.
const releaseBuild = process.env.PLAYWRIGHT_ARTIFACT === 'true'
const servers = {
  site: { port: 4321, env: { BASE_PATH: basePath } },
  fixture: {
    port: 4322,
    env: {
      BASE_PATH: basePath,
      CONTENT_ROOT: 'tests/fixtures/content',
      OUT_DIR: 'dist-fixture',
      PUBLIC_DIR: 'tests/fixtures/public',
    },
  },
}

const browsers = [
  {
    name: 'chromium',
    use: {
      ...devices['Desktop Chrome'],
      // Chromium on Linux antialiases text with coloured subpixel fringes,
      // which are the system's rendering of the glyph edges and no colour the
      // page specifies. Grey antialiasing, as on macOS, lets the tests that
      // look for chromatic pixels in the interface see only what the page draws.
      launchOptions: { args: ['--disable-lcd-text'] },
    },
  },
  { name: 'firefox', use: devices['Desktop Firefox'] },
  { name: 'webkit', use: devices['Desktop Safari'] },
  {
    name: 'phone',
    use: {
      ...devices['iPhone 15'],
      browserName: 'webkit' as const,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    },
  },
]

// The deployed course uses the same site projects. Local runs also start
// the fixture site and run each browser's `-fixture` project.
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The link checks make a series of requests to Pages.
  timeout: liveSite ? 60_000 : 30_000,
  // Each test owns a browser context. Keep local runs within the same resource budget as CI.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure' },
  projects: browsers.flatMap(({ name, use }) => [
    {
      name,
      testDir: 'tests/e2e/site',
      use: { ...use, baseURL: liveSite?.href ?? `http://localhost:${servers.site.port}${basePath}` },
    },
    ...(liveSite || releaseBuild ? [] : [{
      name: `${name}-fixture`,
      testDir: 'tests/e2e/fixture',
      use: { ...use, baseURL: `http://localhost:${servers.fixture.port}${basePath}` },
    }]),
  ]),
  // `--ignore-lock` keeps each preview server in the foreground, where Playwright
  // can stop it, and lets two of them run side by side: without it Astro allows
  // one preview server per project and moves it to the background when it
  // detects a coding agent.
  webServer: liveSite ? undefined : (releaseBuild ? [servers.site] : Object.values(servers)).map(({ port, env }) => ({
    command: `npx astro preview --port ${port} --ignore-lock`,
    url: `http://localhost:${port}${basePath}`,
    env,
    reuseExistingServer: !process.env.CI,
  })),
})
