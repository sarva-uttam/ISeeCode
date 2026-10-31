// KM2 "Spot it. Fix it.", the second activity in the Kid Mode development
// preview (#/kid-preview): the teaching order, the repairs, hints that
// follow the plan as it is now, Show me, the lifecycle and the switch
// between activities (kid-mode/lessons/KM2-SPOT-IT.md). Like
// Tests/e2e/kid.spec.mjs, the activity runs scaled in time through
// window.__km1TestHooks, whose event log shows what the activity decided.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function openKid(page, hooks = {}) {
  await page.addInitScript((h) => {
    window.__km1TestHooks = { events: [], timeScale: 0.02, ...h };
  }, hooks);
  await page.goto("/#/kid-preview");
  await expect(page.locator(".kid-intro h2")).toBeVisible();
}

const activity = (page) => page.locator(".kid-activity");
const control = (page, name) => page.locator(`.kid-page [data-control="${name}"]`);
const card = (page, i) => page.locator(`.kid-slot-btn[data-index="${i}"]`);
const caption = (page) => page.locator(".kid-caption");
const plan = (page) => page.locator(".kid-plan");
const walker = (page) => page.locator(".kid-walker");
const events = (page, type) => page.evaluate((t) => window.__km1TestHooks.events.filter((e) => !t || e.type === t), type);
const outcomes = async (page, by = "child") => (await events(page, "outcome")).filter((e) => e.by === by && !e.replay).map((e) => e.outcome);

async function startKm2(page, hooks = {}) {
  await openKid(page, { activity: "km2", ...hooks });
  await expect(page.getByRole("heading", { name: "Before you start: Spot it. Fix it." })).toBeVisible();
  await page.getByRole("button", { name: "Start with my child" }).click();
  await expect(activity(page)).toBeVisible();
}

async function atStage(page, id, mode) {
  await expect(activity(page)).toHaveAttribute("data-stage", id, { timeout: 30000 });
  if (mode) await expect(activity(page)).toHaveAttribute("data-mode", mode, { timeout: 30000 });
}

async function ready(el) {
  await expect(el).toBeVisible();
  await expect(el).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
}

async function tap(page, name, how = "click") {
  const el = control(page, name);
  await ready(el);
  if (how === "tap") await el.tap();
  else await el.click();
}

async function choose(page, i, how = "click") {
  const el = card(page, i);
  await ready(el);
  if (how === "tap") await el.tap();
  else await el.click();
  await expect(el).toHaveAttribute("aria-pressed", "true");
}

async function waitOutcome(page, count) {
  await expect.poll(async () => (await outcomes(page)).length, { timeout: 20000 }).toBe(count);
  return (await outcomes(page)).at(-1);
}

async function playAndWait(page, outcome, how) {
  const before = (await outcomes(page)).length;
  await tap(page, "play", how);
  expect(await waitOutcome(page, before + 1)).toBe(outcome);
}

// The three repairs, as a child who fixes each one.
async function repairAll(page, how = "click") {
  await atStage(page, "fix1", "only");
  await playAndWait(page, "short", how);
  await atStage(page, "fix1", "free");
  await choose(page, 1, how);
  await tap(page, "remove", how);
  await tap(page, "step", how);
  await tap(page, "wave", how);
  await expect(plan(page)).toHaveAttribute("data-cards", "step,step,wave");
  await playAndWait(page, "success", how);
  await atStage(page, "fix2", "only");
  await playAndWait(page, "past", how);
  await atStage(page, "fix2", "free");
  await choose(page, 2, how);
  await tap(page, "remove", how);
  await playAndWait(page, "success", how);
  await atStage(page, "indep", "free");
  await expect(plan(page)).toHaveAttribute("data-cards", "step,step,wave,step");
  await playAndWait(page, "waveearly", how);
  await choose(page, 2, how);
  await tap(page, "remove", how);
  await tap(page, "wave", how);
  await playAndWait(page, "success", how);
  await atStage(page, "finish");
}

test.describe("KM2 Spot it. Fix it.", () => {
  test("reached from the preview's chooser; the prerequisite leads back to Step by step", async ({ page }) => {
    await openKid(page);
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    const chooser = page.locator(".kid-intro .kid-chooser");
    await expect(chooser.getByRole("button", { name: "1. Step by step" })).toHaveAttribute("aria-pressed", "true");
    await chooser.getByRole("button", { name: "2. Spot it. Fix it." }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Spot it. Fix it." })).toBeVisible();
    await expect(page.locator(".kid-title")).toHaveText("Spot it. Fix it.");
    await expect(page.locator(".kid-intro")).toContainText("It builds on Step by step");
    await expect(page.locator(".kid-intro")).toContainText("Real bugs come in many kinds.");
    await expect(page.locator(".kid-badge")).toHaveText("Development preview");
    await page.getByRole("button", { name: "Do Step by step first" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Do Step by step first" })).toBeHidden();
    // Still not linked from Home or the header.
    await page.goto("/");
    await expect(page.locator('a[href*="kid-preview"], [data-nav-view="kid-preview"]')).toHaveCount(0);
    await expect(page.locator('[data-nav-mode="kiddy"]')).toContainText("Not built yet");
  });

  test("the whole activity: debugging introduced, a demonstration, two guided repairs, one on their own", async ({ page }) => {
    await startKm2(page);
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    await atStage(page, "bug");
    await repairAll(page);
    const log = await events(page);
    // Taught in order: what a bug is, then the demonstration, then practice.
    const lines = log.filter((e) => e.type === "line").map((e) => e.id);
    for (const id of ["km2.intro.bug", "km2.intro.debug", "km2.goal", "km2.demo.predict", "km2.demo.result", "km2.demo.bug", "km2.choose.intro", "km2.choose.remove", "km2.demo.fixed", "km2.demo.debugged", "km2.finish.1"]) expect(lines, id).toContain(id);
    expect(lines.indexOf("km2.intro.debug")).toBeLessThan(lines.indexOf("km2.demo.plan"));
    expect(lines.indexOf("km2.demo.result")).toBeLessThan(lines.indexOf("km2.choose.intro"));
    // The guide chose a card and removed it before the child was asked to.
    const firstGuide = (control) => log.findIndex((e) => e.type === "guide" && e.control === control);
    const firstChild = (type) => log.findIndex((e) => e.type === type && e.by === "child");
    expect(firstGuide("choose")).toBeGreaterThan(-1);
    expect(firstGuide("choose")).toBeLessThan(firstChild("choose"));
    expect(firstGuide("remove")).toBeLessThan(firstChild("remove"));
    // The demonstration: the supplied plan missed (waved early), the fixed
    // plan reached the goal; both were the guide's plays.
    expect(log.filter((e) => e.type === "outcome" && e.by === "guide").map((e) => e.outcome).slice(0, 2)).toEqual(["waveearly", "success"]);
    // Each supplied plan missed the way it was meant to, and each repair
    // reached the goal.
    expect(await outcomes(page)).toEqual(["short", "success", "past", "success", "waveearly", "success"]);
    // Ms. Bloo greeted only waves on the home square.
    const waves = log.filter((e) => e.type === "action" && e.card === "wave");
    expect(waves.filter((e) => e.to < 2 && e.seen)).toEqual([]);
    expect(waves.filter((e) => e.seen).length).toBeGreaterThanOrEqual(4);
    // She greeted only after his wave started, never on her own.
    expect(log.filter((e) => e.type === "friend" && e.state === "friendGreeting").length).toBe(waves.filter((e) => e.seen).length);
    // Why each repair matched the goal.
    expect(lines.filter((id) => id === "km2.fb.matches")).toHaveLength(3);
    // Nothing stored.
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(stored);
    // The parent summary: this activity's tasks, done on their own.
    await control(page, "grownups").click();
    const dialog = page.getByRole("dialog", { name: "Grown-ups" });
    await expect(dialog.locator('.kid-summary table[data-activity="km2"] tr')).toHaveText([/one Step missing\s*On their own/, /one Step too many\s*On their own/, /a Wave too early\s*On their own/]);
    await expect(dialog.locator('.kid-summary table[data-activity="km1"] tr').first()).toHaveText(/Not reached yet/);
    await expect(dialog).toContainText("debugging means finding and fixing it");
    await expect(dialog).not.toContainText(/master/i);
    await dialog.getByRole("button", { name: "Back to the activity" }).click();
    await expect(control(page, "playagain")).toBeVisible();
    // KM2's finish offers the next activity, KM3.
    await expect(control(page, "next")).toHaveText("Next activity: Do it again");
  });

  test("the supplied plans and their reasons: stopped short and waved early, walked past, waved early", async ({ page }) => {
    await startKm2(page, { startAt: "fix1" });
    await playAndWait(page, "short");
    // Mr. Bwoo stays where the plan left him; the reasons are specific.
    await expect(walker(page)).toHaveAttribute("data-square", "1");
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id)).toEqual(expect.arrayContaining(["km2.why.short1", "km2.why.alsowave"]));
    await expect(caption(page)).toHaveText(/Mr\. Bwoo needs one more Step\.|And the Wave came too early\.|Find the Wave that came too early\. Tap it\./);
    await atStage(page, "fix1", "free");
    await expect(caption(page)).toHaveText("Find the Wave that came too early. Tap it.");
    // Choosing a card leaves the result in place to compare with.
    await choose(page, 0);
    await expect(caption(page)).toHaveText("That card is fine. Look for another one.");
    await expect(walker(page)).toHaveAttribute("data-square", "1");
    await expect(control(page, "watch")).not.toHaveAttribute("aria-disabled", "true");
    // Choosing it again un-chooses it.
    await card(page, 0).click();
    await expect(card(page, 0)).toHaveAttribute("aria-pressed", "false");
    await choose(page, 1);
    await expect(page.locator(".kid-slot.is-chosen .kid-chosen-tag")).toHaveText("Chosen");
    await expect(caption(page)).toHaveText("Now tap Remove.");
    // Editing makes the old result out of date: back to the start square,
    // and nothing to watch again until the next play.
    await tap(page, "remove");
    await expect(plan(page)).toHaveAttribute("data-cards", "step");
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    await expect(control(page, "watch")).toHaveAttribute("aria-disabled", "true");
    await expect(caption(page)).toHaveText("Tap Step to add one more Step.");
    await tap(page, "step");
    await expect(caption(page)).toHaveText("Tap Wave. Wave goes on the end.");
    // A different plan that also reaches the goal is accepted (two Waves at
    // home): the model decides, not a fixed answer.
    await tap(page, "wave");
    await expect(caption(page)).toHaveText("Now tap Play to test it.");
    await tap(page, "wave");
    await expect(plan(page)).toHaveAttribute("data-cards", "step,step,wave,wave");
    await playAndWait(page, "success");
    await atStage(page, "fix2", "only");
    await playAndWait(page, "past");
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id)).toContain("km1.why.past");
    await expect(walker(page)).toHaveAttribute("data-square", "3");
    await atStage(page, "fix2", "free");
    await expect(caption(page)).toHaveText("Find the extra Step. Tap it.");
    // Any of the three Steps is the extra one.
    await choose(page, 0);
    await expect(caption(page)).toHaveText("Now tap Remove.");
    await tap(page, "remove");
    await playAndWait(page, "success");
    await atStage(page, "indep", "free");
    await playAndWait(page, "waveearly");
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id)).toContain("km1.why.wave");
    // On their own: what happened and "let's find the card", but no
    // step-by-step prompts.
    const from = (await events(page)).findIndex((e) => e.type === "stage" && e.id === "indep");
    await choose(page, 0);
    await page.waitForTimeout(300);
    const own = (await events(page)).slice(from).filter((e) => e.type === "line").map((e) => e.id);
    expect(own).toContain("km2.fb.find");
    expect(own.filter((id) => /^km2\.(find|tap|add|choose\.other|test)/.test(id))).toEqual([]);
  });

  test("Help follows the plan as it is now, and Show me fixes it, then gives the plan back", async ({ page }) => {
    await startKm2(page, { startAt: "fix2" });
    await playAndWait(page, "past");
    await atStage(page, "fix2", "free");
    // The child removes the Wave instead: now the third Step is the extra
    // card, and Help says so (not the supplied plan's fix).
    await choose(page, 3);
    await tap(page, "remove");
    await expect(plan(page)).toHaveAttribute("data-cards", "step,step,step");
    await tap(page, "help");
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id)).toContain("km1.hint.goal");
    await tap(page, "help");
    // Rung 2 replays the current plan slowly and says what happened.
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id)).toContain("km2.hint.watch");
    await expect.poll(async () => (await events(page, "outcome")).filter((e) => e.by === "guide" && e.replay).length).toBe(1);
    await tap(page, "help");
    await expect(page.locator('.kid-slot.is-hinted [data-index="2"]')).toBeVisible();
    await expect(caption(page)).toHaveText("Find the extra Step. Tap it.");
    // Show me: the guide chooses and removes the extra Step, adds Wave,
    // plays the fixed plan, then gives back the plan with the bug.
    await tap(page, "help");
    await expect(control(page, "help")).toHaveAttribute("aria-disabled", "true");
    // Tapping Help again while Show me runs does nothing (no stacking).
    await control(page, "help").click({ force: true });
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id), { timeout: 20000 }).toContain("km2.show.yourturn");
    const log = await events(page);
    const shown = log.slice(log.findIndex((e) => e.type === "line" && e.id === "km1.hint.show"));
    expect(shown.filter((e) => e.type === "guide").map((e) => e.control)).toEqual(["choose", "remove", "wave", "play"]);
    expect(shown.find((e) => e.type === "outcome")).toMatchObject({ outcome: "success", by: "guide" });
    expect(log.filter((e) => e.type === "help").map((e) => e.rung)).toEqual([1, 2, 3, 4]);
    await expect(plan(page)).toHaveAttribute("data-cards", "step,step,step,wave");
    // The child fixes it; the summary says it was after being shown.
    await choose(page, 1);
    await tap(page, "remove");
    await playAndWait(page, "success");
    await atStage(page, "indep");
    await control(page, "grownups").click();
    await expect(page.locator('.kid-summary table[data-activity="km2"] tr').nth(1)).toHaveText(/After being shown/);
  });

  test("Show me from a crowded plan stays within four cards", async ({ page }) => {
    await startKm2(page, { startAt: "indep" });
    await expect(plan(page)).toHaveAttribute("data-cards", "step,step,wave,step");
    // A full plan: Step is an editor limit, not a play.
    await tap(page, "step");
    await expect(caption(page)).toHaveText("The plan is full. Tap Remove to make room.");
    for (let i = 0; i < 4; i++) await tap(page, "help");
    await expect.poll(async () => (await events(page, "line")).map((e) => e.id), { timeout: 20000 }).toContain("km2.show.yourturn");
    const sizes = await page.evaluate(() => window.__km1TestHooks.events.filter((e) => e.type === "guide").length);
    expect(sizes).toBeGreaterThan(0);
    // Every card count the plan went through stayed at four or fewer.
    const log = await events(page);
    let n = 4;
    for (const e of log.slice(log.findIndex((x) => x.type === "line" && x.id === "km1.hint.show"))) {
      if (e.type === "add") n += 1;
      if (e.type === "remove") n -= 1;
      expect(n).toBeLessThanOrEqual(4);
    }
    // An empty plan: Play says to add a card, and is not a play.
    for (let i = 0; i < 4; i++) await tap(page, "remove");
    await expect(plan(page)).toHaveAttribute("data-cards", "");
    await tap(page, "play");
    await expect(caption(page)).toHaveText("Add a card first.");
    expect(await outcomes(page)).toEqual([]);
  });

  test("Stop, Grown-ups, a hidden page, switching activity and leaving cancel cleanly", async ({ page }) => {
    await startKm2(page, { startAt: "fix2", timeScale: 0.5 });
    await tap(page, "play");
    await expect(walker(page)).toHaveAttribute("data-state", "step");
    // Stop in the first watched play: no result, the plan kept.
    await control(page, "stop").click();
    await expect.poll(async () => (await events(page, "stopped")).length).toBe(1);
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    expect(await outcomes(page)).toEqual([]);
    await expect(plan(page)).toHaveAttribute("data-cards", "step,step,step,wave");
    // Grown-ups pauses everything.
    await tap(page, "play");
    await expect(walker(page)).toHaveAttribute("data-state", "step");
    await control(page, "grownups").click();
    const count = (await events(page)).length;
    await page.waitForTimeout(1200);
    expect((await events(page)).length).toBe(count);
    // Switching to Step by step from Grown-ups ends KM2's play: nothing of
    // it happens afterwards.
    await page.getByRole("dialog", { name: "Grown-ups" }).getByRole("button", { name: "1. Step by step" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    await expect(page.locator(".kid-title")).toHaveText("Step by step");
    const after = (await events(page)).length;
    await page.waitForTimeout(1500);
    expect((await events(page)).slice(after).filter((e) => e.type !== "activity")).toEqual([]);
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    await expect(walker(page)).toHaveAttribute("data-state", "idle");
    // KM1 then runs as before, from its start.
    await page.getByRole("button", { name: "Start with my child" }).click();
    await atStage(page, "meet");
    await expect(plan(page)).toHaveAttribute("data-cards", "");
    await expect(page.locator(".kid-slot-btn")).toHaveCount(0);
    // A hidden page plays no clips; leaving Kid Mode stops everything.
    const playing = () => page.evaluate(() => [...document.querySelectorAll(".kid-scene video")].filter((v) => !v.paused).length);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await expect.poll(playing).toBe(0);
    await page.evaluate(() => (location.hash = "#/"));
    await expect(page.locator(".topbar")).toBeVisible();
    const left = (await events(page)).length;
    await page.waitForTimeout(800);
    expect((await events(page)).length).toBe(left);
  });

  test("Step by step's finish offers the next activity", async ({ page }) => {
    await openKid(page, { startAt: "finish" });
    await page.getByRole("button", { name: "Start with my child" }).click();
    const next = control(page, "next");
    await ready(next);
    await expect(next).toHaveText("Next activity: Spot it. Fix it.");
    await expect(control(page, "playagain")).toBeVisible();
    await next.click();
    await expect(page.getByRole("heading", { name: "Before you start: Spot it. Fix it." })).toBeVisible();
  });

  test("media that fail to load don't change a result", async ({ page }) => {
    await page.route("**/assets/kid/walker/*.webm", (route) => route.abort());
    await page.route("**/assets/kid/friend/*", (route) => route.abort());
    await startKm2(page, { startAt: "fix1" });
    await playAndWait(page, "short");
    await choose(page, 1);
    await tap(page, "remove");
    await tap(page, "step");
    await tap(page, "wave");
    await playAndWait(page, "success");
    expect((await events(page, "action")).filter((e) => e.card === "wave").map((e) => e.seen)).toEqual([false, true]);
  });

  test("keyboard alone repairs a plan", async ({ page }) => {
    await startKm2(page, { startAt: "fix1" });
    async function key(locator, press = "Enter") {
      await expect(locator).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
      // Forward, then back: the plan's cards come before the controls, and
      // Firefox's Tab leaves the page after the last control.
      const focused = () => locator.evaluate((n) => n === document.activeElement);
      for (let i = 0; i < 12 && !(await focused()); i++) await page.keyboard.press("Tab");
      for (let i = 0; i < 20 && !(await focused()); i++) await page.keyboard.press("Shift+Tab");
      await expect(locator).toBeFocused();
      await page.keyboard.press(press);
    }
    await atStage(page, "fix1", "only");
    await key(control(page, "play"));
    await atStage(page, "fix1", "free");
    await key(card(page, 1), "Space");
    await expect(card(page, 1)).toHaveAttribute("aria-pressed", "true");
    await expect(card(page, 1)).toBeFocused();
    await key(control(page, "remove"));
    await key(control(page, "step"), "Space");
    await key(control(page, "wave"), "Space");
    await key(control(page, "play"));
    expect(await waitOutcome(page, 2)).toBe("success");
  });

  test("reduced motion: stills, the same repairs and results", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startKm2(page, { startAt: "fix1" });
    await playAndWait(page, "short");
    await expect(page.locator(".kid-scene video")).toHaveCount(0);
    await expect(page.locator('.kid-walker img[src$="think.png"]')).toBeVisible();
    await choose(page, 1);
    await tap(page, "remove");
    await tap(page, "step");
    await tap(page, "wave");
    await playAndWait(page, "success");
  });

  test("Start and Home stay readable: the characters never cover them", async ({ page }) => {
    await startKm2(page, { startAt: "fix1" });
    await atStage(page, "fix1", "only");
    for (const sel of [".kid-square-label", ".kid-lane-home .kid-home-label"]) {
      const covered = await page.locator(sel).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const points = [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2], [(r.left + r.right) / 2, (r.top + r.bottom) / 2]];
        return points.filter(([x, y]) => !el.contains(document.elementFromPoint(x, y))).length;
      });
      expect(covered, sel).toBe(0);
    }
  });

  test("axe: the repair with a chosen card, Light and Dark, standard and high contrast", async ({ browser }) => {
    for (const [theme, contrast] of [["light", "standard"], ["dark", "standard"], ["light", "high"], ["dark", "high"]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.addInitScript(([t, c]) => localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c })), [theme, contrast]);
      await startKm2(page, { startAt: "fix1" });
      await playAndWait(page, "short");
      await choose(page, 1);
      const scan = await new AxeBuilder({ page }).include(".kid-page").analyze();
      expect(scan.violations, `${theme}/${contrast}`).toEqual([]);
      await context.close();
    }
  });
});

test.describe("KM2 Spot it. Fix it., touch", () => {
  test.use({ hasTouch: true });

  test("touch alone completes the activity, with targets of at least 64 px", async ({ page }) => {
    await startKm2(page);
    await repairAll(page, "tap");
    for (const name of ["step", "wave", "play", "remove", "watch", "help", "playagain"]) {
      const box = await control(page, name).boundingBox();
      expect(box.width, name).toBeGreaterThanOrEqual(64);
      expect(box.height, name).toBeGreaterThanOrEqual(64);
    }
  });
});

for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["enlarged", { width: 640, height: 360 }]]) {
  test.describe(`KM2 Spot it. Fix it., ${name}`, () => {
    test.use({ viewport, hasTouch: name === "phone" });

    test("no sideways scrolling; the plan's cards are large enough to tap", async ({ page }) => {
      await startKm2(page, { startAt: "fix2" });
      await playAndWait(page, "past");
      await choose(page, 2);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      for (let i = 0; i < 4; i++) {
        const box = await card(page, i).boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(64);
        expect(box.height).toBeGreaterThanOrEqual(64);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
      for (const c of ["step", "wave", "play", "remove", "help"]) {
        const box = await control(page, c).boundingBox();
        expect(box.x + box.width, c).toBeLessThanOrEqual(viewport.width);
      }
    });
  });
}
