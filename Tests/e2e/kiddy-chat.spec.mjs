// Kiddy Chat workspace (kid-mode/K3-CHAT-WORKSPACE.md): the 35/65 layout,
// Chat, contextual guidance instead of the Tutorial button, characters that
// exist only during a lesson, the attention layer and the lesson's
// lifecycle. These steps need no program run; the real-Python lesson is in
// kiddy-chat-run.spec.mjs.
import { test, expect } from "@playwright/test";
import { openKiddy, startLesson, advance, atStep, bubbles, lessonEl, control, characters, layer, tip, isBright, brightHoles, allStorage, STORED_TOUR } from "./kiddy-chat-helpers.mjs";

const columns = (page) =>
  page.evaluate(() => {
    const e = document.querySelector(".editor-panel").getBoundingClientRect();
    const l = document.querySelector("#learningPanel").getBoundingClientRect();
    const total = e.width + l.width;
    return { editor: e.width / total, learning: l.width / total, gap: Math.round(l.left - e.right), top: [Math.round(e.top), Math.round(l.top)], bottom: [Math.round(e.bottom), Math.round(l.bottom)] };
  });

test("Kiddy desktop: code about 35%, Chat about 65%, same gap and full height; Normal keeps 65/35", async ({ page }) => {
  await openKiddy(page);
  const kiddy = await columns(page);
  expect(kiddy.editor).toBeGreaterThan(0.33);
  expect(kiddy.editor).toBeLessThan(0.37);
  expect(kiddy.top[0]).toBe(kiddy.top[1]);
  expect(kiddy.bottom[0]).toBe(kiddy.bottom[1]);
  // Output stays under the editor in the left panel.
  const drawer = await page.evaluate(() => document.querySelector(".editor-panel").contains(document.getElementById("outputDrawer")));
  expect(drawer).toBe(true);
  // The narrow toolbar wraps; no button covers another.
  const overlaps = await page.evaluate(() => {
    const els = [...document.querySelectorAll(".editor-head .tool-btn, .editor-head #explainBtn, .editor-head #runBtn, .editor-head .panel-title")].filter((el) => el.getClientRects().length);
    const r = els.map((el) => el.getBoundingClientRect());
    let n = 0;
    for (let i = 0; i < r.length; i += 1) for (let j = i + 1; j < r.length; j += 1) if (r[i].left < r[j].right - 1 && r[j].left < r[i].right - 1 && r[i].top < r[j].bottom - 1 && r[j].top < r[i].bottom - 1) n += 1;
    return n;
  });
  expect(overlaps).toBe(0);
  await page.locator("#navModesBtn").click();
  await page.locator('[data-nav-mode="normal"]').click();
  const normal = await columns(page);
  expect(normal.editor).toBeGreaterThan(0.63);
  expect(normal.editor).toBeLessThan(0.67);
  expect(normal.gap).toBe(kiddy.gap);
});

test("Chat replaces Live meaning and the heading band in Kiddy only; Walkthrough and the panel's name are kept", async ({ page }) => {
  await openKiddy(page);
  await expect(page.locator("#liveTab")).toHaveText("Chat");
  await expect(page.getByRole("tab", { name: "Chat" })).toHaveAttribute("aria-selected", "true");
  // Visually hidden (a 1-pixel clipped box), still the panel's name.
  expect((await page.locator("#learningPanel > .panel-header").boundingBox()).height).toBeLessThanOrEqual(1);
  await expect(page.getByRole("region", { name: "Understand your code" })).toBeVisible();
  // No band: the tabs start at the panel's top edge.
  const gap = await page.evaluate(() => document.getElementById("liveTab").getBoundingClientRect().top - document.getElementById("learningPanel").getBoundingClientRect().top);
  expect(gap).toBeLessThan(4);
  // Idle Chat: an invitation and the real line explanation, no characters,
  // no pretend conversation.
  await expect(page.locator(".kinvite")).toBeVisible();
  await expect(characters(page)).toHaveCount(0);
  await expect(page.locator(".kbubble")).toHaveCount(0);
  await page.locator("#codeInput").fill("int age = 5;");
  await expect(page.locator("#liveBody")).toContainText("Line 1");
  await page.locator("#explainBtn").click();
  await expect(page.locator("#walkTab")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#detailView")).toBeVisible();
  // Child-facing text is sans-serif.
  const font = await page.locator("#detailBody p").first().evaluate((el) => getComputedStyle(el).fontFamily);
  expect(font).toMatch(/Inter/);
  // Normal: Live meaning and its heading, serif explanations as before.
  await page.locator("#navModesBtn").click();
  await page.locator('[data-nav-mode="normal"]').click();
  await expect(page.locator("#liveTab")).toHaveText("Live meaning");
  expect((await page.locator("#learningPanel > .panel-header").boundingBox()).height).toBeGreaterThan(10);
  await expect(page.locator("#kiddyChat")).toBeHidden();
  expect(await page.locator("#detailBody p").first().evaluate((el) => getComputedStyle(el).fontFamily)).not.toMatch(/Inter/);
});

test("Kiddy has no Tutorial button or offer above the editor; Normal's tutorial and first-visit offer are unchanged", async ({ page }) => {
  await openKiddy(page, { tour: null });
  await expect(page.locator("#tourBtn")).toBeHidden();
  await expect(page.locator("#tourOffer")).toBeHidden();
  // No lesson banner, caption or invitation in the code panel.
  await startLesson(page);
  const inCodePanel = await page.evaluate(() => [...document.querySelectorAll(".editor-panel *")].filter((el) => /Bwoo|Bloo|Start the lesson|say hello!|Your turn|Continue/i.test(el.textContent) && el.children.length === 0 && el.getClientRects().length).map((el) => el.textContent));
  expect(inCodePanel).toEqual([]);
  await control(page, "exit").click();
  await page.locator("#navModesBtn").click();
  await page.locator('[data-nav-mode="normal"]').click();
  await expect(page.locator("#tourBtn")).toBeVisible();
  // Hiding the offer in Kid mode answered nothing.
  await expect(page.locator("#tourOffer")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("iseecode.tour.v1"))).toBeNull();
  await page.locator("#tourBtn").click();
  await expect(page.locator(".tour-pop")).toBeVisible();
});

for (const [how, exit] of [
  ["Exit lesson", async (page) => control(page, "exit").click()],
  ["going to Help", async (page) => page.locator('.primary-nav [data-nav-view="help"]').click()],
  ["choosing Normal mode", async (page) => { await page.locator("#navModesBtn").click(); await page.locator('[data-nav-mode="normal"]').click(); }],
  ["closing the lesson's tab", async (page) => { page.once("dialog", (d) => d.accept()); await page.locator(".doc-item.is-active .doc-close").click(); }],
]) {
  test(`characters appear only during the lesson; ${how} removes them, the dimming and the tip`, async ({ page }) => {
    await openKiddy(page);
    await expect(characters(page)).toHaveCount(0);
    await startLesson(page);
    await expect(characters(page)).toHaveCount(2);
    await expect(page.locator('figure.kchar--left')).toHaveAttribute("data-character", "bwoo");
    await expect(page.locator('figure.kchar--right')).toHaveAttribute("data-character", "bloo");
    await advance(page, "code.write");
    await control(page, "example").click();
    await atStep(page, "code.print");
    await expect(layer(page)).toBeVisible();
    await exit(page);
    await expect(characters(page)).toHaveCount(0);
    await expect(layer(page)).toBeHidden();
    await expect(tip(page)).toBeHidden();
    await expect(page.locator(".kiddy-target")).toHaveCount(0);
    await expect(page.locator(".tok.is-lesson-spot")).toHaveCount(0);
    // No playing media is left behind.
    expect(await page.evaluate(() => [...document.querySelectorAll("video")].filter((v) => !v.paused).length)).toBe(0);
    if (how !== "closing the lesson's tab") {
      await page.goto(page.url().includes("palette") ? "/?palette=kiddy#/workspace" : "/#/workspace");
      await expect(page.locator(".doc-item", { hasText: "Say hello" })).toHaveCount(1);
    }
  });
}

test("Home, Lessons and an idle Chat never show the characters", async ({ page }) => {
  await openKiddy(page);
  for (const view of ["lessons", "help"]) {
    await page.locator(`.primary-nav [data-nav-view="${view}"]`).click();
    await expect(characters(page)).toHaveCount(0);
  }
  await page.locator(".brand").click();
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
  await expect(characters(page)).toHaveCount(0);
});

test("attention: conversation, feature with a tip on the real target, and the learner's turn; Escape hides only the tip", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  // Conversation: Chat bright, the rest dimmed, no tip.
  await expect(layer(page)).toBeVisible();
  expect(await isBright(page, "#learningPanel")).toBe(true);
  expect(await isBright(page, ".topbar")).toBe(false);
  expect(await isBright(page, "#editorRoot")).toBe(false);
  await expect(tip(page)).toBeHidden();
  // Chat itself is never dimmed by opacity or a filter.
  expect(await page.evaluate(() => { let n = document.getElementById("learningPanel"); while (n) { const s = getComputedStyle(n); if (s.opacity !== "1" || s.filter !== "none") return false; n = n.parentElement; } return true; })).toBe(true);
  // Feature: the editor bright and outlined, the tip pointing at it and
  // describing it.
  await advance(page, "editor.where");
  expect(await isBright(page, "#editorRoot")).toBe(true);
  await expect(page.locator("#editorRoot")).toHaveClass(/kiddy-target--strong/);
  await expect(tip(page)).toBeVisible();
  await expect(tip(page)).toContainText("Code editor");
  await expect(page.locator("#editorRoot")).toHaveAttribute("aria-describedby", /kiddyTip/);
  const near = await page.evaluate(() => {
    const t = document.getElementById("kiddyTip").getBoundingClientRect();
    const e = document.getElementById("editorRoot").getBoundingClientRect();
    return Math.abs(t.bottom - e.top) < 24 || Math.abs(t.top - e.bottom) < 24 || (t.top >= e.top && t.bottom <= e.bottom);
  });
  expect(near).toBe(true);
  // Escape hides the tip; the lesson and its dimming stay.
  await control(page, "continue").focus();
  await page.keyboard.press("Escape");
  await expect(tip(page)).toBeHidden();
  await atStep(page, "editor.where");
  await expect(layer(page)).toBeVisible();
  // Show me where brings it back.
  await control(page, "show-where").click();
  await expect(tip(page)).toBeVisible();
  // The learner's turn: the editor stays bright, no tip, the instruction
  // stays in Chat, and the real editor takes typing through the layer.
  await advance(page, "code.write");
  await expect(tip(page)).toBeHidden();
  expect(await isBright(page, "#editorRoot")).toBe(true);
  await expect(page.locator("#kiddyTask")).toContainText('print("Hello!")');
  await expect(lessonEl(page)).toHaveClass(/is-still/);
  await page.locator("#editorRoot").click();
  await page.keyboard.type('print("Hi!")');
  await atStep(page, "code.print");
  await expect(page.locator("#codeInput")).toHaveValue('print("Hi!")');
  // The step's token is spotlit in the editor.
  await expect(page.locator(".tok.is-lesson-spot")).toHaveText("print");
});

test("dimmed controls stay usable and focus is never trapped", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await page.locator("#fileBtn").click();
  await expect(page.locator("#fileMenu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#fileMenu")).toBeHidden();
  await atStep(page, "open.snake");
  // Shift+Tab moves from Chat's controls back into the dimmed page.
  await control(page, "continue").focus();
  for (let i = 0; i < 40; i += 1) {
    await page.keyboard.press("Shift+Tab");
    if (await page.evaluate(() => !document.getElementById("learningPanel").contains(document.activeElement))) break;
  }
  expect(await page.evaluate(() => !document.getElementById("learningPanel").contains(document.activeElement))).toBe(true);
  expect(await page.evaluate(() => [...document.querySelectorAll("[inert]")].length)).toBe(0);
});

test("keyboard: start, continue and pause from the keyboard; focus stays on the pressed control, never jumps per line", async ({ page }) => {
  await openKiddy(page);
  await page.locator("#kiddyStartBtn").focus();
  await page.keyboard.press("Enter");
  await atStep(page, "open.snake");
  await control(page, "continue").focus();
  await page.keyboard.press("Enter");
  await atStep(page, "open.why");
  await expect(control(page, "continue")).toBeFocused();
  await page.keyboard.press("Enter");
  await atStep(page, "editor.where");
  await expect(control(page, "continue")).toBeFocused();
  // Into the learner's turn: the button goes, focus moves to the instruction.
  await page.keyboard.press("Enter");
  await atStep(page, "code.write");
  await control(page, "example").focus();
  await page.keyboard.press("Enter");
  await atStep(page, "code.print");
  // The same button now reads Continue, and keeps focus.
  await expect(control(page, "continue")).toBeFocused();
  await control(page, "pause").focus();
  await page.keyboard.press("Enter");
  await expect(control(page, "resume")).toBeFocused();
  await expect(page.locator(".klesson-paused")).toContainText("Paused");
  // Speaker names reach assistive technology with each line; the history
  // is not in the live region.
  await expect(bubbles(page)).toHaveAttribute("aria-live", "polite");
  await expect(bubbles(page).locator(".kbubble-name").first()).toHaveText(/Mr\. Bwoo:|Ms\. Bloo:/);
  expect(await page.evaluate(() => document.querySelector(".klesson-history").closest("[aria-live]"))).toBeNull();
});

test("Pause removes the attention layer and keeps still characters; Resume restores; Pause, Resume and Read again repeat no edit", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "code.write");
  await control(page, "example").click();
  await atStep(page, "code.print");
  await expect(page.locator("#codeInput")).toHaveValue('print("Hello!")');
  await control(page, "pause").click();
  await expect(layer(page)).toBeHidden();
  await expect(tip(page)).toBeHidden();
  await expect(characters(page)).toHaveCount(2);
  await expect(lessonEl(page)).toHaveClass(/is-still/);
  await expect(control(page, "continue")).toBeHidden();
  await control(page, "resume").click();
  await expect(layer(page)).toBeVisible();
  for (let i = 0; i < 3; i += 1) await control(page, "read-again").click();
  await atStep(page, "code.print");
  await expect(page.locator("#codeInput")).toHaveValue('print("Hello!")');
  // The example was one undoable edit.
  await page.locator("#codeInput").focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.locator("#codeInput")).toHaveValue("");
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(page.locator("#codeInput")).toHaveValue('print("Hello!")');
});

test("starting and exiting keep every existing document; the lesson's tab is named uniquely; the limit is explained", async ({ page }) => {
  const docs = (n) => ({ version: 1, activeId: "d1", documents: Array.from({ length: n }, (_, i) => ({ id: `d${i + 1}`, name: i === 0 ? "Say hello" : `Mine ${i + 1}`, source: `print(${i})`, languageId: "python", caret: { start: 0, end: 0 }, savedAt: 1 })) });
  await openKiddy(page, { documents: docs(2) });
  const before = await page.evaluate(() => localStorage.getItem("iseecode.documents.v1"));
  await startLesson(page);
  await expect(page.locator(".doc-item.is-active")).toContainText("Say hello 2");
  await expect(page.locator(".doc-item")).toHaveCount(3);
  await control(page, "exit").click();
  await expect(page.locator(".kinvite-status")).toContainText("Say hello 2");
  await expect(page.locator(".doc-item")).toHaveCount(3);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")));
  for (const doc of JSON.parse(before).documents) expect(stored.documents.find((d) => d.id === doc.id).source).toBe(doc.source);

  const full = await page.context().newPage();
  await openKiddy(full, { documents: docs(10) });
  await full.locator("#kiddyStartBtn").click();
  await expect(full.locator(".kinvite-status")).toContainText("10 documents are open");
  await expect(full.locator(".doc-item")).toHaveCount(10);
  await expect(characters(full)).toHaveCount(0);
});

test("a lesson stores nothing new: only the documents entry changes", async ({ page }) => {
  await openKiddy(page);
  await page.locator("#codeInput").fill("x = 1");
  await page.waitForTimeout(600);
  const before = await allStorage(page);
  await startLesson(page);
  await advance(page, "code.write");
  await control(page, "example").click();
  await advance(page, "run.predict");
  await control(page, "exit").click();
  await page.waitForTimeout(600);
  const after = await allStorage(page);
  expect(Object.keys(after)).toEqual(Object.keys(before));
  // The documents entry holds the lesson's tab; the settings entry already
  // mirrors the active document's language (existing behaviour). Nothing
  // else changes, and no lesson progress is stored anywhere.
  const withoutLanguage = (json) => ({ ...JSON.parse(json), languageId: undefined });
  for (const key of Object.keys(before)) {
    if (key === "iseecode.documents.v1") continue;
    if (key === "iseecode.prefs.v1") expect(withoutLanguage(after[key])).toEqual(withoutLanguage(before[key]));
    else expect(after[key], key).toBe(before[key]);
  }
  expect(JSON.stringify(after)).not.toMatch(/open\.snake|code\.write|run\.predict|lesson-step|progress/);
});

test("phone: no sideways scroll; Chat and the editor are both reachable; Show me where scrolls the target into view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "editor.where");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  // Characters are smaller than the text column on a phone.
  const sizes = await page.evaluate(() => ({ char: document.querySelector(".kchar-frame").getBoundingClientRect().height, text: document.querySelector(".kbubbles").getBoundingClientRect().width }));
  expect(sizes.char).toBeLessThan(110);
  await lessonEl(page).scrollIntoViewIfNeeded();
  await control(page, "show-where").click();
  await expect(page.locator("#editorRoot")).toBeInViewport({ ratio: 0.3 });
  await expect(tip(page)).toBeInViewport();
  // The tip leads back to Chat.
  await page.locator(".ktip-chat").click();
  await expect(lessonEl(page)).toBeInViewport({ ratio: 0.1 });
  for (const button of ["continue", "read-again", "pause", "exit"]) {
    const box = await control(page, button).boundingBox();
    expect(box.height, button).toBeGreaterThanOrEqual(44);
  }
});

test("enlarged text: the lesson wraps without sideways scrolling and keeps its controls", async ({ page }) => {
  await page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px")));
  await page.setViewportSize({ width: 1280, height: 800 });
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "code.write");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  for (const id of ["example", "read-again", "pause", "help", "exit"]) await expect(control(page, id)).toBeVisible();
});

test("motion: reduced motion shows stills only; otherwise only the idle clip moves, during conversation", async ({ page }) => {
  await openKiddy(page, { motion: "reduce" });
  await startLesson(page);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [...document.querySelectorAll("video.kchar-clip")].filter((v) => !v.hidden).length)).toBe(0);

  const moving = await page.context().newPage();
  await openKiddy(moving, { motion: "allow" });
  await moving.locator("#kiddyStartBtn").click();
  await atStep(moving, "open.snake");
  await expect.poll(() => moving.evaluate(() => [...document.querySelectorAll("video.kchar-clip")].filter((v) => !v.hidden && !v.paused).length)).toBeGreaterThan(0);
  await advance(moving, "code.write");
  await expect.poll(() => moving.evaluate(() => [...document.querySelectorAll("video.kchar-clip")].filter((v) => !v.hidden && !v.paused).length)).toBe(0);
});

test("missing character media never prevents the lesson", async ({ page }) => {
  await page.route("**/assets/kid/**", (route) => route.abort());
  await openKiddy(page);
  await startLesson(page);
  await expect(page.locator("figure.kchar.is-missing")).toHaveCount(2);
  await expect(page.locator(".kchar-name")).toHaveText(["Mr. Bwoo", "Ms. Bloo"]);
  await advance(page, "code.write");
  await control(page, "example").click();
  await atStep(page, "code.print");
});

test.describe("themes and automated checks", () => {
  test.use({ reducedMotion: "reduce" });
  for (const [theme, contrast] of [["light", "standard"], ["dark", "standard"], ["light", "high"], ["dark", "high"]]) {
    test(`${theme}, ${contrast} contrast: the lesson's conversation and tip have no violations`, async ({ page }) => {
      const { default: AxeBuilder } = await import("@axe-core/playwright");
      const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      await openKiddy(page, { theme, contrast });
      expect(await scan(), "idle Chat").toEqual([]);
      await startLesson(page);
      expect(await scan(), "conversation").toEqual([]);
      await advance(page, "editor.where");
      await expect(tip(page)).toBeVisible();
      expect(await scan(), "feature with tip").toEqual([]);
    });
  }

  test("forced colours: no dimming, a system-coloured outline on the target", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "forced colours are emulated in Chromium only");
    await page.emulateMedia({ forcedColors: "active" });
    await openKiddy(page);
    await startLesson(page);
    await advance(page, "editor.where");
    await expect(layer(page)).toBeHidden();
    const outline = await page.locator("#editorRoot").evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe("solid");
    await expect(tip(page)).toBeVisible();
  });
});

test("Normal Mode is unchanged by Kiddy's workspace", async ({ page }) => {
  await page.addInitScript((tour) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.tour.v1", tour);
    sessionStorage.setItem("__seeded", "1");
  }, STORED_TOUR);
  await page.goto("/#/workspace");
  await expect(page.locator("#liveTab")).toHaveText("Live meaning");
  await expect(page.locator("#kiddyChat")).toBeHidden();
  await expect(page.locator("#tourBtn")).toBeVisible();
  await expect(page.locator(".kattn")).toBeHidden();
  expect(await brightHoles(page)).toEqual([]);
  const normal = await columns(page);
  expect(normal.editor).toBeGreaterThan(0.63);
});
