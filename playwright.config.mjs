import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 4174);
// Engines to test. WebKit is opt-in (PW_BROWSERS=chromium,firefox,webkit)
// because it needs extra system libraries (npx playwright install-deps webkit).
const BROWSERS = new Set((process.env.PW_BROWSERS || "chromium,firefox").split(",").map((b) => b.trim()));
// Specs that start real runtimes in the browser.
const RUNTIME_SPECS = ["**/run.spec.mjs", "**/run-limits.spec.mjs", "**/python-run.spec.mjs", "**/python-run-limits.spec.mjs", "**/python-run-independence.spec.mjs", "**/csharp-run.spec.mjs", "**/csharp-run-limits.spec.mjs", "**/program-input.spec.mjs", "**/frontend-run.spec.mjs", "**/python-interactive.spec.mjs", "**/lesson-practice.spec.mjs", "**/kiddy-palette-run.spec.mjs", "**/kiddy-pilot-run.spec.mjs", "**/kiddy-lesson-run.spec.mjs"];
const FIREFOX = { ...devices["Desktop Firefox"], viewport: { width: 1400, height: 900 } };
const CHROMIUM = {
  ...devices["Desktop Chrome"],
  viewport: { width: 1400, height: 900 },
  ...(process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}),
};

export default defineConfig({
  testDir: "Tests/e2e",
  testMatch: "**/*.spec.mjs",
  fullyParallel: true,
  // Run tests load real engines: Pyodide (around a hundred MB per page) and,
  // since Stage 8B, two .NET runtimes per C# page (a browser holding one
  // reached about 1.3 GiB resident in Chromium and 1.7 GiB in Firefox).
  // Stage 8B.1: with 3 parallel browsers on an 8 GB machine, CPU and memory
  // contention stretched Python's fresh-interpreter preparation from about
  // 2.7 s to 5.7 s; 2 workers is the sustainable default here (see
  // docs/product/EXECUTION.md, "Test configuration"). Override with PW_WORKERS.
  workers: Number(process.env.PW_WORKERS) || 2,
  reporter: [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
  },
  // Stage 8B.1: the specs that load real runtimes (QuickJS, Pyodide and two
  // .NET runtimes per C# page) run one file at a time per engine
  // ("…-run" projects, workers: 1), so at most one heavy Chromium and one
  // heavy Firefox browser share the machine; two Firefox C# browsers at once
  // starved each other enough for a 2 s deadline to expire before a 0.3 s
  // program finished. Other Chromium specs still run in parallel.
  projects: [
    {
      name: "chromium",
      browser: "chromium",
      testIgnore: RUNTIME_SPECS,
      use: CHROMIUM,
    },
    { name: "chromium-run", browser: "chromium", testMatch: RUNTIME_SPECS, workers: 1, use: CHROMIUM },
    // DESKTOP-FIREFOX-PARITY: Firefox runs the same specs as Chromium, split
    // the same way: the application specs in parallel ("firefox") and the
    // runtime specs one file at a time ("firefox-run"; Stage 7B.1, 7D, 7D.1
    // and 8B). Engine-specific checks are marked in the specs themselves.
    // Playwright's WebKit is not Safari or iOS; see docs/product/EXECUTION.md.
    { name: "firefox", browser: "firefox", testIgnore: RUNTIME_SPECS, use: FIREFOX },
    { name: "firefox-run", browser: "firefox", testMatch: RUNTIME_SPECS, workers: 1, use: FIREFOX },
    { name: "webkit", browser: "webkit", testMatch: ["**/run.spec.mjs", "**/run-limits.spec.mjs", "**/python-run.spec.mjs", "**/python-run-limits.spec.mjs", "**/python-run-independence.spec.mjs"], workers: 1, use: { ...devices["Desktop Safari"], viewport: { width: 1400, height: 900 } } },
  ].filter((project) => BROWSERS.has(project.browser)).map(({ browser, ...project }) => project),
  webServer: {
    command: `node scripts/serve.mjs --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
  },
});
