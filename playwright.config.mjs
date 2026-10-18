import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 4174);
// Engines to test. WebKit is opt-in (PW_BROWSERS=chromium,firefox,webkit)
// because it needs extra system libraries (npx playwright install-deps webkit).
const BROWSERS = new Set((process.env.PW_BROWSERS || "chromium,firefox").split(",").map((b) => b.trim()));

export default defineConfig({
  testDir: "Tests/e2e",
  testMatch: "**/*.spec.mjs",
  fullyParallel: true,
  // Python Run tests each load a real Pyodide engine (around a hundred MB
  // per page); more parallel browsers than this exhausted an 8 GB machine.
  // Override with PW_WORKERS.
  workers: Number(process.env.PW_WORKERS) || 4,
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
    // Stage 7B.1, 7D, 7D.1 and 8B: the JavaScript, Python and C# runners in the other engines Playwright ships.
    // Playwright's WebKit is not Safari or iOS; see docs/product/EXECUTION.md.
    { name: "firefox", testMatch: ["**/run.spec.mjs", "**/run-limits.spec.mjs", "**/python-run.spec.mjs", "**/python-run-limits.spec.mjs", "**/python-run-independence.spec.mjs", "**/csharp-run.spec.mjs", "**/csharp-run-limits.spec.mjs"], use: { ...devices["Desktop Firefox"], viewport: { width: 1400, height: 900 } } },
    { name: "webkit", testMatch: ["**/run.spec.mjs", "**/run-limits.spec.mjs", "**/python-run.spec.mjs", "**/python-run-limits.spec.mjs", "**/python-run-independence.spec.mjs"], use: { ...devices["Desktop Safari"], viewport: { width: 1400, height: 900 } } },
  ].filter((project) => BROWSERS.has(project.name)),
  webServer: {
    command: `node scripts/serve.mjs --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
