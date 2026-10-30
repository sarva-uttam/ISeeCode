// KM1 "Step by step" (Kid Mode development preview): the interpreter for
// every possible plan, the teaching order, the message catalogue against the
// reviewed script, the asset manifest, and the pausable clock
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, section 10: K1, K2, K10).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPlan, checkPlan, fixSteps, MAX_CARDS, SQUARES } from "../../ui/js/kid/interpreter.js";
import { STAGES, RECOVERY } from "../../ui/js/kid/km1.js";
import { createClock, Cancelled } from "../../ui/js/kid/clock.js";
import { createNarrator, fillMessage } from "../../ui/js/kid/narrator.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const messages = JSON.parse(read("kid-mode/locales/en/km1.json"));
const manifest = JSON.parse(read("assets/kid/km1-manifest.json"));

// Every plan of 0–4 cards from the given cards.
function allPlans(cards) {
  const plans = [[]];
  for (let n = 1; n <= MAX_CARDS; n++) {
    for (const plan of plans.filter((p) => p.length === n - 1)) for (const card of cards) plans.push([...plan, card]);
  }
  return plans;
}

// An independent statement of the rules (plan, section 2).
function expected(plan, home, part) {
  let at = 0;
  let wavedHome = false;
  let waved = false;
  for (const card of plan) {
    if (card === "step") at += 1;
    else {
      waved = true;
      if (at === home) wavedHome = true;
    }
  }
  if (at < home) return { end: at, outcome: "short" };
  if (at > home) return { end: at, outcome: "past" };
  if (part === "A" || wavedHome) return { end: at, outcome: "success" };
  return { end: at, outcome: waved ? "waveearly" : "nowave" };
}

test("K2: every plan's end square and outcome, Part A and Part B, both homes", () => {
  const partA = allPlans(["step"]);
  const partB = allPlans(["step", "wave"]);
  assert.equal(partA.length, 5);
  assert.equal(partB.length, 31);
  for (const home of [2, 3]) {
    for (const [part, plans] of [["A", partA], ["B", partB]]) {
      for (const plan of plans) {
        const result = runPlan(plan, { home, part });
        assert.deepEqual({ end: result.end, outcome: result.outcome }, expected(plan, home, part), `${part} home ${home}: ${plan.join(",")}`);
        assert.equal(result.actions.length, plan.length);
        // One Step is exactly one square; Wave stays where the walker is.
        for (const action of result.actions) assert.equal(action.to - action.from, action.card === "step" ? 1 : 0);
        assert.ok(result.end < SQUARES);
      }
    }
  }
});

test("K2: only plans the card buttons can make are accepted", () => {
  assert.throws(() => checkPlan(["step", "step", "step", "step", "step"], "A"), TypeError);
  assert.throws(() => checkPlan(["wave"], "A"), TypeError);
  assert.throws(() => checkPlan(["jump"], "B"), TypeError);
  assert.throws(() => runPlan([], { home: 0, part: "A" }), RangeError);
});

test("Show me never needs more than four cards and always ends with the answer", () => {
  for (const stage of STAGES.filter((s) => s.practice)) {
    const cards = stage.part === "A" ? ["step"] : ["step", "wave"];
    assert.equal(runPlan(stage.answer, stage).outcome, "success", stage.id);
    assert.ok(stage.answer.length <= MAX_CARDS);
    for (const plan of allPlans(cards)) {
      const work = [...plan];
      for (const edit of fixSteps(plan, stage.answer)) {
        if (edit.do === "remove") work.pop();
        else work.push(edit.card);
        assert.ok(work.length <= MAX_CARDS, `${stage.id}: ${plan.join(",")}`);
      }
      assert.deepEqual(work, stage.answer);
    }
  }
});

// Names of the controls a stage's script asks the child to use.
const asked = (stage) => [...stage.run.toString().matchAll(/only\(\[([^\]]*)\]\)/g)].flatMap((m) => [...m[1].matchAll(/"(\w+)"/g)].map((n) => n[1]));
const demonstrated = (stage) => [...stage.run.toString().matchAll(/(?:guideTap|teach)\("(\w+)"/g)].map((m) => m[1]);

test("K1: nothing is asked for before it has been taught and demonstrated", () => {
  const taught = new Set();
  for (const stage of STAGES) {
    for (const need of stage.requires) assert.ok(taught.has(need), `${stage.id} requires ${need}, not taught before it`);
    for (const control of asked(stage)) {
      assert.ok(taught.has(control) || (stage.teaches.includes(control) && demonstrated(stage).includes(control)), `${stage.id} asks for ${control} before teaching it`);
    }
    // Where a plan can miss, every recovery control was taught first.
    if (stage.practice) for (const control of RECOVERY) assert.ok(taught.has(control), `${stage.id}: ${control} not taught before the first possible miss`);
    // Errorless stages ask only for specific controls; practice stages are
    // the only ones where a plan can miss.
    if (stage.errorless) assert.ok(!stage.practice);
    for (const t of stage.teaches) taught.add(t);
  }
  // Every control the activity offers the child is taught somewhere.
  for (const control of ["speaker", "step", "wave", "play", "stop", "remove", "tryagain", "watch", "help", "playagain"]) assert.ok(taught.has(control), control);
});

test("the stages run in the planned order, practice before the independent task", () => {
  assert.deepEqual(STAGES.map((s) => s.id), ["meet", "hear", "stepdemo", "a1", "remove", "watch", "help", "a2", "wavedemo", "b", "indep", "finish"]);
  assert.deepEqual(STAGES.filter((s) => s.practice).map((s) => s.id), ["a2", "b", "indep"]);
  assert.equal(STAGES.find((s) => s.independent).id, "indep");
  assert.ok(!STAGES.find((s) => s.id === "indep").prompts, "the independent task has no step-by-step prompts");
});

test("K10: every message the activity uses exists in English", () => {
  const sources = ["ui/js/kid/km1.js", "ui/js/kid/kidView.js"].map(read).join("\n");
  const used = new Set([...sources.matchAll(/"((?:km1|parent\.km1)\.[a-z0-9.]+)"/g)].map((m) => m[1]));
  for (const n of [1, 2, 3, 4]) used.add(`km1.num.${n}`);
  for (const id of used) assert.ok(id in messages.messages, `missing ${id}`);
  for (const [id, text] of Object.entries(messages.messages)) assert.ok(text.trim(), id);
  assert.ok(messages.names.walker);
});

test("the English messages match the reviewed script word for word", () => {
  const script = read("kid-mode/locales/en/KM1-SCRIPT.md");
  const rows = [...script.matchAll(/^\| [CFHNW]\d+ ?✱? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.ok(rows.length >= 60, `${rows.length} narration rows`);
  for (const [, id, wording] of rows) assert.equal(messages.messages[id], wording.trim(), id);
  const textRows = [...script.matchAll(/^\| `((?:km1\.(?:ctl|sr)|parent\.km1)\.[a-z0-9.]+)` \| ([^|]+) \|/gm)];
  for (const [, id, text] of textRows) assert.equal(messages.messages[id], text.trim(), id);
});

test("the asset manifest: the owner's five clips, prepared as recorded; Point and Friend greeting missing", async () => {
  const { createHash } = await import("node:crypto");
  const { existsSync } = await import("node:fs");
  assert.deepEqual(Object.keys(manifest.states), ["idle", "step", "wave", "point", "celebrate", "think", "friendGreeting"]);
  const supplied = { idle: "Idle pose.mp4", step: "walking pose.mp4", wave: "Wave pose.mp4", celebrate: "Celebration pose.mp4", think: "Thinking pose.mp4" };
  for (const [id, entry] of Object.entries(manifest.states)) {
    assert.ok(["walker", "friend"].includes(entry.actor), id);
    assert.equal(typeof entry.label, "string");
    if (!supplied[id]) {
      assert.equal(entry.media, null, `${id}: nothing substituted`);
      assert.match(entry.missing, /No owner clip/);
      continue;
    }
    const { source, media } = entry;
    assert.equal(source.ownerFile, supplied[id]);
    // The original is kept unchanged: its checksum is the owner's file's.
    const bytes = readFileSync(new URL(`../../${source.file}`, import.meta.url));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), source.sha256, id);
    const [from, to] = source.frames;
    assert.ok(Number.isInteger(from) && Number.isInteger(to) && from >= 0 && to > from && to <= 240, `${id} trim`);
    assert.ok(source.still >= 0 && source.still < 240, `${id} still`);
    assert.match(source.key, /^0x[0-9A-F]{6}$/);
    assert.equal(media.type, "video");
    assert.ok(["loop", "once"].includes(media.playback), id);
    assert.ok(existsSync(new URL(`../../${media.src}`, import.meta.url)), media.src);
    assert.ok(existsSync(new URL(`../../${media.still}`, import.meta.url)), media.still);
  }
  assert.equal(manifest.states.step.media.playback, "loop");
  assert.equal(manifest.states.think.media.playback, "once");
  assert.equal(manifest.states.friendGreeting.actor, "friend");
  assert.deepEqual(manifest.narration, {}, "no substitute recordings");
});

test("the clock pauses, resumes and cancels", async () => {
  const clock = createClock({ timeScale: () => 1 });
  let done = false;
  const wait = clock.wait(40).then(() => (done = true));
  clock.pause();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(done, false);
  clock.resume();
  await wait;
  assert.equal(done, true);
  const controller = new AbortController();
  const cancelled = clock.wait(1000, controller.signal);
  controller.abort();
  await assert.rejects(cancelled, Cancelled);
});

test("the narration adapter shows each line and needs no recording", async () => {
  const lines = [];
  const clock = createClock({ timeScale: () => 0 });
  const narrator = createNarrator({ messages: messages.messages, names: { walker: "Pip" }, clock, onLine: (l) => lines.push(l) });
  await narrator.say("km1.meet.1");
  await narrator.repeat();
  assert.deepEqual(lines.map((l) => l.text), ["This is Pip.", "This is Pip."]);
  assert.equal(narrator.hasRecording("km1.meet.1"), false);
  assert.throws(() => narrator.text("km1.nope"));
  assert.equal(fillMessage("{a} and {b}", { a: 1 }), "1 and {b}");
});

test("the recording list has all 60 clips, word for word, in order", () => {
  const list = read("kid-mode/locales/en/KM1-RECORDING-LIST.md");
  const rows = [...list.matchAll(/^\| (\d+) \| ([CFHNW]\d+)(?: ✱)? \| `([a-z0-9.]+)` \| ([^|]+) \| (.+) \| `([a-z0-9.]+)\.ogg` \|$/gm)];
  assert.equal(rows.length, 60);
  rows.forEach(([, n, , id, wording, trigger, file], i) => {
    assert.equal(Number(n), i + 1);
    assert.equal(messages.messages[id], wording.trim(), id);
    assert.equal(file, id);
    assert.ok(trigger.trim(), `${id} has a trigger`);
  });
  assert.equal(new Set(rows.map((r) => r[3])).size, 60);
});
