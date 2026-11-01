// Kiddy K3: the guided lesson's entry, documents, controls and lifecycle,
// its Kiddy wording and its layouts, without running programs (the runs
// are in kiddy-lesson-run.spec.mjs). Kid mode is the ?palette=kiddy
// preview; Normal must be unchanged.
import { test, expect } from "@playwright/test";
import { openKiddy, startLesson, advance, atStep, press, action, captions, strip, allStorage } from "./kiddy-lesson-helpers.mjs";

const editor = (page) => page.locator("#codeInput");
async function mode(page, name) {
  await page.locator("#navModesBtn").click();
  await page.locator(`[data-nav-mode="${name}"]`).click();
}
const doc = (id, name, languageId, source) => ({ id, name, languageId, source, caret: { start: 0, end: 0 } });

test("Kid mode alone keeps the language and code; the lesson is offered, never started; Normal shows none of it", async ({ page }) => {
  await openKiddy(page, { path: "/#/workspace", tour: null, documents: { activeId: "a", documents: [doc("a", "Notes", "cpp", "int age = 5;")] } });
  await expect(page.locator("#tourOffer")).toBeVisible();
  await expect(page.locator("#kiddyInvite")).toBeHidden();
  const stored = await allStorage(page);
  await mode(page, "kiddy");
  await expect(page.locator("#kiddyInvite")).toBeVisible();
  await expect(page.locator("#kiddyInviteTitle")).toHaveText("Start your first lesson: Make Python say hello");
  // The tutorial's offer gives way, unanswered.
  await expect(page.locator("#tourOffer")).toBeHidden();
  await expect(editor(page)).toHaveValue("int age = 5;");
  await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
  await expect(strip(page)).toBeHidden();
  expect(await allStorage(page)).toEqual(stored);
  await page.locator("#kiddyKeepCodingBtn").click();
  await expect(page.locator("#kiddyInvite")).toBeHidden();
  await expect(page.locator("#tourOffer")).toBeVisible();
  expect(await allStorage(page)).toEqual(stored);
  // Kiddy wording, labelled, with the standard explanation still there.
  await expect(page.locator("#liveView .kiddy-label")).toHaveText("Not in Kiddy words yet");
  await expect(page.locator("#liveMeaning")).toBeVisible();
  await mode(page, "normal");
  await expect(page.locator("#liveView .kiddy-meaning")).toHaveCount(0);
  await expect(page.locator("#kiddyInvite")).toBeHidden();
});

test("the lesson reuses only an empty untitled document, names its tab uniquely and leaves other documents byte for byte", async ({ page }) => {
  const documents = { activeId: "b", documents: [doc("a", "Say hello", "python", 'print("mine")'), doc("b", "Notes", "cpp", "int a = 1;\n// keep")] };
  await openKiddy(page, { documents });
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")).documents);
  await startLesson(page);
  await expect(page.locator(".doc-item")).toHaveCount(3);
  await expect(page.locator(".doc-item.is-active .doc-tab-name")).toHaveText("Say hello 2");
  await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
  await expect(editor(page)).toHaveValue("");
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")).documents.length)).toBe(3);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")).documents);
  expect(after.filter((d) => d.id === "a" || d.id === "b")).toEqual(before);
});

test("an empty untitled document becomes the lesson's; at the document limit nothing changes", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await expect(page.locator(".doc-item")).toHaveCount(1);
  await expect(page.locator(".doc-item.is-active .doc-tab-name")).toHaveText("Say hello");
});

test("ten open documents: the lesson explains the limit and changes nothing", async ({ page }) => {
  const documents = { activeId: "d0", documents: Array.from({ length: 10 }, (_, i) => doc(`d${i}`, `Doc ${i}`, "python", `print(${i})`)) };
  await openKiddy(page, { documents });
  const stored = await allStorage(page);
  await page.locator("#kiddyStartBtn").click();
  await expect(page.locator("#kiddyInviteStatus")).toHaveText("10 documents are open, the most ISeeCode allows. Close one, then start the lesson again.");
  await expect(page.locator(".doc-item")).toHaveCount(10);
  await expect(strip(page)).toBeHidden();
  await expect(editor(page)).toHaveValue("print(0)");
  expect(await allStorage(page)).toEqual(stored);
});

test("nothing is written before a press; a learner's code is replaced only on a press that says so, as one undo step", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "demo.type");
  await editor(page).fill("my own idea");
  await expect(action(page, "demo")).toHaveText("Replace my code with the example");
  await expect(page.locator("#lessonDesc-demo")).toContainText("replaces it with print(\"Hello!\")");
  await expect(editor(page)).toHaveValue("my own idea");
  await press(page, "demo");
  await expect(editor(page)).toHaveValue('print("Hello!")');
  // Focus stayed in the strip.
  await expect(strip(page)).toContainText("That is our whole program");
  expect(await page.evaluate(() => document.getElementById("lessonStrip").contains(document.activeElement))).toBe(true);
  await editor(page).focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(editor(page)).toHaveValue("my own idea");
  // The phase-B lines talk about the example: the lesson offers it back.
  await press(page, "continue");
  await atStep(page, "demo.print");
  await expect(action(page, "example-back")).toBeVisible();
  await press(page, "example-back");
  await expect(editor(page)).toHaveValue('print("Hello!")');
});

test("Read again changes nothing; Pause before a demonstration prevents it until Resume", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "demo.type");
  const state = () => page.evaluate(() => ({ ...window.__iseecode.store.getState(), storage: Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]) }));
  const before = await state();
  await press(page, "read-again");
  await expect(captions(page)).toContainText("Watch me write one line of code.");
  expect(await state()).toEqual(before);
  await press(page, "pause");
  await expect(action(page, "demo")).toHaveCount(0);
  await expect(strip(page).locator(".guide-paused")).toHaveText("Paused. Nothing in the lesson moves on until you press Resume.");
  await press(page, "read-again");
  expect(await state()).toEqual(before);
  await press(page, "resume");
  await press(page, "demo");
  await advance(page, "demo.explain");
  await press(page, "pause");
  await expect(action(page, "demo")).toHaveCount(0);
  await expect(page.locator("#detailView")).toBeHidden();
  await press(page, "resume");
  await press(page, "demo");
  await expect(page.locator("#detailView")).toBeVisible();
  await expect(page.locator("#detailView .kiddy-label").first()).toHaveText("Draft wording");
});

test("another tab, Normal mode, another page, the tutorial, a language change and a hidden page pause; closing ends; reload keeps only the code", async ({ page }) => {
  test.setTimeout(90000);
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "demo.type");
  await press(page, "demo");
  // Another tab.
  await page.locator("#newDocBtn").click();
  await expect(strip(page).locator(".guide-paused")).toContainText("another tab is open");
  await expect(action(page, "resume")).toBeDisabled();
  await press(page, "go-to-lesson");
  await expect(page.locator(".doc-item.is-active .doc-tab-name")).toHaveText("Say hello");
  await expect(action(page, "resume")).toBeEnabled();
  await press(page, "resume");
  // Normal mode hides the lesson; Kid shows it paused.
  await mode(page, "normal");
  await expect(strip(page)).toBeHidden();
  await expect(page.locator("#editorRoot.guide-spot, .tok.is-lesson-spot")).toHaveCount(0);
  await mode(page, "kiddy");
  await expect(strip(page).locator(".guide-paused")).toContainText("Normal mode");
  await press(page, "resume");
  // Another page.
  await page.locator("nav [data-nav-view='lessons']").first().click();
  await expect(strip(page)).toBeHidden();
  await page.locator("nav [data-nav-view='workspace']").first().click();
  await expect(strip(page).locator(".guide-paused")).toContainText("left the workspace");
  await press(page, "resume");
  // The tutorial.
  await page.locator("#tourBtn").click();
  await expect(page.locator(".tour-pop")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(strip(page).locator(".guide-paused")).toContainText("tutorial");
  await press(page, "resume");
  // A hidden page (the browser's visibilitychange, dispatched: a headless
  // page can't be hidden for real).
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
  });
  await expect(strip(page).locator(".guide-paused")).toContainText("hidden");
  await press(page, "resume");
  // A language change.
  await page.evaluate(() => window.__iseecode.store.setLanguage("javascript", { origin: "suggestion" }));
  await expect(strip(page).locator(".guide-paused")).toContainText("This lesson is for Python");
  await expect(action(page, "resume")).toBeDisabled();
  await expect(editor(page)).toHaveValue('print("Hello!")');
  await page.evaluate(() => window.__iseecode.store.setLanguage("python", { origin: "suggestion" }));
  await press(page, "resume");
  await atStep(page, "demo.type", 1);
  // Reload: the code stays, the lesson doesn't resume.
  await expect.poll(() => page.evaluate(() => localStorage.getItem("iseecode.documents.v1"))).toContain("Say hello");
  await page.reload();
  await expect(strip(page)).toBeHidden();
  await page.locator(".doc-tab", { hasText: "Say hello" }).click();
  await expect(editor(page)).toHaveValue('print("Hello!")');
  // Closing the lesson's tab ends a lesson.
  await page.locator(".doc-tab", { hasText: "Untitled" }).click();
  await page.locator("#kiddyEmptyStartBtn").click();
  await atStep(page, "arrive.welcome");
  const name = await page.locator(".doc-item.is-active .doc-tab-name").textContent();
  await page.locator(".doc-item.is-active .doc-close").click();
  await expect(strip(page)).toBeHidden();
  await expect(page.locator("#editorStatus")).toContainText("its tab was closed");
  await expect(page.locator(".doc-tab-name", { hasText: name })).toHaveCount(0);
});

test("keyboard: the strip's buttons are reachable, presses keep focus in the strip and never jump to the editor; targets are large", async ({ page }) => {
  await openKiddy(page);
  await page.locator("#kiddyStartBtn").focus();
  await page.keyboard.press("Enter");
  await atStep(page, "arrive.welcome");
  await action(page, "continue").focus();
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Enter");
  await atStep(page, "arrive.lesson-controls");
  expect(await page.evaluate(() => document.activeElement.dataset.lessonAction)).toBe("continue");
  const sizes = await page.evaluate(() => [...document.querySelectorAll("#lessonStrip button")].map((b) => ({ id: b.dataset.lessonAction, h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width })));
  for (const s of sizes) {
    expect(s.h, s.id).toBeGreaterThanOrEqual(44);
    expect(s.w, s.id).toBeGreaterThanOrEqual(44);
  }
  expect(sizes.find((s) => s.id === "continue").h).toBeGreaterThanOrEqual(64);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement.dataset.lessonAction)).toBe("continue");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(outline).not.toBe("none");
  // The lesson's controls are taught in the captions before they're needed.
  await expect(captions(page)).toContainText("Read again shows the words one more time. Pause waits. Help gives a clue. Leave stops the lesson.");
  await expect(page.locator("#lessonStrip.guide-spot")).toHaveCount(1);
  await press(page, "leave");
  await expect(strip(page)).toBeHidden();
  await expect(page.locator(".guide-spot")).toHaveCount(0);
  await expect(page.locator("#editorStatus")).toContainText("You left the lesson. Your code is still in the “Say hello” tab.");
});

test("the spotlight links the source span to its explanation, still, with a written cue", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "demo.type");
  await press(page, "demo");
  await press(page, "continue");
  await atStep(page, "demo.print");
  await expect(page.locator(".tok.is-lesson-spot")).toHaveText("print");
  await expect(strip(page).locator(".guide-cue")).toHaveText("Look at: print (Built-in function).");
  await expect(strip(page).locator(".guide-explanation")).toContainText("print: Python's instruction for writing in Output.");
  await expect(page.locator("#liveView .component.is-lesson-spot")).toContainText("print");
  const animations = await page.evaluate(() => document.getAnimations().length);
  expect(animations).toBe(0);
  await press(page, "continue");
  await expect(page.locator(".tok.is-lesson-spot")).toHaveText('"Hello!"');
  await press(page, "continue");
  await expect(page.locator(".tok.is-lesson-spot")).toHaveCount(2);
  await expect(strip(page).locator(".guide-cue")).toHaveText("Look at: ( ) (Arguments).");
});

// Layouts and automated accessibility checks on lesson screens.
const SCREENS = ["arrive.welcome", "arrive.lesson-controls", "demo.print"];
for (const [theme, contrast] of [["light", "standard"], ["dark", "standard"], ["light", "high"], ["dark", "high"]]) {
  test(`${theme}${contrast === "high" ? " high contrast" : ""}: the offer and lesson screens have no axe violations`, async ({ page }) => {
    const { default: AxeBuilder } = await import("@axe-core/playwright");
    const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    await openKiddy(page, { theme, contrast });
    expect(await scan(), "offer").toEqual([]);
    await startLesson(page);
    for (const screen of SCREENS) {
      if (screen === "demo.print") {
        await advance(page, "demo.type");
        await press(page, "demo");
      }
      await advance(page, screen);
      expect(await scan(), screen).toEqual([]);
    }
    await press(page, "help");
    await press(page, "pause");
    expect(await scan(), "help and paused").toEqual([]);
  });
}

for (const [label, setup] of [
  ["390 px", async (page) => page.setViewportSize({ width: 390, height: 844 })],
  ["enlarged text", async (page) => { await page.setViewportSize({ width: 1280, height: 800 }); await page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px"))); }],
]) {
  test(`${label}: the offer and strip wrap without sideways scrolling or covering the code`, async ({ page }) => {
    await setup(page);
    await openKiddy(page);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
    expect(await wide()).toBe(true);
    await startLesson(page);
    await advance(page, "demo.type");
    await press(page, "demo");
    await press(page, "continue");
    expect(await wide()).toBe(true);
    const boxes = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { strip: r("#lessonStrip"), editor: r("#editorRoot") };
    });
    expect(boxes.strip.bottom).toBeLessThanOrEqual(boxes.editor.top);
    expect(boxes.strip.right).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth) + 0.5);
  });
}

test("forced colours: the strip and spotlight use system colours", async ({ page, browserName }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await openKiddy(page);
  const active = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
  test.skip(!active, `${browserName} does not emulate forced colours`);
  await startLesson(page);
  await advance(page, "demo.type");
  await press(page, "demo");
  await press(page, "continue");
  // The code's coloured overlay is hidden in forced colours (editor.css), so
  // the part is named in the strip and outlined in Live meaning.
  await expect(strip(page).locator(".guide-cue")).toHaveText("Look at: print (Built-in function).");
  const styles = await page.evaluate(() => {
    const part = getComputedStyle(document.querySelector("#liveView .component.is-lesson-spot"));
    return { outline: part.outlineStyle, strip: getComputedStyle(document.getElementById("lessonStrip")).borderTopStyle };
  });
  expect(styles.outline).toBe("solid");
  expect(styles.strip).toBe("solid");
  await expect(captions(page)).toContainText("This word is print.");
});
