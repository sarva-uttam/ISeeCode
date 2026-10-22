import { expect } from "@playwright/test";

// R5.4: the workspace offers the tutorial (was "quick tour") on a first visit. Specs that
// aren't about the tour start as a learner who answered it ("Not now"), so
// the offer doesn't change their layout; tour.spec.mjs passes
// { tour: null } to start from a true first visit.
export const TOUR_KEY = "iseecode.tour.v1";

export async function freshPage(page, storage = {}) {
  const { tour = JSON.stringify({ offer: "dismissed" }), ...rest } = storage;
  storage = tour === null ? rest : { [TOUR_KEY]: tour, ...rest };
  await page.addInitScript((entries) => {
    // Init scripts run in every frame; the Run sandbox frame (opaque origin)
    // has no storage, by design.
    if (window.top !== window) return;
    if (sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    // A spec may make storage refuse writes; seeding then just doesn't happen.
    for (const [k, v] of Object.entries(entries)) {
      try {
        localStorage.setItem(k, v);
      } catch {}
    }
    sessionStorage.setItem("__seeded", "1");
  }, storage);
  // R5: the root URL is Home; the workspace is #/workspace.
  await page.goto("/#/workspace");
  await expect(page.locator("#liveView")).toContainText("Meaning follows the line");
}

// R4: the active document as stored (what was the draft before R4), or null.
export const storedDocument = (page) =>
  page.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem("iseecode.documents.v1") || "null");
    return stored ? stored.documents.find((d) => d.id === stored.activeId) || null : null;
  });

// Renames a document tab in place (its menu's Rename), pressing Enter.
export async function renameTab(page, index, name) {
  await page.locator(".doc-tab").nth(index).click({ button: "right" });
  await page.getByRole("menu", { name: "Tab actions" }).getByRole("menuitem", { name: "Rename" }).click();
  const field = page.locator(".doc-rename");
  await expect(field).toBeFocused();
  await field.fill(name);
  await field.press("Enter");
}

export async function typeCode(page, text) {
  await page.locator("#codeInput").click();
  await page.keyboard.insertText(text);
}

export async function selectLanguage(page, label) {
  await page.getByRole("button", { name: /^Language / }).click();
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

// FRONTEND-FINAL-A toolbar and Output drawer.

// File menu items: "uploadBtn", "downloadBtn" or "clearBtn".
export async function fileAction(page, id) {
  await page.locator("#fileBtn").click();
  await page.locator(`#${id}`).click();
}

export async function openOutput(page) {
  const toggle = page.locator("#outputToggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(page.locator("#outputBody")).toBeVisible();
}

// Fills Program input, opening the drawer through its header button.
// Types input given before the run. Python asks while it runs
// (INTERACTIVE-INPUT), so its box is opened with "Provide input before
// running" first; C# shows the box (or its header button) as before.
export async function fillProgramInput(page, text) {
  const button = page.locator("#programInputToggle");
  if (await button.isVisible()) await button.click();
  if (!(await page.locator("#programInput").isVisible())) {
    if ((await page.locator("#outputDrawer").getAttribute("data-open")) !== "true") await page.locator("#outputToggle").click();
    const advance = page.locator("#advanceInputToggle");
    if ((await advance.isVisible()) && (await advance.getAttribute("aria-expanded")) === "false") await advance.click();
  }
  await page.locator("#programInput").fill(text);
}

// Saves the editor's code under a name with the toolbar's Save dialog.
export async function saveCode(page, name) {
  await page.locator("#saveBtn").click();
  await expect(page.locator("#saveDialog")).toBeVisible();
  await page.locator("#saveName").fill(name);
  await page.locator("#saveConfirmBtn").click();
}
