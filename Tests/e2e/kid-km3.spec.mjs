// KM3 "Do it again", the third activity in the Kid Mode development
// preview (#/kid-preview): Repeat Step against separate Steps, the count,
// each repeated Step during playback, the limits, hints for the plan as it
// is now, Show me, the lifecycle and the switch between activities
// (kid-mode/lessons/KM3-DO-IT-AGAIN.md). Like Tests/e2e/kid-km2.spec.mjs,
// the activity runs scaled in time through window.__km1TestHooks, whose
// event log shows what the activity decided.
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
const lines = async (page) => (await events(page, "line")).map((e) => e.id);
const outcomes = async (page, by = "child") => (await events(page, "outcome")).filter((e) => e.by === by && !e.replay).map((e) => e.outcome);

async function startKm3(page, hooks = {}) {
  await openKid(page, { activity: "km3", ...hooks });
  await expect(page.getByRole("heading", { name: "Before you start: Do it again" })).toBeVisible();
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

async function waitOutcome(page, count) {
  await expect.poll(async () => (await outcomes(page)).length, { timeout: 20000 }).toBe(count);
  return (await outcomes(page)).at(-1);
}

async function playAndWait(page, outcome, how) {
  const before = (await outcomes(page)).length;
  await tap(page, "play", how);
  expect(await waitOutcome(page, before + 1)).toBe(outcome);
}

async function build(page, names, how) {
  for (const name of names) await tap(page, name, how);
}

// The three tasks, as a child who builds each with Repeat.
async function practiseAll(page, how = "click") {
  await atStage(page, "g1", "free");
  await build(page, ["repeat", "count2", "wave"], how);
  await expect(plan(page)).toHaveAttribute("data-cards", "repeat:2,wave");
  await playAndWait(page, "success", how);
  await atStage(page, "g2", "free");
  await build(page, ["repeat", "count3", "wave"], how);
  await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3,wave");
  await playAndWait(page, "success", how);
  await atStage(page, "indep", "free");
  await build(page, ["repeat", "count3", "wave"], how);
  await playAndWait(page, "success", how);
  await atStage(page, "finish");
}

test.describe("KM3 Do it again", () => {
  test("reached from the chooser and from Spot it. Fix it.'s finish; the prerequisites lead back", async ({ page }) => {
    await openKid(page);
    const chooser = page.locator(".kid-intro .kid-chooser");
    await expect(chooser.getByRole("button")).toHaveText(["1. Step by step", "2. Spot it. Fix it.", "3. Do it again"]);
    await chooser.getByRole("button", { name: "3. Do it again" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Do it again" })).toBeVisible();
    await expect(page.locator(".kid-title")).toHaveText("Do it again");
    await expect(page.locator(".kid-intro")).toContainText("no repeats inside repeats");
    await expect(page.locator(".kid-badge")).toHaveText("Development preview");
    await page.getByRole("button", { name: "Do Spot it. Fix it. first" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Spot it. Fix it." })).toBeVisible();
    await page.getByRole("button", { name: "Do Step by step first" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    // Spot it. Fix it.'s finish offers Do it again.
    await page.evaluate(() => (window.__km1TestHooks.startAt = "finish"));
    await chooser.getByRole("button", { name: "2. Spot it. Fix it." }).click();
    await page.getByRole("button", { name: "Start with my child" }).click();
    await ready(control(page, "next"));
    await expect(control(page, "next")).toHaveText("Next activity: Do it again");
    await control(page, "next").click();
    await expect(page.getByRole("heading", { name: "Before you start: Do it again" })).toBeVisible();
    // Still not linked from Home or the header.
    await page.goto("/");
    await expect(page.locator('a[href*="kid-preview"], [data-nav-view="kid-preview"]')).toHaveCount(0);
    await expect(page.locator('[data-nav-mode="kiddy"]')).toContainText("Not built yet");
  });

  test("the whole activity: the comparison, the demonstration, two guided tasks and one on their own", async ({ page }) => {
    // The introduction runs at real speed while it is checked.
    await openKid(page, { activity: "km3", timeScale: 1 });
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.getByRole("button", { name: "Start with my child" }).click();
    // The introduction compares the two plans; each makes two Steps.
    const compare = page.locator(".kid-compare");
    await expect(compare).toBeVisible({ timeout: 20000 });
    await expect(compare.locator('.kid-compare-row[data-which="plain"] .kid-compare-card')).toHaveCount(2);
    await expect(compare.locator('.kid-compare-row[data-which="repeat"] .kid-compare-card')).toHaveCount(1);
    await expect(compare.locator('.kid-compare-row[data-which="repeat"] .kid-card-count')).toHaveText("× 2");
    await expect(compare.locator(".kid-compare-steps").first().locator(".kid-compare-step")).toHaveCount(2);
    await expect(compare.locator("figcaption")).toHaveText(/Plan 1: Step, Step\. Plan 2: Repeat Step, 2 times\./);
    await page.evaluate(() => (window.__km1TestHooks.timeScale = 0.02));
    await practiseAll(page);
    await expect(compare).toBeHidden();
    const log = await events(page);
    const said = log.filter((e) => e.type === "line").map((e) => e.id);
    // Introduced in order; each plan's two Steps counted one at a time.
    const at = (id, from = 0) => said.indexOf(id, from);
    expect(at("km3.intro.steps")).toBeLessThan(at("km1.num.1", at("km3.intro.steps")));
    expect(at("km1.num.2", at("km3.intro.repeat"))).toBeGreaterThan(at("km3.intro.repeat"));
    expect(at("km3.intro.same")).toBeGreaterThan(at("km3.intro.repeat"));
    expect(at("km3.intro.means")).toBeLessThan(at("km2.goal"));
    // The demonstration: Step, Step, Wave, then Repeat Step × 2, Wave; the
    // same result. The guide added Repeat and chose its count before the
    // child was asked to.
    const plays = log.filter((e) => e.type === "play" && e.by === "guide").map((e) => e.plan.join(","));
    expect(plays.slice(0, 2)).toEqual(["step,step,wave", "repeat:2,wave"]);
    const guided = log.filter((e) => e.type === "outcome" && e.by === "guide").slice(0, 2);
    expect(guided.map((e) => [e.outcome, e.end])).toEqual([["success", 2], ["success", 2]]);
    const first = (pred) => log.findIndex(pred);
    expect(first((e) => e.type === "guide" && e.control === "repeat")).toBeLessThan(first((e) => e.type === "add" && e.card === "repeat:2" && e.by === "child"));
    expect(first((e) => e.type === "guide" && e.control === "count2")).toBeLessThan(first((e) => e.type === "count" && e.by === "child"));
    expect(at("km3.demo.same")).toBeGreaterThan(at("km3.demo.watch"));
    // The child's three plans reached the goal, and Ms. Bloo, waiting at
    // home in every stage, waved back each time.
    expect(await outcomes(page)).toEqual(["success", "success", "success"]);
    const childWaves = log.filter((e) => e.type === "action" && e.card === "wave" && e.seen).length;
    expect(childWaves).toBe(5);
    expect(log.filter((e) => e.type === "friend" && e.state === "friendGreeting")).toHaveLength(childWaves);
    await expect(page.locator(".kid-friend")).toBeVisible();
    expect(said.filter((id) => id === "km2.fb.matches")).toHaveLength(3);
    expect(said).toContain("km3.finish.1");
    // Nothing stored, nothing downloaded (no code runtime).
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(stored);
    expect(requests.filter((u) => /wasm|runtime|pyodide|worker|\.js(\?|$)/i.test(u))).toEqual([]);
    // The parent summary: KM3's tasks, on their own; the others untouched.
    await control(page, "grownups").click();
    const dialog = page.getByRole("dialog", { name: "Grown-ups" });
    await expect(dialog.locator('.kid-summary table[data-activity="km3"] tr')).toHaveText([/two Steps\s*On their own$/, /three Steps\s*On their own$/, /Repeat to reach home\s*On their own$/]);
    await expect(dialog.locator('.kid-summary table[data-activity="km2"] tr').first()).toHaveText(/Not reached yet/);
    await expect(dialog).toContainText("Repeat Step two times is Step, Step");
    await expect(dialog).not.toContainText(/master/i);
    await dialog.getByRole("button", { name: "Back to the activity" }).click();
    await expect(control(page, "playagain")).toBeVisible();
    // The last activity: no next one.
    await expect(control(page, "next")).toBeHidden();
  });

  test("Repeat Step × 2 is two ordinary Steps, × 3 three; Wave comes after them; each Step is shown", async ({ page }) => {
    await startKm3(page, { startAt: "g2", timeScale: 0.3 });
    await atStage(page, "g2", "free");
    await build(page, ["repeat", "count3", "wave"]);
    await expect(card(page, 0)).toHaveAccessibleName("Card 1: Repeat Step, 3 times");
    await expect(card(page, 0).locator(".kid-card-count")).toHaveText("× 3");
    await expect(card(page, 0).locator(".kid-pip")).toHaveCount(3);
    // Each repeated Step lights its own marker while the card stays lit.
    await page.evaluate(() => {
      window.__iterations = [];
      new MutationObserver(() => {
        const slot = document.querySelector(".kid-slot.is-current");
        const it = slot?.dataset.iteration;
        // Which time, and how many markers are filled.
        const entry = it && `${it}:${slot.querySelectorAll(".kid-pip.is-done").length}`;
        if (entry && window.__iterations.at(-1) !== entry) window.__iterations.push(entry);
      }).observe(document.querySelector(".kid-plan"), { subtree: true, attributes: true, childList: true });
    });
    await playAndWait(page, "success");
    expect(await page.evaluate(() => window.__iterations)).toEqual(["1/3:1", "2/3:2", "3/3:3"]);
    const actions = await events(page, "action");
    expect(actions.map((a) => [a.card, a.from, a.to, a.iteration ?? null])).toEqual([["step", 0, 1, 1], ["step", 1, 2, 2], ["step", 2, 3, 3], ["wave", 3, 3, null]]);
    expect(actions.at(-1).seen).toBe(true);
    // After the play, no marker is left lit.
    await expect(page.locator(".kid-slot[data-iteration]")).toHaveCount(0);
  });

  test("changing the count changes the result; misses are explained", async ({ page }) => {
    await startKm3(page, { startAt: "g2" });
    await atStage(page, "g2", "free");
    // Repeat Step × 2 is one Step short of home 3, and the Wave too early.
    await build(page, ["repeat", "wave"]);
    await expect(control(page, "count2")).toHaveAttribute("aria-pressed", "true");
    await playAndWait(page, "short");
    await expect.poll(() => lines(page)).toEqual(expect.arrayContaining(["km3.why.short", "km2.why.alsowave"]));
    await expect(walker(page)).toHaveAttribute("data-square", "2");
    await expect(caption(page)).toHaveText("Tap 3: Step three times.");
    // Changing the count is an edit: the result is out of date.
    await tap(page, "count3");
    await expect(control(page, "count3")).toHaveAttribute("aria-pressed", "true");
    await expect(control(page, "count2")).toHaveAttribute("aria-pressed", "false");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3,wave");
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    await expect(control(page, "watch")).toHaveAttribute("aria-disabled", "true");
    await expect(caption(page)).toHaveText("Now tap Play to test it.");
    await playAndWait(page, "success");
    // Too many: Repeat Step × 3 at home 2.
    await atStage(page, "indep", "free");
    await page.evaluate(() => (window.__km1TestHooks.events.length = 0));
    // Home 3 and four Steps (Repeat Step × 3, Step): too many.
    await build(page, ["repeat", "count3", "step"]);
    await playAndWait(page, "past");
    await expect.poll(() => lines(page)).toEqual(expect.arrayContaining(["km3.why.toomany", "km3.fb.change"]));
    await expect(caption(page)).toHaveText(/That repeated too many steps\.|Let's change the plan and try again\./);
    // On their own: no step-by-step prompts.
    expect((await lines(page)).filter((id) => /^km3\.(g\.|find\.)|^km2\.(test|add|tap|choose)/.test(id))).toEqual([]);
  });

  test("guided prompts follow the plan as it is now", async ({ page }) => {
    await startKm3(page, { startAt: "g1" });
    await atStage(page, "g1", "free");
    await expect(caption(page)).toHaveText("Tap Repeat Step.");
    await tap(page, "repeat");
    // The count is asked for, though a new card says 2.
    await expect(caption(page)).toHaveText("Tap 2: Step two times.");
    await tap(page, "count2");
    await expect(caption(page)).toHaveText("Tap Wave. Wave goes on the end.");
    await tap(page, "step");
    await expect(caption(page)).toHaveText("Find a Step to take away. Tap it.");
    // A card that isn't the one to take away, then the right one.
    await card(page, 0).click();
    await expect(caption(page)).toHaveText("That card is fine. Look for another one.");
    await card(page, 1).click();
    await expect(caption(page)).toHaveText("Now tap Remove.");
    await tap(page, "remove");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:2");
    await tap(page, "wave");
    await expect(caption(page)).toHaveText("Now tap Play to test it.");
    await playAndWait(page, "success");
    await atStage(page, "g2", "free");
    await tap(page, "repeat");
    await expect(caption(page)).toHaveText("Tap 3: Step three times.");
  });

  test("a working plan of separate Steps is a success, then Repeat is offered, never required", async ({ page }) => {
    await startKm3(page, { startAt: "g1" });
    await atStage(page, "g1", "free");
    await build(page, ["step", "step", "wave"]);
    await expect(caption(page)).toHaveText("Now tap Play to test it.");
    await playAndWait(page, "success");
    await expect.poll(() => lines(page)).toEqual(expect.arrayContaining(["km1.fb.success", "km3.fb.plain", "km3.fb.offer"]));
    expect(await lines(page)).not.toContain("km2.fb.matches");
    await expect(caption(page)).toHaveText(/That works!|Those Steps can be one Repeat Step card/);
    // Still in the task, with Go on offered.
    await expect(activity(page)).toHaveAttribute("data-stage", "g1");
    await ready(control(page, "goon"));
    // Trying it with Repeat: the task ends with Repeat.
    for (let i = 0; i < 3; i++) await tap(page, "remove");
    await build(page, ["repeat", "count2", "wave"]);
    await playAndWait(page, "success");
    await atStage(page, "g2", "free");
    await expect(control(page, "goon")).toBeHidden();
    // Separate Steps again, then Go on.
    await build(page, ["step", "step", "step", "wave"]);
    await playAndWait(page, "success");
    await tap(page, "goon");
    await atStage(page, "indep", "free");
    await control(page, "grownups").click();
    const rows = page.locator('.kid-summary table[data-activity="km3"] tr');
    await expect(rows.nth(0)).toHaveText(/On their own$/);
    await expect(rows.nth(1)).toHaveText(/On their own \(with separate Steps, not Repeat\)$/);
  });

  test("Help follows the plan as it is now; Show me builds Repeat, explains the count and empties the task", async ({ page }) => {
    await startKm3(page, { startAt: "indep" });
    await atStage(page, "indep", "free");
    // Repeat Step × 2, Wave: one Step short of home 3.
    await build(page, ["repeat", "wave"]);
    await tap(page, "help");
    await expect.poll(() => lines(page)).toContain("km1.hint.goal");
    await tap(page, "help");
    await expect.poll(() => lines(page)).toContain("km3.hint.need3");
    let said = await lines(page);
    expect(said.slice(said.indexOf("km1.hint.count"), said.indexOf("km3.hint.need3"))).toEqual(["km1.hint.count", "km1.num.1", "km1.num.2", "km1.num.3"]);
    // Rung 3 points at the count, and the number to tap.
    await tap(page, "help");
    await expect.poll(() => lines(page)).toContain("km3.hint.number");
    await expect(caption(page)).toHaveText("Tap 3: Step three times.");
    await expect(control(page, "count3")).toHaveClass(/is-spotlit/);
    // Show me; tapping Help again while it runs does nothing.
    await tap(page, "help");
    await expect(control(page, "help")).toHaveAttribute("aria-disabled", "true");
    await control(page, "help").click({ force: true });
    await expect.poll(() => lines(page), { timeout: 20000 }).toContain("km1.hint.yourturn");
    const log = await events(page);
    const shown = log.slice(log.findIndex((e) => e.type === "line" && e.id === "km1.hint.show"));
    expect(shown.filter((e) => e.type === "guide").map((e) => e.control)).toEqual(["count3", "play"]);
    const order = shown.filter((e) => e.type === "line").map((e) => e.id);
    expect(order.filter((id) => /^km3\.show|^km2\.show|^km1\.hint\.yourturn/.test(id))).toEqual(["km3.show.count3", "km2.show.fixed", "km3.show.reset", "km1.hint.yourturn"]);
    expect(shown.find((e) => e.type === "outcome")).toMatchObject({ outcome: "success", by: "guide" });
    expect(log.filter((e) => e.type === "help").map((e) => e.rung)).toEqual([1, 2, 3, 4]);
    // The task starts again, empty, for the child.
    await expect(plan(page)).toHaveAttribute("data-cards", "");
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    // Help again, on a plan of two Steps: rung 3 marks a Step to swap
    // for Repeat (Step, Step and Repeat Step would be too many).
    await build(page, ["step", "step"]);
    for (let i = 0; i < 3; i++) await tap(page, "help");
    await expect(page.locator('.kid-slot.is-hinted [data-index="0"]')).toBeVisible();
    await expect(caption(page)).toHaveText("Let's use Repeat Step for the Steps. Find a Step to take away.");
    said = await lines(page);
    expect(said.at(-1)).toBe("km3.find.swap");
    await card(page, 0).click();
    await tap(page, "remove");
    await tap(page, "remove");
    await build(page, ["repeat", "count3", "wave"]);
    await playAndWait(page, "success");
    await atStage(page, "finish");
    await control(page, "grownups").click();
    await expect(page.locator('.kid-summary table[data-activity="km3"] tr').nth(2)).toHaveText(/After being shown/);
  });

  test("the limits: no more Steps than the path, four cards, an empty Play; never cut short", async ({ page }) => {
    await startKm3(page, { startAt: "indep" });
    await atStage(page, "indep", "free");
    await build(page, ["repeat", "count3"]);
    // Repeat Step × 3 and another Repeat would be 5 Steps: refused whole.
    await tap(page, "repeat");
    await expect(caption(page)).toHaveText("That's more Steps than the path has.");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3");
    await tap(page, "step");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3,step");
    await tap(page, "step");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3,step");
    // Two Repeat cards × 2 are 4 Steps; × 3 on either would be 5.
    await tap(page, "remove");
    await tap(page, "count2");
    await tap(page, "repeat");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:2,repeat:2");
    await tap(page, "count3");
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:2,repeat:2");
    expect((await events(page, "toomany")).length).toBe(3);
    // The count controls change the chosen Repeat card, or else the last.
    await card(page, 0).click();
    await expect(control(page, "count2")).toHaveAttribute("aria-pressed", "true");
    // Four cards: full.
    await build(page, ["wave", "wave"]);
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:2,repeat:2,wave,wave");
    await tap(page, "wave");
    await expect(caption(page)).toHaveText("The plan is full. Tap Remove to make room.");
    for (let i = 0; i < 4; i++) await tap(page, "remove");
    // Nothing to change the count of: the count controls rest.
    await expect(control(page, "count2")).toHaveAttribute("aria-disabled", "true");
    await tap(page, "play");
    await expect(caption(page)).toHaveText("Add a card first.");
    expect(await outcomes(page)).toEqual([]);
  });

  test("Stop during a repeat, rapid controls, Grown-ups, switching activity and leaving cancel cleanly", async ({ page }) => {
    await startKm3(page, { startAt: "g2" });
    await atStage(page, "g2", "free");
    await build(page, ["repeat", "count3", "wave"]);
    // Real speed while the repeat runs, so Stop lands inside it.
    await page.evaluate(() => (window.__km1TestHooks.timeScale = 1));
    await tap(page, "play");
    // Stop during the repeat, once its second Step has started: no result,
    // the plan kept.
    await page.waitForFunction(() => /^[23]\/3$/.test(document.querySelector(".kid-slot.is-current")?.dataset.iteration || ""), null, { polling: "raf", timeout: 15000 });
    await control(page, "stop").click();
    await expect.poll(async () => (await events(page, "stopped")).length).toBe(1);
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    await expect(page.locator(".kid-slot[data-iteration]")).toHaveCount(0);
    expect(await outcomes(page)).toEqual([]);
    await expect(plan(page)).toHaveAttribute("data-cards", "repeat:3,wave");
    await page.evaluate(() => (window.__km1TestHooks.timeScale = 0.5));
    // Rapid Play and Stop: one play at a time, no stale result.
    for (let i = 0; i < 3; i++) {
      await tap(page, "play");
      await control(page, "stop").click();
    }
    await expect.poll(async () => (await events(page, "play")).filter((e) => e.by === "child").length).toBeGreaterThan(1);
    await page.waitForTimeout(600);
    expect(await outcomes(page)).toEqual([]);
    // Grown-ups pauses everything.
    await tap(page, "play");
    await expect(walker(page)).toHaveAttribute("data-state", "step");
    await control(page, "grownups").click();
    const count = (await events(page)).length;
    await page.waitForTimeout(1200);
    expect((await events(page)).length).toBe(count);
    // Switching activity from Grown-ups ends the play: nothing of it
    // happens afterwards.
    await page.getByRole("dialog", { name: "Grown-ups" }).getByRole("button", { name: "2. Spot it. Fix it." }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Spot it. Fix it." })).toBeVisible();
    const after = (await events(page)).length;
    await page.waitForTimeout(1500);
    expect((await events(page)).slice(after).filter((e) => e.type !== "activity")).toEqual([]);
    await expect(walker(page)).toHaveAttribute("data-square", "0");
    await expect(page.locator(".kid-compare")).toBeHidden();
    // KM2 then runs as before, with no Repeat card on screen.
    await page.getByRole("button", { name: "Start with my child" }).click();
    await atStage(page, "bug");
    await expect(control(page, "repeat")).toBeHidden();
    await expect(page.locator(".kid-count")).toBeHidden();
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

  test("summaries stay with their activity", async ({ page }) => {
    await startKm3(page, { startAt: "g1" });
    await atStage(page, "g1", "free");
    await build(page, ["repeat", "count2", "wave"]);
    await playAndWait(page, "success");
    await atStage(page, "g2", "free");
    await control(page, "grownups").click();
    const dialog = page.getByRole("dialog", { name: "Grown-ups" });
    await expect(dialog.locator('.kid-summary table[data-activity="km3"] tr').first()).toHaveText(/On their own$/);
    await dialog.getByRole("button", { name: "1. Step by step" }).click();
    await control(page, "grownups").click();
    await expect(dialog.locator('.kid-summary table[data-activity="km1"] tr').first()).toHaveText(/Not reached yet/);
    await expect(dialog.locator('.kid-summary table[data-activity="km3"] tr').first()).toHaveText(/On their own$/);
    // Starting KM3 again clears only KM3's.
    await dialog.getByRole("button", { name: "3. Do it again" }).click();
    await page.getByRole("button", { name: "Start with my child" }).click();
    await control(page, "grownups").click();
    await expect(dialog.locator('.kid-summary table[data-activity="km3"] tr').first()).toHaveText(/Not reached yet/);
  });

  test("media that fail to load don't change a result", async ({ page }) => {
    await page.route("**/assets/kid/walker/*.webm", (route) => route.abort());
    await page.route("**/assets/kid/friend/*", (route) => route.abort());
    await startKm3(page, { startAt: "g2" });
    await atStage(page, "g2", "free");
    await build(page, ["repeat", "wave"]);
    await playAndWait(page, "short");
    await tap(page, "count3");
    await playAndWait(page, "success");
    expect((await events(page, "action")).filter((e) => e.card === "wave").map((e) => e.seen)).toEqual([false, true]);
  });

  test("keyboard alone builds Repeat Step × 2, Wave", async ({ page }) => {
    await startKm3(page, { startAt: "g1" });
    async function key(locator, press = "Enter") {
      await expect(locator).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
      const focused = () => locator.evaluate((n) => n === document.activeElement);
      for (let i = 0; i < 14 && !(await focused()); i++) await page.keyboard.press("Tab");
      for (let i = 0; i < 24 && !(await focused()); i++) await page.keyboard.press("Shift+Tab");
      await expect(locator).toBeFocused();
      await page.keyboard.press(press);
    }
    await atStage(page, "g1", "free");
    await key(control(page, "repeat"));
    await key(control(page, "count2"), "Space");
    await expect(control(page, "count2")).toHaveAttribute("aria-pressed", "true");
    await key(control(page, "wave"), "Space");
    await key(control(page, "play"));
    expect(await waitOutcome(page, 1)).toBe("success");
  });

  test("reduced motion: stills, the same Steps and results", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await startKm3(page, { startAt: "g2" });
    await atStage(page, "g2", "free");
    await build(page, ["repeat", "count3", "wave"]);
    await playAndWait(page, "success");
    await expect(page.locator(".kid-scene video")).toHaveCount(0);
    expect((await events(page, "action")).map((a) => a.iteration ?? 0)).toEqual([1, 2, 3, 0]);
  });

  test("axe: the plan with a Repeat card and the count, Light and Dark, standard and high contrast", async ({ browser }) => {
    for (const [theme, contrast] of [["light", "standard"], ["dark", "standard"], ["light", "high"], ["dark", "high"]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.addInitScript(([t, c]) => localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c })), [theme, contrast]);
      await startKm3(page, { startAt: "g2" });
      await atStage(page, "g2", "free");
      await build(page, ["repeat", "wave"]);
      await card(page, 0).click();
      const scan = await new AxeBuilder({ page }).include(".kid-page").analyze();
      expect(scan.violations, `${theme}/${contrast}`).toEqual([]);
      await context.close();
    }
  });

  test("axe: the introduction's comparison", async ({ page }) => {
    await startKm3(page, { timeScale: 1 });
    await expect(page.locator(".kid-compare")).toBeVisible({ timeout: 20000 });
    const scan = await new AxeBuilder({ page }).include(".kid-page").analyze();
    expect(scan.violations).toEqual([]);
  });
});

test.describe("KM3 Do it again, touch", () => {
  test.use({ hasTouch: true });

  test("touch alone completes the activity, with targets of at least 64 px", async ({ page }) => {
    await startKm3(page);
    await practiseAll(page, "tap");
    for (const name of ["step", "wave", "repeat", "count2", "count3", "play", "remove", "watch", "help", "playagain"]) {
      const box = await control(page, name).boundingBox();
      expect(box.width, name).toBeGreaterThanOrEqual(64);
      expect(box.height, name).toBeGreaterThanOrEqual(64);
    }
  });
});

for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["enlarged", { width: 640, height: 360 }]]) {
  test.describe(`KM3 Do it again, ${name}`, () => {
    test.use({ viewport, hasTouch: name === "phone" });

    test("no sideways scrolling; the Repeat card and the count fit and are large enough", async ({ page }) => {
      await startKm3(page, { startAt: "g2" });
      await atStage(page, "g2", "free");
      await build(page, ["repeat", "count3", "wave", "step"]);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      for (let i = 0; i < 3; i++) {
        const box = await card(page, i).boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(64);
        expect(box.height).toBeGreaterThanOrEqual(64);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }
      for (const c of ["step", "wave", "repeat", "count2", "count3", "play", "remove", "help"]) {
        const box = await control(page, c).boundingBox();
        expect(box.x + box.width, c).toBeLessThanOrEqual(viewport.width);
        expect(box.height, c).toBeGreaterThanOrEqual(64);
      }
    });
  });
}
