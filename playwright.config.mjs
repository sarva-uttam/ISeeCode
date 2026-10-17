import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 4174);
// Engines to test. WebKit is opt-in (PW_BROWSERS=chromium,firefox,webkit)
// because it needs extra system libraries (npx playwright install-deps webkit).
const BROWSERS = new Set((process.env.PW_BROWSERS || "chromium,firefox").split(",").map((b) => b.trim()));

export default defineConfig({
  testDir: "Tests/e2e",
  testMatch: "**/*.spec.mjs",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1400, height: 900 },
        ...(process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}),
      },
    },
    // Stage 7B.1: the JavaScript runner in the other engines Playwright ships.
    // Playwright's WebKit is not Safari or iOS; see docs/product/EXECUTION.md.
    { name: "firefox", testMatch: ["**/run.spec.mjs", "**/run-limits.spec.mjs"], use: { ...devices["Desktop Firefox"], viewport: { width: 1400, height: 900 } } },
    { name: "webkit", testMatch: ["**/run.spec.mjs", "**/run-limits.spec.mjs"], use: { ...devices["Desktop Safari"], viewport: { width: 1400, height: 900 } } },
  ].filter((project) => BROWSERS.has(project.name)),
  webServer: {
    command: `node scripts/serve.mjs --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
