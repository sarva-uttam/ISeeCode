// HOME-COMPANION's standalone prototype (prototypes/companion/). Home no
// longer shows the companion (HOME-SCROLL-JOURNEY replaced it); its modules
// and prototype are kept for a future model, so the prototype is still
// checked here. Its rules without a browser are in
// Tests/unit/companion-motion.test.mjs; the tests of the companion on Home
// are in git history (a8de651).
import { test, expect } from "@playwright/test";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe("prototype", () => {
  test("the standalone prototype runs the same companion on placeholder sections", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/prototypes/companion/");
    await expect(page.locator("#protoReadout")).toContainText("state idle · mode live · at hero");
    await expect(page.locator("#protoReadout")).toContainText("renderer fallback (turn no, eyes no, gestures no)");
    await page.locator("#protoLessons").scrollIntoViewIfNeeded();
    await expect(page.locator("#protoReadout")).toContainText(/at (lessons|languages|how)/, { timeout: 5000 });
    await page.getByRole("button", { name: "Reduce motion" }).click();
    await expect(page.locator("#protoReadout")).toContainText("state staticFallback");
    expect(errors).toEqual([]);
  });
});
