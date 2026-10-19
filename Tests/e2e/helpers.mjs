import { expect } from "@playwright/test";

export async function freshPage(page, storage = {}) {
  await page.addInitScript((entries) => {
    // Init scripts run in every frame; the Run sandbox frame (opaque origin)
    // has no storage, by design.
    if (window.top !== window) return;
    if (sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    sessionStorage.setItem("__seeded", "1");
  }, storage);
  await page.goto("/");
  await expect(page.locator("#liveView")).toContainText("Start writing");
}

export async function typeCode(page, text) {
  await page.locator("#codeInput").click();
  await page.keyboard.insertText(text);
}

export async function selectLanguage(page, label) {
  await page.getByRole("button", { name: "Languages", exact: true }).click();
  await page.getByRole("menuitemradio", { name: new RegExp(`^${label.replace("+", "\\+")}`) }).click();
  await expect(page.locator("#currentLanguage")).toHaveText(label);
}

export async function setCaret(page, offset) {
  await page.locator("#codeInput").evaluate((el, at) => {
    el.focus();
    el.setSelectionRange(at, at);
    document.dispatchEvent(new Event("selectionchange"));
  }, offset);
}

export const liveMeaning = (page) => page.locator("#liveMeaning");

// A real paste needs the system clipboard. Chromium only allows
// navigator.clipboard with these permissions; Firefox allows writeText
// without them, and Playwright's Firefox rejects them as unknown
// (DESKTOP-FIREFOX-PARITY).
export async function allowClipboard(context, browserName) {
  if (browserName === "chromium") await context.grantPermissions(["clipboard-read", "clipboard-write"]);
}
