// KM1 "Step by step", the Kid Mode development preview (#/kid-preview):
// the complete teaching, practice, recovery and navigation flows
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, sections 3–7 and 10). The
// activity runs scaled in time through window.__km1TestHooks; the events it
// logs there show what the activity's state decided.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";


async function openKid(page, hooks = {}) {
  await page.addInitScript((h) => {
    window.__km1TestHooks = { events: [], timeScale: 0.02, ...h };
  }, hooks);
  await page.goto("/#/kid-preview");
  await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
}

const activity = (page) => page.locator(".kid-activity");
const control = (page, name) => page.locator(`.kid-page [data-control="${name}"]`);
const caption = (page) => page.locator(".kid-caption");
const events = (page, type) => page.evaluate((t) => window.__km1TestHooks.events.filter((e) => !t || e.type === t), type);

async function start(page) {
  await page.getByRole("button", { name: "Start with my child" }).click();
  await expect(activity(page)).toBeVisible();
}

// The child's tap: waits until the control is offered, then taps it.
async function tap(page, name, how = "click") {
  const el = control(page, name);
  await expect(el).toBeVisible();
  await expect(el).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
  if (how === "tap") await el.tap();
  else await el.click();
}

async function atStage(page, id, mode) {
  await expect(activity(page)).toHaveAttribute("data-stage", id, { timeout: 20000 });
  if (mode) await expect(activity(page)).toHaveAttribute("data-mode", mode, { timeout: 20000 });
}

// Both characters as drawn: the same height (within a pixel of rounding),
// feet on the bottom of their boxes (the same padding), each over its own
// square (Ms. Bloo over home), clear of the caption and the controls.
async function checkCharacters(page) {
  const box = (sel) => page.locator(sel).boundingBox();
  const [bwoo, bloo, walkerBox, friendBox, home, caption, planRow, panel] = await Promise.all([
    box('.kid-walker .kid-media:not([hidden])'),
    box('.kid-friend .kid-media:not([hidden])'),
    box(".kid-walker"),
    box(".kid-friend"),
    box(".kid-home"),
    box(".kid-caption"),
    box(".kid-plan-row"),
    box(".kid-panel"),
  ]);
  expect(Math.abs(bwoo.height - bloo.height), `heights ${bwoo.height} ${bloo.height}`).toBeLessThanOrEqual(1);
  const gap = (m, b) => b.y + b.height - (m.y + m.height);
  expect(Math.abs(gap(bwoo, walkerBox) - gap(bloo, friendBox))).toBeLessThanOrEqual(1);
  expect(Math.abs(bloo.x + bloo.width / 2 - (home.x + home.width / 2))).toBeLessThanOrEqual(2);
  expect(Math.abs(friendBox.y + friendBox.height - (home.y + home.height))).toBeLessThanOrEqual(1);
  const overlap = (a, b) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1;
  for (const [name, m] of Object.entries({ bwoo, bloo })) {
    for (const [what, b] of Object.entries({ caption, planRow, panel })) expect(overlap(m, b), `${name} over the ${what}`).toBe(false);
  }
  return { bwoo, bloo };
}

async function playAndWait(page, outcome) {
  const before = (await events(page, "outcome")).length;
  await tap(page, "play");
  await expect.poll(async () => (await events(page, "outcome")).length, { timeout: 15000 }).toBeGreaterThan(before);
  const last = (await events(page, "outcome")).at(-1);
  expect(last.outcome).toBe(outcome);
}

// Plays the whole activity as a child who gets every task right.
async function completeAll(page, how = "click") {
  await atStage(page, "hear", "only");
  await tap(page, "speaker", how);
  await atStage(page, "a1", "only");
  await tap(page, "step", how);
  await tap(page, "step", how);
  await tap(page, "play", how);
  await atStage(page, "remove");
  await tap(page, "remove", how);
  await tap(page, "play", how);
  await atStage(page, "watch", "only");
  await tap(page, "watch", how);
  await atStage(page, "help", "only");
  await tap(page, "help", how);
  await atStage(page, "a2", "free");
  for (let i = 0; i < 3; i++) await tap(page, "step", how);
  await tap(page, "play", how);
  await atStage(page, "b", "free");
  for (const card of ["step", "step", "wave"]) await tap(page, card, how);
  await tap(page, "play", how);
  await atStage(page, "indep", "free");
  for (const card of ["step", "step", "step", "wave"]) await tap(page, card, how);
  await tap(page, "play", how);
  await atStage(page, "finish");
  await expect(control(page, "playagain")).toBeVisible({ timeout: 15000 });
}

test.describe("KM1 Kid Mode preview", () => {
  test("isn't linked anywhere and replaces the header with its own bar", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('a[href*="kid-preview"], [data-nav-view="kid-preview"]')).toHaveCount(0);
    await expect(page.locator('[data-nav-mode="kiddy"]')).toContainText("Not built yet");
    await openKid(page);
    await expect(page.locator(".topbar")).toBeHidden();
    await expect(page.locator(".kid-badge")).toHaveText("Development preview");
    await expect(page.locator(".kid-intro")).toContainText("The characters, Mr. Bwoo and Ms. Bloo, are draft animations");
    await expect(page.locator(".kid-intro")).toContainText("temporary development visual");
    await expect(page.locator(".kid-intro")).toContainText("read the words on screen aloud");
    await expect(page).toHaveTitle("Kid Mode preview · ISeeCode");
  });

  test("the complete activity: every control taught and demonstrated before the child uses it", async ({ page }) => {
    await openKid(page);
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    await start(page);
    await completeAll(page);
    // A spotlight lasts only while its control is being taught.
    await expect(page.locator(".is-spotlit")).toHaveCount(1);
    await expect(control(page, "playagain")).toHaveClass(/is-spotlit/);
    const log = await events(page);
    // The guide used each control before the child was asked to.
    const firstGuide = (name) => log.findIndex((e) => e.type === "guide" && e.control === name);
    const firstChild = (type, extra = () => true) => log.findIndex((e) => e.type === type && e.by === "child" && extra(e));
    expect(firstGuide("step")).toBeGreaterThan(-1);
    expect(firstGuide("step")).toBeLessThan(firstChild("add", (e) => e.card === "step"));
    expect(firstGuide("play")).toBeLessThan(firstChild("play"));
    expect(firstGuide("remove")).toBeLessThan(firstChild("remove"));
    expect(firstGuide("tryagain")).toBeGreaterThan(-1);
    expect(firstGuide("stop")).toBeGreaterThan(-1);
    expect(firstGuide("wave")).toBeLessThan(firstChild("add", (e) => e.card === "wave"));
    // The guide's Stop demonstration stopped the walk before it ended.
    expect(log.some((e) => e.type === "stopped" && e.by === "guide")).toBe(true);
    // Every child play in the guided and independent tasks reached the goal.
    const outcomes = log.filter((e) => e.type === "outcome" && e.by === "child" && !e.replay).map((e) => e.outcome);
    expect(outcomes).toEqual(["success", "success", "success", "success", "success"]);
    // Nothing stored.
    expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(stored);
    // The parent summary (page memory only).
    await control(page, "grownups").click();
    const dialog = page.getByRole("dialog", { name: "Grown-ups" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".kid-summary table[data-activity=\"km1\"] tr")).toHaveText([/Steps\s*On their own/, /Steps and Wave\s*On their own/, /home and wave\s*On their own/]);
    await dialog.getByRole("button", { name: "Back to the activity" }).click();
    // Play again starts over, from meeting the walker.
    await tap(page, "playagain");
    await atStage(page, "meet");
  });

  test("movement and order come from the plan: one Step is one square, Wave happens where the walker is", async ({ page }) => {
    await openKid(page, { startAt: "b" });
    await start(page);
    await atStage(page, "b", "free");
    for (const card of ["step", "wave", "step"]) await tap(page, card);
    await playAndWait(page, "waveearly");
    const actions = (await events(page, "action")).slice(-3);
    expect(actions).toEqual([
      { type: "action", card: "step", from: 0, to: 1, at: 1, seen: false },
      { type: "action", card: "wave", from: 1, to: 1, at: 1, seen: false },
      { type: "action", card: "step", from: 1, to: 2, at: 2, seen: false },
    ]);
    // The pose followed each action, in order.
    const poses = (await events(page, "pose")).map((e) => e.state);
    expect(poses.join(",")).toContain("step,idle,wave,idle,step,idle,think");
    await expect(page.locator(".kid-walker")).toHaveAttribute("data-square", "2");
  });

  test("a valid plan that misses the goal: friendly recovery, Watch again, Try again", async ({ page }) => {
    await openKid(page, { startAt: "a2" });
    await start(page);
    await atStage(page, "a2", "free");
    await tap(page, "step");
    await tap(page, "step");
    await playAndWait(page, "short");
    await expect(caption(page)).toHaveText("Oops! Let's try again.");
    await expect(page.locator(".kid-walker")).toHaveAttribute("data-state", "think");
    await expect(control(page, "tryagain")).toBeVisible();
    await expect(control(page, "watch")).not.toHaveAttribute("aria-disabled");
    await expect(control(page, "help")).not.toHaveAttribute("aria-disabled");
    // Watch again: slowly, counting, then the reason.
    await tap(page, "watch");
    await expect(caption(page)).toHaveText("Mr. Bwoo stopped before home.", { timeout: 15000 });
    expect((await events(page, "play")).at(-1)).toMatchObject({ slow: true });
    expect((await events(page, "line")).map((e) => e.id)).toEqual(expect.arrayContaining(["km1.fb.replay", "km1.num.1", "km1.num.2", "km1.why.short"]));
    // Try again: back to the start, the plan kept for editing.
    await tap(page, "tryagain");
    await expect(page.locator(".kid-walker")).toHaveAttribute("data-square", "0");
    await expect(control(page, "tryagain")).toBeHidden();
    await expect(page.locator(".kid-plan")).toHaveAttribute("data-cards", "step,step");
    await expect(control(page, "step")).toBeFocused();
    // Too far: past home.
    await tap(page, "step");
    await tap(page, "step");
    await playAndWait(page, "past");
    // After two misses in a row Help pulses once.
    await expect(control(page, "help")).toHaveClass(/is-pulsing/);
    // Fix it and finish.
    await tap(page, "remove");
    await playAndWait(page, "success");
    await atStage(page, "wavedemo");
    // A miss is never a system failure.
    expect(await events(page, "failure")).toEqual([]);
    expect((await events(page, "line")).map((e) => e.id)).not.toContain("km1.fb.system");
  });

  test("Part B misses: no wave, waved early, with their reasons", async ({ page }) => {
    await openKid(page, { startAt: "b" });
    await start(page);
    await atStage(page, "b", "free");
    await tap(page, "step");
    await tap(page, "step");
    await playAndWait(page, "nowave");
    await tap(page, "watch");
    await expect(caption(page)).toHaveText("Mr. Bwoo got home, but didn't wave.", { timeout: 15000 });
    await tap(page, "tryagain");
    await tap(page, "remove");
    await tap(page, "remove");
    for (const card of ["wave", "step", "step"]) await tap(page, card);
    await playAndWait(page, "waveearly");
    await tap(page, "watch");
    await expect(caption(page)).toHaveText("Mr. Bwoo waved before getting home.", { timeout: 15000 });
  });

  test("the hint ladder, ending in Show me, and the parent summary", async ({ page }) => {
    await openKid(page, { startAt: "indep" });
    await start(page);
    await atStage(page, "indep", "free");
    for (const card of ["wave", "step"]) await tap(page, card);
    await playAndWait(page, "short");
    const rungs = async () => (await events(page, "help")).map((e) => e.rung);
    await tap(page, "help");
    await expect.poll(rungs).toEqual([1]);
    await tap(page, "help");
    await expect.poll(rungs).toEqual([1, 2]);
    await tap(page, "help");
    await expect.poll(rungs).toEqual([1, 2, 3]);
    await expect(control(page, "help")).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
    const lines = (await events(page, "line")).map((e) => e.id);
    expect(lines).toEqual(expect.arrayContaining(["km1.fb.help", "km1.hint.goal", "km1.hint.count", "km1.num.3", "km1.hint.wavelast", "km1.hint.steps"]));
    // Show me: the guide fixes the plan (removing before adding, never more
    // than 4 cards), plays it, clears it, and hands back.
    await tap(page, "help");
    await expect(caption(page)).toHaveText("Now it's your turn.", { timeout: 20000 });
    await expect(page.locator(".kid-plan")).toHaveAttribute("data-cards", "");
    const guide = (await events(page, "guide")).map((e) => e.control);
    expect(guide.slice(0, 7)).toEqual(["remove", "remove", "step", "step", "step", "wave", "play"]);
    const guidePlay = (await events(page, "outcome")).at(-1);
    expect(guidePlay).toMatchObject({ by: "guide", outcome: "success" });
    expect((await events(page, "line")).filter((e) => e.id === "km1.fb.success")).toEqual([]);
    for (const card of ["step", "step", "step", "wave"]) await tap(page, card);
    await playAndWait(page, "success");
    await atStage(page, "finish");
    await control(page, "grownups").click();
    await expect(page.locator(".kid-summary table[data-activity=\"km1\"] tr").last()).toHaveText(/After being shown/);
  });

  test("editor limits: a full plan and an empty Play are not plays", async ({ page }) => {
    await openKid(page, { startAt: "a2" });
    await start(page);
    await atStage(page, "a2", "free");
    await tap(page, "play");
    await expect(caption(page)).toHaveText("Add a card first.");
    for (let i = 0; i < 5; i++) await tap(page, "step");
    await expect(caption(page)).toHaveText("The plan is full. Tap Remove to make room.");
    await expect(page.locator(".kid-plan")).toHaveAttribute("data-cards", "step,step,step,step");
    await expect(page.locator(".kid-slot")).toHaveCount(4);
    expect(await events(page, "outcome")).toEqual([]);
    expect(await events(page, "full")).toHaveLength(1);
  });

  test("Stop ends the child's play early, without a result", async ({ page }) => {
    await openKid(page, { startAt: "a2", timeScale: 0.5 });
    await start(page);
    await atStage(page, "a2", "free");
    for (let i = 0; i < 3; i++) await tap(page, "step");
    await tap(page, "play");
    const stop = control(page, "stop");
    await expect(stop).toHaveText("Stop");
    await expect.poll(async () => (await events(page, "action")).length).toBeGreaterThan(0);
    await stop.click();
    await expect(caption(page)).toHaveText("Stopped.");
    await expect(page.locator(".kid-walker")).toHaveAttribute("data-square", "0");
    await expect(control(page, "play")).toHaveText("Play");
    expect(await events(page, "outcome")).toEqual([]);
    expect((await events(page, "stopped")).at(-1)).toMatchObject({ by: "child" });
    await expect(page.locator(".kid-plan")).toHaveAttribute("data-cards", "step,step,step");
  });

  test("a system failure is shown as one, never as a missed goal, and Restart resumes the stage", async ({ page }) => {
    await openKid(page, { startAt: "a2", failAt: "a2" });
    await start(page);
    await expect(page.locator(".kid-failure")).toBeVisible();
    await expect(caption(page)).toHaveText("Something went wrong. Let's restart.");
    await expect(activity(page)).toHaveAttribute("data-failed", "");
    expect((await events(page, "line")).map((e) => e.id)).not.toContain("km1.fb.retry");
    expect((await events(page, "pose")).map((e) => e.state)).not.toContain("think");
    await expect(page.getByRole("button", { name: "Restart" })).toBeFocused();
    await page.getByRole("button", { name: "Restart" }).click();
    await atStage(page, "a2", "free");
    await expect(page.locator(".kid-failure")).toBeHidden();
    await control(page, "grownups").click();
    await expect(page.locator(".kid-notes")).toContainText("This wasn't caused by your child.");
  });

  test("files that don't load: a failure with Restart, then the activity", async ({ page }) => {
    await page.route("**/kid-mode/locales/en/km1.json", (route) => route.fulfill({ status: 500, body: "" }));
    await page.addInitScript(() => {
      window.__km1TestHooks = { events: [], timeScale: 0.02 };
    });
    await page.goto("/#/kid-preview");
    await expect(page.getByRole("alert")).toContainText("Something went wrong. Let's restart.");
    await page.unroute("**/kid-mode/locales/en/km1.json");
    await page.getByRole("button", { name: "Restart" }).click();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
  });

  test("character media: the manifest's media are used, and missing media fall back to the development visual", async ({ page }) => {
    await page.route("**/assets/kid/km1-manifest.json", async (route) => {
      const manifest = await (await route.fetch()).json();
      manifest.states.step.media = { type: "video", src: "prototypes/scroll-journey/journey-vp9-g6.webm" };
      manifest.states.wave.media = { type: "video", src: "assets/kid/missing-wave.webm" };
      manifest.narration = { "km1.b.goal": "assets/kid/audio/en/missing.ogg" };
      await route.fulfill({ json: manifest });
    });
    await openKid(page, { startAt: "b", timeScale: 0.3 });
    await start(page);
    await atStage(page, "b", "free");
    for (const card of ["step", "wave"]) await tap(page, card);
    await tap(page, "play");
    await expect(page.locator('.kid-walker video[src$="journey-vp9-g6.webm"]')).toBeVisible();
    await expect.poll(async () => (await events(page, "missing")).map((e) => e.state)).toContain("wave");
    await expect.poll(async () => (await events(page, "outcome")).length).toBe(1);
    // The video didn't decide anything: the walker moved one square.
    expect((await events(page, "outcome"))[0]).toMatchObject({ outcome: "short", end: 1 });
    await control(page, "grownups").click();
    const notes = page.locator(".kid-notes");
    await expect(notes).toContainText("Character media that couldn't load (shown as temporary development visuals): Mr. Bwoo's Wave.");
    await expect(notes).toContainText("Some sounds couldn't play.");
  });

  test("the owner's clips: transparent, feet on the square, the activity's state decides", async ({ page }) => {
    await openKid(page, { startAt: "a2", timeScale: 0.4 });
    await start(page);
    await atStage(page, "a2", "free");
    const walker = page.locator(".kid-walker");
    await expect(walker).toHaveAttribute("data-visual", "media");
    const idle = walker.locator('video[src$="idle.webm"]');
    await expect(idle).toBeVisible();
    // Transparent around the character, opaque on it.
    const alpha = await idle.evaluate(async (video) => {
      if (video.readyState < 2) await new Promise((r) => video.addEventListener("loadeddata", r, { once: true }));
      const c = document.createElement("canvas");
      c.width = video.videoWidth;
      c.height = video.videoHeight;
      const g = c.getContext("2d");
      g.drawImage(video, 0, 0);
      const at = (x, y) => g.getImageData(x, y, 1, 1).data[3];
      return { size: [video.videoWidth, video.videoHeight], corner: at(2, 2), body: at(c.width / 2, c.height * 0.6) };
    });
    expect(alpha).toEqual({ size: [232, 352], corner: 0, body: 255 });
    // The feet (y 683 of 704 in every prepared clip, the manifest's foot
    // line) stand on the square, in its lower part.
    const [box, square] = await Promise.all([idle.boundingBox(), page.locator(".kid-square").first().boundingBox()]);
    // Drawn at the box's height.
    const scale = box.height / 352;
    const feet = box.y + box.height - (704 - 683) / 2 * scale;
    expect(feet).toBeGreaterThan(square.y + square.height * 0.6);
    expect(feet).toBeLessThanOrEqual(square.y + square.height);
    // A Step loops the stride while the activity moves exactly one square.
    for (let i = 0; i < 2; i++) await tap(page, "step");
    await playAndWait(page, "short");
    expect((await events(page, "action")).map((e) => [e.from, e.to])).toEqual([[0, 1], [1, 2]]);
    // Think: the clip plays once and holds its last frame.
    await expect(walker).toHaveAttribute("data-state", "think");
    const think = walker.locator('video[src$="think.webm"]');
    await expect(think).toBeVisible();
    await expect.poll(() => think.evaluate((v) => v.ended || v.paused)).toBe(true);
    await expect(think).toHaveJSProperty("loop", false);
    // Point has no owner clip: Idle stands in, labelled as such.
    await tap(page, "help");
    await expect.poll(async () => (await events(page, "pose")).map((e) => e.state)).toContain("point");
    await expect(walker).toHaveAttribute("data-state", "point");
    await expect(walker).toHaveAttribute("data-media", "idle");
    await expect(walker.locator(".kid-fallback-tag")).toHaveText("Point clip not supplied");
    await expect(idle).toBeVisible();
    await control(page, "grownups").click();
    await expect(page.locator(".kid-not-supplied")).toHaveText("Character clips not supplied yet: Mr. Bwoo's Point (Idle is shown instead).");
  });

  test("Mr. Bwoo and Ms. Bloo on the board: one height, feet on their squares, Light and Dark", async ({ page }) => {
    await openKid(page, { startAt: "b" });
    await start(page);
    await atStage(page, "b", "free");
    await expect(page.locator(".kid-friend")).toHaveAttribute("data-visual", "media");
    await expect(page.locator(".kid-walker")).toHaveAttribute("data-visual", "media");
    const { bwoo } = await checkCharacters(page);
    // As tall as the box allows: 1.45 squares, less the padding.
    const square = await page.locator(".kid-square").first().boundingBox();
    expect(bwoo.height).toBeGreaterThan(square.height * 1.3);
    // The same in Dark, with the light outline on both.
    await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
    await checkCharacters(page);
    const filters = await page.evaluate(() => [".kid-walker", ".kid-friend"].map((s) => getComputedStyle(document.querySelector(`${s} .kid-media:not([hidden])`)).filter));
    for (const f of filters) expect(f).toContain("drop-shadow");
  });

  test("one scale and one foot line for every clip, and no audio", async ({ page }) => {
    await openKid(page);
    const manifest = await (await page.request.get("/assets/kid/km1-manifest.json")).json();
    const media = Object.values(manifest.states).filter((e) => e.media).map((e) => ({ ...e.media, size: manifest.preparation.actors[e.actor].output }));
    // The opaque rows of each clip's first frame and each still, drawn at
    // their own size: top and bottom of the character.
    const rows = await page.evaluate(async (list) => {
      const bounds = (source, w, h) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const g = c.getContext("2d");
        g.drawImage(source, 0, 0);
        const data = g.getImageData(0, 0, w, h).data;
        let top = -1;
        let bottom = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 128) {
              if (top < 0) top = y;
              bottom = y;
              break;
            }
          }
        }
        return { w, h, top, bottom };
      };
      const out = {};
      for (const m of list) {
        const video = document.createElement("video");
        video.muted = true;
        video.src = m.src;
        await new Promise((r) => video.addEventListener("loadeddata", r, { once: true }));
        out[m.src] = { ...bounds(video, video.videoWidth, video.videoHeight), audio: video.mozHasAudio ?? (video.webkitAudioDecodedByteCount > 0) };
        const img = new Image();
        img.src = m.still;
        await img.decode();
        out[m.still] = bounds(img, img.naturalWidth, img.naturalHeight);
      }
      return out;
    }, media);
    const firstFrames = media.map((m) => rows[m.src]);
    const sizes = Object.fromEntries(media.flatMap((m) => [[m.src, m.size], [m.still, m.size]]));
    for (const [src, r] of Object.entries(rows)) {
      // Each character's own canvas width, one height for both.
      expect([r.w, r.h], src).toEqual(sizes[src]);
      // Feet on one line (y 683 of 704 in the source, 341 here), give or
      // take the shoes' own movement.
      expect(Math.abs(r.bottom - 341), `${src} feet at ${r.bottom}`).toBeLessThanOrEqual(3);
    }
    // Every clip of both characters starts at the same height: no scale
    // jump between actions, and Ms. Bloo stands as tall as Mr. Bwoo.
    const tops = firstFrames.map((r) => r.top);
    expect(Math.max(...tops) - Math.min(...tops), `first-frame tops ${tops}`).toBeLessThanOrEqual(3);
    for (const m of media) expect(rows[m.src].audio, m.src).toBe(false);
  });

  test("clips follow the activity: Stop, rapid Play and Stop, Grown-ups, a hidden page, leaving and coming back", async ({ page }) => {
    await openKid(page, { startAt: "a2", timeScale: 0.5 });
    await start(page);
    await atStage(page, "a2", "free");
    const walker = page.locator(".kid-walker");
    const videos = walker.locator("video");
    const playing = () => page.evaluate(() => [...document.querySelectorAll(".kid-walker video")].filter((v) => !v.paused).map((v) => v.dataset.key));
    await expect(walker).toHaveAttribute("data-media", "idle");
    await expect.poll(playing).toEqual(["idle"]);
    for (let i = 0; i < 3; i++) await tap(page, "step");
    // Rapid Play and Stop: each Stop sends the walker home to the start and
    // the walker back to Idle; the clips are reused, never stacked.
    for (let i = 0; i < 4; i++) {
      await tap(page, "play");
      await expect(walker).toHaveAttribute("data-state", "step");
      await control(page, "stop").click();
      await expect.poll(async () => (await events(page, "stopped")).length).toBe(i + 1);
      await expect(walker).toHaveAttribute("data-square", "0");
      await expect(walker).toHaveAttribute("data-state", "idle");
    }
    expect(await events(page, "outcome")).toEqual([]);
    await expect(videos).toHaveCount(5);
    await expect.poll(playing).toEqual(["idle"]);
    // Grown-ups: nothing plays until it closes.
    await control(page, "grownups").click();
    await expect.poll(playing).toEqual([]);
    await page.getByRole("dialog", { name: "Grown-ups" }).getByRole("button", { name: "Back to the activity" }).click();
    await expect.poll(playing).toEqual(["idle"]);
    // A hidden page plays nothing.
    const setHidden = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await expect.poll(playing).toEqual([]);
    await setHidden(false);
    await expect.poll(playing).toEqual(["idle"]);
    // Mid-walk, leave Kid Mode: everything stops.
    await tap(page, "play");
    await expect(walker).toHaveAttribute("data-state", "step");
    await page.evaluate(() => (location.hash = "#/"));
    await expect(page.locator(".topbar")).toBeVisible();
    await expect.poll(playing).toEqual([]);
    const after = (await events(page)).length;
    await page.waitForTimeout(500);
    expect((await events(page)).length).toBe(after);
    // Back again: the introduction, the walker resting on the start square.
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    await expect(walker).toHaveAttribute("data-state", "idle");
    await expect(walker).toHaveAttribute("data-square", "0");
    await expect(videos).toHaveCount(5);
  });

  test("clips that fail to load: the still, then the development visual; the activity carries on", async ({ page }) => {
    await page.route("**/assets/kid/walker/wave.webm", (route) => route.abort());
    await page.route("**/assets/kid/walker/think.*", (route) => route.abort());
    await openKid(page, { startAt: "b", timeScale: 0.3 });
    await start(page);
    await atStage(page, "b", "free");
    const walker = page.locator(".kid-walker");
    for (const card of ["step", "wave"]) await tap(page, card);
    await tap(page, "play");
    // Wave: its still, on the walker's square.
    await expect(walker).toHaveAttribute("data-state", "wave");
    await expect(walker.locator('img[src$="wave.png"]')).toBeVisible();
    await expect.poll(async () => (await events(page, "outcome")).length).toBe(1);
    expect((await events(page, "outcome"))[0]).toMatchObject({ outcome: "short", end: 1 });
    expect((await events(page, "action")).map((e) => [e.card, e.from, e.to])).toEqual([["step", 0, 1], ["wave", 1, 1]]);
    // Think: neither clip nor still; the development visual.
    await expect(walker).toHaveAttribute("data-state", "think");
    await expect(walker).toHaveAttribute("data-visual", "dev");
    await expect(walker.locator(".kid-dev-state")).toHaveText("Think");
    const missing = (await events(page, "missing")).map((e) => `${e.state}:${e.kind}`).sort();
    expect(missing).toEqual(["think:still", "think:video", "wave:video"]);
    await control(page, "grownups").click();
    const notes = page.locator(".kid-notes");
    await expect(notes).toContainText("Character clips that couldn't load (their still pictures are shown): Mr. Bwoo's Wave.");
    await expect(notes).toContainText("Character media that couldn't load (shown as temporary development visuals): Mr. Bwoo's Think.");
  });

  test("Ms. Bloo rests at home and greets only when Mr. Bwoo waves there", async ({ page }) => {
    await openKid(page, { startAt: "b", timeScale: 0.5 });
    await start(page);
    await atStage(page, "b", "free");
    const friend = page.locator(".kid-friend");
    const walker = page.locator(".kid-walker");
    const friendPlaying = () => page.evaluate(() => [...document.querySelectorAll(".kid-friend video")].filter((v) => !v.paused).map((v) => v.dataset.key));
    // Resting at home, named, calm and looping.
    await expect(friend).toBeVisible();
    await expect(friend).toHaveAttribute("data-state", "friendRest");
    await expect(friend).toHaveAttribute("data-media", "friendRest");
    await expect(friend.locator('video[src$="friend/rest.webm"]')).toHaveJSProperty("loop", true);
    await expect.poll(friendPlaying).toEqual(["friendRest"]);
    // A wave away from home is a valid instruction that misses the goal:
    // she doesn't greet it.
    for (const card of ["wave", "step", "step"]) await tap(page, card);
    await playAndWait(page, "waveearly");
    expect((await events(page, "friend")).map((e) => e.state)).toEqual(["friendRest"]);
    await expect(friend).toHaveAttribute("data-state", "friendRest");
    // Stop in the middle of the right plan: back to resting, no greeting.
    await page.evaluate(() => (window.__km1TestHooks.events.length = 0));
    await tap(page, "tryagain");
    for (let i = 0; i < 3; i++) await tap(page, "remove");
    for (const card of ["step", "step", "wave"]) await tap(page, card);
    await tap(page, "play");
    await expect(walker).toHaveAttribute("data-state", "step");
    await control(page, "stop").click();
    await expect.poll(async () => (await events(page, "stopped")).length).toBe(1);
    await expect(friend).toHaveAttribute("data-state", "friendRest");
    expect((await events(page, "friend")).map((e) => e.state)).not.toContain("friendGreeting");
    // The right plan: she waves back while Mr. Bwoo waves at home, after his
    // wave starts, and rests again when his Wave ends.
    await tap(page, "play");
    await expect(friend).toHaveAttribute("data-state", "friendGreeting", { timeout: 15000 });
    await expect(walker).toHaveAttribute("data-state", "wave");
    await expect(walker).toHaveAttribute("data-square", "2");
    const greeting = friend.locator('video[src$="friend/greeting.webm"]');
    await expect(greeting).toBeVisible();
    await expect(greeting).toHaveJSProperty("loop", false);
    await expect(page.locator(".kid-sr")).toHaveText("Ms. Bloo waves back.");
    await expect.poll(async () => (await events(page, "outcome")).length, { timeout: 15000 }).toBe(1);
    expect((await events(page, "outcome"))[0]).toMatchObject({ outcome: "success", end: 2 });
    const log = await events(page);
    const waved = log.findIndex((e) => e.type === "pose" && e.state === "wave");
    const greeted = log.findIndex((e) => e.type === "friend" && e.state === "friendGreeting");
    expect(greeted).toBeGreaterThan(waved);
    expect(log.filter((e) => e.type === "friend").map((e) => e.state)).toEqual(["friendRest", "friendGreeting", "friendRest"]);
    await expect(friend).toHaveAttribute("data-state", "friendRest");
    // Grown-ups pauses her too, and nothing is listed as missing for her.
    await control(page, "grownups").click();
    await expect.poll(friendPlaying).toEqual([]);
    await expect(page.locator(".kid-not-supplied")).toHaveText("Character clips not supplied yet: Mr. Bwoo's Point (Idle is shown instead).");
    await page.getByRole("dialog", { name: "Grown-ups" }).getByRole("button", { name: "Back to the activity" }).click();
    await expect.poll(friendPlaying).toEqual(["friendRest"]);
    // Her clips are reused: one element per clip.
    await expect(friend.locator("video")).toHaveCount(2);
    // Leaving Kid Mode: she is off the scene and nothing of hers plays.
    await page.evaluate(() => (location.hash = "#/"));
    await expect(page.locator(".topbar")).toBeVisible();
    await expect.poll(friendPlaying).toEqual([]);
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
    await expect(friend).toBeHidden();
    await expect.poll(friendPlaying).toEqual([]);
  });

  test("Ms. Bloo's media failing: her still, then the development visual; the outcome is the same", async ({ page }) => {
    await page.route("**/assets/kid/friend/greeting.webm", (route) => route.abort());
    await page.route("**/assets/kid/friend/rest.*", (route) => route.abort());
    await openKid(page, { startAt: "b", timeScale: 0.5 });
    await start(page);
    await atStage(page, "b", "free");
    const friend = page.locator(".kid-friend");
    // Resting: neither clip nor still, so the labelled development visual.
    await expect(friend).toHaveAttribute("data-visual", "dev");
    await expect(friend.locator(".kid-dev-name")).toHaveText("Ms. Bloo");
    for (const card of ["step", "step", "wave"]) await tap(page, card);
    await tap(page, "play");
    // Greeting: the clip failed, so its still.
    await expect(friend).toHaveAttribute("data-state", "friendGreeting", { timeout: 15000 });
    await expect(friend.locator('img[src$="friend/greeting.png"]')).toBeVisible();
    await expect.poll(async () => (await events(page, "outcome")).length, { timeout: 15000 }).toBe(1);
    expect((await events(page, "outcome"))[0]).toMatchObject({ outcome: "success", end: 2 });
    await control(page, "grownups").click();
    const notes = page.locator(".kid-notes");
    await expect(notes).toContainText("Character clips that couldn't load (their still pictures are shown): Ms. Bloo's Greeting.");
    await expect(notes).toContainText("Character media that couldn't load (shown as temporary development visuals): Ms. Bloo's Resting.");
  });

  test("reduced motion shows each state's still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openKid(page, { startAt: "a2" });
    await start(page);
    await atStage(page, "a2", "free");
    await expect(page.locator('.kid-walker img[src$="idle.png"]')).toBeVisible();
    await expect(page.locator(".kid-walker video")).toHaveCount(0);
    // Each state's still, square by square: a miss ends in Think's still.
    for (let i = 0; i < 2; i++) await tap(page, "step");
    await playAndWait(page, "short");
    expect((await events(page, "action")).map((e) => [e.from, e.to])).toEqual([[0, 1], [1, 2]]);
    await expect(page.locator('.kid-walker img[src$="think.png"]')).toBeVisible();
    await expect(page.locator(".kid-walker video")).toHaveCount(0);
  });

  test("reduced motion: both characters as stills, Ms. Bloo's greeting too", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openKid(page, { startAt: "b", timeScale: 0.5 });
    await start(page);
    await atStage(page, "b", "free");
    await expect(page.locator('.kid-friend img[src$="friend/rest.png"]')).toBeVisible();
    await expect(page.locator('.kid-walker img[src$="idle.png"]')).toBeVisible();
    for (const card of ["step", "step", "wave"]) await tap(page, card);
    await tap(page, "play");
    await expect(page.locator('.kid-friend img[src$="friend/greeting.png"]')).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".kid-sr")).toHaveText("Ms. Bloo waves back.");
    await expect.poll(async () => (await events(page, "outcome")).length, { timeout: 15000 }).toBe(1);
    await expect(page.locator(".kid-scene video")).toHaveCount(0);
  });

  test("Grown-ups pauses the activity; Exit Kid Mode goes Home and cancels everything", async ({ page }) => {
    await openKid(page, { timeScale: 0.2 });
    await start(page);
    await atStage(page, "meet");
    await control(page, "grownups").click();
    const dialog = page.getByRole("dialog", { name: "Grown-ups" });
    await expect(dialog).toBeVisible();
    const lines = (await events(page, "line")).length;
    await page.waitForTimeout(1500);
    expect((await events(page, "line")).length).toBe(lines);
    await dialog.getByRole("button", { name: "Back to the activity" }).click();
    await expect(control(page, "grownups")).toBeFocused();
    await expect.poll(async () => (await events(page, "line")).length).toBeGreaterThan(lines);
    await control(page, "grownups").click();
    await dialog.getByRole("button", { name: "Exit Kid Mode" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".topbar")).toBeVisible();
    const after = (await events(page)).length;
    await page.waitForTimeout(800);
    expect((await events(page)).length).toBe(after);
    // Back: the preview again, from its introduction.
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Before you start: Step by step" })).toBeVisible();
  });

  test("keyboard alone completes the activity", async ({ page }) => {
    await openKid(page);
    const startButton = page.getByRole("button", { name: "Start with my child" });
    await startButton.focus();
    await page.keyboard.press("Enter");
    // Focus goes to each control the child is asked to use; in practice the
    // child tabs to the card or button wanted.
    async function key(name) {
      const el = control(page, name);
      await expect(el).not.toHaveAttribute("aria-disabled", "true", { timeout: 15000 });
      for (let i = 0; i < 20 && !(await el.evaluate((n) => n === document.activeElement)); i++) await page.keyboard.press("Tab");
      await expect(el).toBeFocused();
      await page.keyboard.press(name === "step" || name === "wave" ? "Space" : "Enter");
    }
    await atStage(page, "hear", "only");
    await key("speaker");
    await atStage(page, "a1", "only");
    await key("step");
    await key("step");
    await key("play");
    await atStage(page, "remove");
    await key("remove");
    await key("play");
    await atStage(page, "watch", "only");
    await key("watch");
    await atStage(page, "help", "only");
    await key("help");
    await atStage(page, "a2", "free");
    for (let i = 0; i < 3; i++) await key("step");
    await key("play");
    await atStage(page, "b", "free");
    for (const card of ["step", "step", "wave"]) await key(card);
    await key("play");
    await atStage(page, "indep", "free");
    for (const card of ["step", "step", "step", "wave"]) await key(card);
    await key("play");
    await atStage(page, "finish");
    await key("playagain");
    await atStage(page, "meet");
  });

  test("reduced motion: no movement animation, the same order and outcome", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openKid(page, { startAt: "a2" });
    await start(page);
    await atStage(page, "a2", "free");
    for (let i = 0; i < 3; i++) await tap(page, "step");
    await playAndWait(page, "success");
    expect(await page.locator(".kid-walker").evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s");
    expect(await page.locator(".kid-walker .kid-dev").evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    expect((await events(page, "action")).map((e) => e.to)).toEqual([1, 2, 3]);
  });

  test("no requests after the activity's files load", async ({ page }) => {
    await openKid(page);
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await start(page);
    await atStage(page, "hear", "only");
    await tap(page, "speaker");
    await atStage(page, "a1", "only");
    expect(requests).toEqual([]);
  });

  test("axe: the introduction and the activity, Light and Dark, standard and high contrast", async ({ browser }) => {
    for (const [theme, contrast] of [["light", "standard"], ["dark", "standard"], ["light", "high"], ["dark", "high"]]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.addInitScript(([t, c]) => localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c })), [theme, contrast]);
      await openKid(page, { startAt: "b" });
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const intro = await new AxeBuilder({ page }).include(".kid-page").analyze();
      expect(intro.violations, `${theme}/${contrast} intro`).toEqual([]);
      await start(page);
      await atStage(page, "b", "free");
      await tap(page, "step");
      await playAndWait(page, "short");
      const scan = await new AxeBuilder({ page }).include(".kid-page").analyze();
      expect(scan.violations, `${theme}/${contrast} activity`).toEqual([]);
      await context.close();
    }
  });
});

test.describe("KM1 Kid Mode preview, touch", () => {
  test.use({ hasTouch: true });

  test("touch alone completes the activity, with targets of at least 64 px", async ({ page }) => {
    await openKid(page);
    await page.getByRole("button", { name: "Start with my child" }).tap();
    await completeAll(page, "tap");
    for (const name of ["step", "wave", "play", "remove", "watch", "help", "playagain", "speaker", "grownups"]) {
      const box = await control(page, name).boundingBox();
      expect(box.width, name).toBeGreaterThanOrEqual(64);
      expect(box.height, name).toBeGreaterThanOrEqual(64);
    }
  });
});

test.describe("KM1 Kid Mode preview, phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the scene, the walker and the controls fit without sideways scrolling", async ({ page }) => {
    await openKid(page, { startAt: "b" });
    await start(page);
    await atStage(page, "b", "free");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const walker = await page.locator('.kid-walker video[src$="idle.webm"]').boundingBox();
    expect(walker.x).toBeGreaterThanOrEqual(0);
    expect(walker.x + walker.width).toBeLessThanOrEqual(390);
    await expect(page.locator(".kid-friend")).toHaveAttribute("data-visual", "media");
    const { bloo } = await checkCharacters(page);
    expect(bloo.x).toBeGreaterThanOrEqual(0);
    expect(bloo.x + bloo.width).toBeLessThanOrEqual(390);
    for (const name of ["step", "wave", "play", "remove", "watch", "help", "grownups", "speaker"]) {
      const box = await control(page, name).boundingBox();
      expect(box.x, name).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, name).toBeLessThanOrEqual(390);
    }
  });
});

test.describe("KM1 Kid Mode preview, enlarged", () => {
  // 1280 × 720 at 200%: a 640 × 360 CSS-pixel viewport.
  test.use({ viewport: { width: 640, height: 360 } });

  test("nothing is cut off or needs sideways scrolling", async ({ page }) => {
    await openKid(page, { startAt: "b" });
    await start(page);
    await atStage(page, "b", "free");
    for (const card of ["step", "step", "wave"]) await tap(page, card);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await expect(page.locator(".kid-friend")).toHaveAttribute("data-visual", "media");
    await checkCharacters(page);
    for (const name of ["step", "wave", "play", "remove", "watch", "help", "grownups", "speaker"]) {
      const box = await control(page, name).boundingBox();
      expect(box.x, name).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, name).toBeLessThanOrEqual(640);
    }
  });
});

