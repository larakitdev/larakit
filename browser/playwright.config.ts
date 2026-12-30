import { defineConfig, devices } from '@playwright/test';

// Which applications and browsers to use:
//
//   bun run test                                  both applications in Chromium
//   LARAKIT_APP=rust bun run test                 one application
//   LARAKIT_BROWSERS=firefox,webkit bun run test  other browsers
const ports = { go: 8911, rust: 8912 };
const browsers = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] };

type App = keyof typeof ports;
type Browser = keyof typeof browsers;

function chosen<K extends string>(name: string, all: Record<K, unknown>, otherwise: K[]): K[] {
  const list = process.env[name]?.split(',').filter(Boolean) as K[] | undefined;
  const unknown = list?.find((one) => !(one in all));
  if (unknown) throw new Error(`${name}: ${unknown} is not one of ${Object.keys(all).join(', ')}`);
  return list?.length ? list : otherwise;
}

const apps = chosen<App>('LARAKIT_APP', ports, ['go', 'rust']);

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that passes only the second time is reported as flaky, and its trace is kept.
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [['github'], ['list'], ['html', { open: 'never' }]] : 'list',
  use: { screenshot: 'only-on-failure', trace: 'retain-on-failure', contextOptions: { reducedMotion: 'reduce' } },
  projects: apps.flatMap((app) => [
    { name: `${app}-sign-in`, testMatch: 'sign-in.setup.ts', use: { ...browsers.chromium, baseURL: `http://localhost:${ports[app]}` } },
    ...chosen<Browser>('LARAKIT_BROWSERS', browsers, ['chromium']).map((browser) => ({
      name: `${app}-${browser}`,
      dependencies: [`${app}-sign-in`],
      use: { ...browsers[browser], baseURL: `http://localhost:${ports[app]}`, storageState: `.run/${app}-session.json` },
    })),
  ]),
  webServer: apps.map((app) => ({
    command: `node serve.mjs ${app} ${ports[app]}`,
    url: `http://localhost:${ports[app]}/up`,
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    // Compiling the Rust application from nothing takes minutes.
    timeout: 15 * 60_000,
  })),
});
