import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

/**
 * End to end tests (owner: Quinn, qa-engineer).
 *
 * Default: starts its own Vite dev server with OFF_MODE=fixtures, so /api/* is answered from
 * docs/samples by dev/api-dev-plugin.ts and server/off/fixtures.ts. Offline and deterministic:
 * no call ever reaches Open Food Facts (tests also block OFF image and badge hosts in the browser).
 *
 * Run:   npm run e2e -- --trace off
 * Port:  E2E_PORT (default 5179; 5173 is often taken by a developer's own `npm run dev`).
 * Remote: set E2E_BASE_URL to test a deploy preview (no local server is started then; the fixture
 *         only tests need OFF_MODE=fixtures and are skipped against a remote URL, see tests/e2e/helpers.ts).
 * Browser: uses the bundled Playwright Chromium. If that build is not installed but a Chromium exists
 *         at PW_CHROMIUM_PATH or /opt/pw-browsers/chromium, that binary is used instead.
 */
const port = Number(process.env.E2E_PORT ?? 5179);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

const chromiumPath = process.env.PW_CHROMIUM_PATH ?? "/opt/pw-browsers/chromium";
const launchOptions = existsSync(chromiumPath) ? { executablePath: chromiumPath } : {};

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "list" : [["list"]],
  use: { baseURL, trace: "off", launchOptions },
  projects: [
    { name: "mobile-chromium", use: { ...devices["Pixel 7"], launchOptions } },
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], launchOptions } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        // --bypass-lock: Vite 8 refuses a second dev server for the same project otherwise.
        command: `npx vite --port ${port} --strictPort --bypass-lock`,
        url: baseURL,
        env: { OFF_MODE: "fixtures" },
        // Never silently reuse a server that might run in live mode and call Open Food Facts.
        reuseExistingServer: false,
        timeout: 60_000,
      },
});
