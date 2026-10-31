// KM1 "Step by step" (Kid Mode development preview): the interpreter for
// every possible plan, the teaching order, the message catalogue against the
// reviewed script, the asset manifest, and the pausable clock
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, section 10: K1, K2, K10).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runPlan, checkPlan, fixSteps, expand, planSize, withinLimits, repeatCard, cardKey, MAX_CARDS, MAX_STEPS, MAX_ACTIONS, SQUARES } from "../../ui/js/kid/interpreter.js";
import { STAGES, RECOVERY } from "../../ui/js/kid/km1.js";
import { createClock, Cancelled } from "../../ui/js/kid/clock.js";
import { createNarrator, fillMessage } from "../../ui/js/kid/narrator.js";
import * as KM2 from "../../ui/js/kid/km2.js";
import * as KM3 from "../../ui/js/kid/km3.js";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const messages = JSON.parse(read("kid-mode/locales/en/km1.json"));
const km2Messages = JSON.parse(read("kid-mode/locales/en/km2.json")).messages;
const km3Messages = JSON.parse(read("kid-mode/locales/en/km3.json")).messages;
// The catalogue the preview loads: KM1's, KM2's and KM3's messages together.
const allMessages = { ...messages.messages, ...km2Messages, ...km3Messages };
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
  const sources = ["ui/js/kid/km1.js", "ui/js/kid/km2.js", "ui/js/kid/km3.js", "ui/js/kid/kidView.js"].map(read).join("\n");
  const used = new Set([...sources.matchAll(/"((?:km1|km2|km3|kid|parent\.km1|parent\.km2|parent\.km3|parent\.kid)\.[a-z0-9.]+)"/g)].map((m) => m[1]));
  for (const n of [1, 2, 3, 4]) used.add(`km1.num.${n}`);
  for (const id of ["km1", "km2", "km3"]) used.add(`kid.title.${id}`).add(`parent.${id}.title`);
  // IDs built in the code: the next activity, the prerequisite, and KM3's
  // per-count and per-card lines.
  for (const id of ["km2", "km3"]) used.add(`parent.kid.next.${id}`).add(`parent.${id}.prereq.go`);
  for (const n of [2, 3]) for (const pre of ["km3.g.count", "km3.hint.need", "km3.show.count", "km3.ctl.count"]) used.add(`${pre}${n}`);
  for (const c of ["step", "wave", "repeat", "swap"]) used.add(`km3.find.${c}`);
  for (const id of used) assert.ok(id in allMessages, `missing ${id}`);
  for (const [id, text] of Object.entries(allMessages)) assert.ok(text.trim(), id);
  // KM2 and KM3 add only their own IDs; they never redefine an earlier one.
  for (const id of Object.keys(km2Messages)) assert.ok(!(id in messages.messages), `km2.json redefines ${id}`);
  for (const id of Object.keys(km3Messages)) assert.ok(!(id in messages.messages) && !(id in km2Messages), `km3.json redefines ${id}`);
  assert.ok(messages.names.walker);
});

test("the owner-confirmed names: Mr. Bwoo and Ms. Bloo, set in one place", () => {
  assert.deepEqual(messages.names, { walker: "Mr. Bwoo", friend: "Ms. Bloo" });
  // Lines say the names only through {walker} and {friend}; the code never
  // spells them out.
  for (const [id, text] of Object.entries(messages.messages)) assert.ok(!/Bwoo|Bloo/.test(text) || id === "parent.km1.dev.note", id);
  for (const file of ["ui/js/kid/km1.js", "ui/js/kid/km2.js", "ui/js/kid/km3.js", "ui/js/kid/kidView.js", "ui/js/kid/renderer.js"]) assert.ok(!/Bwoo|Bloo/.test(read(file)), file);
  assert.equal(messages.messages["km1.wave.friend"], "{friend} is waiting at home.");
  assert.equal(messages.messages["km1.sr.wave.back"], "{friend} waves back.");
  const narrator = createNarrator({ messages: messages.messages, names: messages.names, clock: createClock({ timeScale: () => 0 }) });
  assert.equal(narrator.text("km1.meet.1"), "This is Mr. Bwoo.");
  assert.equal(narrator.text("km1.wave.friend"), "Ms. Bloo is waiting at home.");
});

test("the English messages match the reviewed script word for word", () => {
  const script = read("kid-mode/locales/en/KM1-SCRIPT.md");
  const rows = [...script.matchAll(/^\| [CFHNW]\d+ ?✱? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.ok(rows.length >= 60, `${rows.length} narration rows`);
  for (const [, id, wording] of rows) assert.equal(messages.messages[id], wording.trim(), id);
  const textRows = [...script.matchAll(/^\| `((?:km1\.(?:ctl|sr)|parent\.km1)\.[a-z0-9.]+)` \| ([^|]+) \|/gm)];
  for (const [, id, text] of textRows) assert.equal(messages.messages[id], text.trim(), id);
});

// The track types in a WebM file's header (1 video, 2 audio): a small
// EBML walk of Segment > Tracks > TrackEntry > TrackType.
function webmTrackTypes(bytes) {
  const types = [];
  const vint = (at, keepMarker) => {
    const first = bytes[at];
    let length = 1;
    while (length <= 8 && !(first & (0x80 >> (length - 1)))) length++;
    let value = keepMarker ? first : first & (0xff >> length);
    for (let i = 1; i < length; i++) value = value * 256 + bytes[at + i];
    return { value, length };
  };
  const walk = (from, to) => {
    let at = from;
    while (at < to) {
      const id = vint(at, true);
      const size = vint(at + id.length, false);
      const body = at + id.length + size.length;
      const unknown = size.value === 2 ** (7 * size.length) - 1;
      const end = unknown ? to : Math.min(to, body + size.value);
      if (id.value === 0x18538067 || id.value === 0x1654ae6b || id.value === 0xae) walk(body, end);
      else if (id.value === 0x83) types.push(bytes[body]);
      else if (id.value === 0x1f43b675) return; // the first Cluster: the header is done
      at = end;
    }
  };
  walk(0, bytes.length);
  return types;
}

test("the asset manifest: the owner's clips, prepared as recorded; only Point missing", async () => {
  const { createHash } = await import("node:crypto");
  const { existsSync, statSync } = await import("node:fs");
  const { TIMING } = await import("../../ui/js/kid/timing.js");
  assert.deepEqual(Object.keys(manifest.states), ["idle", "step", "wave", "point", "celebrate", "think", "friendRest", "friendGreeting"]);
  const supplied = {
    idle: "Idle pose.mp4",
    step: "walking pose.mp4",
    wave: "Wave pose.mp4",
    celebrate: "Celebration pose.mp4",
    think: "Thinking pose.mp4",
    friendRest: "gemini_generated_video_9f83682c.mp4",
    friendGreeting: "gemini_generated_video_dd8a31e6.mp4",
  };
  // How long the activity holds each one-shot state (the clip must fit, so
  // the whole gesture is seen; the activity, not the clip, ends it).
  // Ms. Bloo's greeting plays during Mr. Bwoo's Wave.
  const holds = { wave: TIMING.WAVE_MS, celebrate: TIMING.CELEBRATE_MS, friendGreeting: TIMING.WAVE_MS };
  for (const [id, entry] of Object.entries(manifest.states)) {
    assert.ok(["walker", "friend"].includes(entry.actor), id);
    assert.equal(entry.actor === "friend", id.startsWith("friend"), id);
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
    let frames = 0;
    let last = -1;
    for (const [from, to] of source.ranges) {
      assert.ok(Number.isInteger(from) && Number.isInteger(to) && from > last && to > from && to <= 240, `${id} ranges`);
      frames += to - from;
      last = to;
    }
    for (const key of ["openingHold", "action", "returnToNeutral", "finalHold", "defects"]) assert.ok(key in source.inspection, `${id} inspection: ${key}`);
    assert.ok(source.still >= 0 && source.still < 240, `${id} still`);
    assert.match(source.key, /^0x[0-9A-F]{6}$/);
    assert.equal(media.type, "video");
    assert.ok(["loop", "once"].includes(media.playback), id);
    if (holds[id]) assert.ok((frames / source.fps) * 1000 <= holds[id], `${id}: the ${frames}-frame clip fits the activity's ${holds[id]} ms`);
    assert.ok(existsSync(new URL(`../../${media.still}`, import.meta.url)), media.still);
    assert.ok(media.src.startsWith(`assets/kid/${entry.actor}/`), media.src);
    // The derivative: video only, no audio track, and small.
    const webm = readFileSync(new URL(`../../${media.src}`, import.meta.url));
    assert.deepEqual(webmTrackTypes(webm), [1], `${media.src}: one video track, no audio`);
    assert.ok(statSync(new URL(`../../${media.src}`, import.meta.url)).size < 400_000, media.src);
  }
  assert.equal(manifest.states.step.media.playback, "loop");
  assert.equal(manifest.states.idle.media.playback, "loop");
  assert.equal(manifest.states.friendRest.media.playback, "loop");
  for (const id of ["wave", "celebrate", "think", "friendGreeting"]) assert.equal(manifest.states[id].media.playback, "once", `${id} never loops`);
  // Point: Idle stands in (labelled). Nothing else is missing.
  assert.equal(manifest.states.point.fallback, "idle");
  assert.deepEqual(Object.keys(manifest.states).filter((id) => !manifest.states[id].media), ["point"]);
  // One scale for both characters: each crop is scaled by the same factor,
  // to the same height, with the feet on the same line and the neutral
  // head at the same height, and the body at the same place across the box.
  const { scale, actors } = manifest.preparation;
  assert.equal(scale, 0.5);
  const placed = Object.entries(actors).map(([name, a]) => {
    const [cx, cy, cw, ch] = a.crop;
    assert.deepEqual(a.output, [cw * scale, ch * scale], name);
    return { name, height: ch, feet: a.feetLine - cy, top: a.top - cy, tall: a.height, across: (a.bodyCentre - cx) / cw };
  });
  assert.deepEqual(placed.map((p) => p.name), ["walker", "friend"]);
  const [bwoo, bloo] = placed;
  assert.equal(bwoo.height, bloo.height);
  assert.equal(bwoo.feet, bloo.feet);
  // Within a source pixel or two (the neutral pose sways).
  assert.ok(Math.abs(bwoo.top - bloo.top) <= 2, `tops ${bwoo.top} ${bloo.top}`);
  assert.ok(Math.abs(bwoo.tall - bloo.tall) <= 2);
  assert.ok(Math.abs(bwoo.across - bloo.across) <= 0.01, `body across the box ${bwoo.across} ${bloo.across}`);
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
    // The spoken words: the message with the names filled in.
    assert.equal(fillMessage(messages.messages[id], messages.names), wording.trim(), id);
    assert.ok(!/[{}]/.test(wording), `${id}: no placeholder left`);
    assert.equal(file, id);
    assert.ok(trigger.trim(), `${id} has a trigger`);
  });
  // Trigger, how it plays, what is on screen, pronunciation: none empty.
  for (const line of list.split("\n").filter((l) => /^\| \d+ \|/.test(l))) {
    const cells = line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    assert.equal(cells.length, 9, line);
    assert.ok(cells.every(Boolean), line);
  }
  assert.equal(new Set(rows.map((r) => r[3])).size, 60);
  // ✱ marks the rows that say a name; their pronunciation awaits the owner.
  const named = list.split("\n").filter((l) => /^\| \d+ \| [CFHNW]\d+ ✱/.test(l));
  assert.equal(named.length, 10);
  for (const line of named) assert.match(line, /Says "(Mr\. Bwoo|Ms\. Bloo)": how it is spoken awaits the owner's confirmation\./);
});

// --- KM2 "Spot it. Fix it." --------------------------------------------------

test("KM2: debugging is introduced and demonstrated before any repair; choosing is shown before it is asked for", () => {
  const ids = KM2.STAGES.map((s) => s.id);
  assert.deepEqual(ids, ["bug", "demo", "fix1", "fix2", "indep", "finish"]);
  const taught = new Set(KM2.FROM_KM1);
  for (const stage of KM2.STAGES) {
    for (const need of stage.requires) assert.ok(taught.has(need), `${stage.id} requires ${need}, not taught before it`);
    if (stage.practice) for (const control of RECOVERY) assert.ok(taught.has(control), `${stage.id}: ${control}`);
    for (const t of stage.teaches) taught.add(t);
  }
  // The demonstration chooses a card and removes it in front of the child.
  const demo = KM2.STAGES.find((s) => s.id === "demo").run.toString();
  assert.ok(demo.indexOf("guideChoose") > -1 && demo.indexOf("guideChoose") < demo.indexOf('guideTap("remove")'));
  assert.ok(demo.indexOf('guideTap("play")') < demo.indexOf("guideChoose"), "the plan is run before it is changed");
  // Demonstration, then two guided repairs, then one on their own.
  assert.deepEqual(KM2.STAGES.filter((s) => s.practice).map((s) => [s.id, Boolean(s.guided), Boolean(s.independent)]), [["fix1", true, false], ["fix2", true, false], ["indep", false, true]]);
  // Nothing new beyond choosing: Step and Wave only, four cards at most.
  for (const s of KM2.STAGES) for (const plan of [s.supplied, s.answer].filter(Boolean)) {
    assert.ok(plan.length <= MAX_CARDS, s.id);
    assert.ok(plan.every((c) => c === "step" || c === "wave"), s.id);
  }
});

test("KM2: each supplied plan runs and misses as intended; each answer reaches the goal", () => {
  const want = { demo: "waveearly", fix1: "short", fix2: "past", indep: "waveearly" };
  for (const s of KM2.STAGES.filter((s) => s.supplied)) {
    const supplied = runPlan(s.supplied, { home: s.home, part: s.part });
    assert.equal(supplied.outcome, want[s.id], s.id);
    // Every card ran: a miss is a result, not an error.
    assert.equal(supplied.actions.length, s.supplied.length, s.id);
    assert.equal(runPlan(s.answer, { home: s.home, part: s.part }).outcome, "success", s.id);
  }
  // The overshoot has a square to land on.
  assert.equal(runPlan(["step", "step", "step", "wave"], { home: 2, part: "B" }).end, 3);
  assert.ok(3 < SQUARES);
  // Their reasons.
  const why = (plan, home) => KM2.reasons(runPlan(plan, { home, part: "B" }), home);
  assert.deepEqual(why(["step", "wave"], 2), ["km2.why.short1", "km2.why.alsowave"]);
  assert.deepEqual(why(["step", "step", "step", "wave"], 2), ["km1.why.past"]);
  assert.deepEqual(why(["step", "wave", "step"], 2), ["km1.why.wave"]);
  assert.deepEqual(why(["step", "step", "wave", "step"], 3), ["km1.why.wave"]);
  assert.deepEqual(why([], 2), ["km1.why.short"]);
  assert.deepEqual(why(["step", "step"], 2), ["km1.why.nowave"]);
});

test("KM2: the card to fix is worked out from the plan as it is now, for every plan", () => {
  for (const home of [2, 3]) {
    for (const plan of allPlans(["step", "wave"])) {
      const result = runPlan(plan, { home, part: "B" });
      const d = KM2.diagnose(plan, home);
      if (result.outcome === "success") {
        assert.equal(d.kind, "works");
        continue;
      }
      if (d.kind === "early") assert.ok(plan[d.index] === "wave" && result.actions[d.index].to < home, `${plan} early`);
      else if (d.kind === "extra") assert.ok(plan[d.index] === "step" && result.actions[d.index].to > home, `${plan} extra`);
      else if (d.kind === "short") assert.ok(result.end < home && plan.length < MAX_CARDS);
      else if (d.kind === "wave") assert.ok(result.end === home && plan.length < MAX_CARDS);
      else assert.fail(`${plan} at home ${home}: ${d.kind}`);
      // Following the diagnosis always makes progress towards a plan that
      // works: removing the card it names, or adding what it names.
      const next = d.index >= 0 ? plan.filter((_, i) => i !== d.index) : [...plan, d.kind === "short" ? "step" : "wave"];
      const steps = (p) => KM2.repairSteps(p, [...Array(home).fill("step"), "wave"]).length;
      assert.ok(steps(next) < steps(plan), `${plan} → ${next}`);
    }
  }
  // After the child's own edit the hint changes with it (fix2: the Wave
  // removed instead of a Step).
  assert.deepEqual(KM2.diagnose(["step", "step", "step", "wave"], 2), { kind: "extra", index: 2 });
  assert.deepEqual(KM2.diagnose(["step", "step", "step"], 2), { kind: "extra", index: 2 });
  assert.deepEqual(KM2.diagnose(["step", "step"], 2), { kind: "wave" });
});

test("KM2: Show me reaches the answer from any plan, with no more than four cards at any time", () => {
  for (const s of KM2.STAGES.filter((s) => s.answer)) {
    for (const plan of allPlans(["step", "wave"])) {
      const work = [...plan];
      for (const step of KM2.repairSteps(plan, s.answer)) {
        if (step.do === "remove") {
          assert.ok(step.index >= 0 && step.index < work.length);
          work.splice(step.index, 1);
        } else work.push(step.card);
        assert.ok(work.length <= MAX_CARDS, `${s.id} from ${plan}`);
      }
      assert.deepEqual(work, s.answer, `${s.id} from ${plan}`);
      assert.equal(runPlan(work, { home: s.home, part: s.part }).outcome, "success");
    }
  }
  // The supplied plans: only the cards that must change are touched.
  assert.deepEqual(KM2.repairSteps(["step", "wave", "step"], ["step", "step", "wave"]), [{ do: "remove", index: 1 }, { do: "add", card: "wave" }]);
  assert.deepEqual(KM2.repairSteps(["step", "step", "step", "wave"], ["step", "step", "wave"]), [{ do: "remove", index: 2 }]);
  assert.deepEqual(KM2.repairSteps(["step", "step", "wave", "step"], ["step", "step", "step", "wave"]), [{ do: "remove", index: 2 }, { do: "add", card: "wave" }]);
});

test("KM2: the English messages match the reviewed script word for word", () => {
  const script = read("kid-mode/locales/en/KM2-SCRIPT.md");
  const rows = [...script.matchAll(/^\| [CFGHW]\d+ ?✱? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.ok(rows.length > 0);
  for (const [, id, wording] of rows) assert.equal(allMessages[id], wording.trim(), id);
  // Every child-facing KM2 line is in the script (screen-reader strings
  // and parent text excepted).
  const scripted = new Set(rows.map((r) => r[1]));
  for (const id of Object.keys(km2Messages).filter((id) => /^km2\./.test(id) && !/^km2\.sr\./.test(id))) assert.ok(scripted.has(id), `${id} is not in KM2-SCRIPT.md`);
  const list = read("kid-mode/locales/en/KM2-RECORDING-LIST.md");
  const listed = [...list.matchAll(/^\| (\d+) \| [CFGHW]\d+(?: ✱)? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.equal(listed.length, rows.length);
  for (const [, , id, wording] of listed) assert.equal(fillMessage(allMessages[id], messages.names), wording.trim(), id);
});

// --- KM3 "Do it again" -------------------------------------------------------

const R = repeatCard;
const C = { home: 2, part: "C" };
// Every plan of 0–4 cards from Step, Wave and Repeat Step × 2 or × 3,
// within the limits.
const km3Plans = () => allPlans(["step", "wave", R(2), R(3)]).filter(withinLimits);

test("KM3: Repeat Step × 2 is Step, Step and × 3 is Step, Step, Step; Wave comes after the repeated Steps", () => {
  for (const home of [2, 3]) {
    for (const n of [2, 3]) {
      for (const tail of [[], ["wave"]]) {
        const repeated = runPlan([R(n), ...tail], { home, part: "C" });
        const plain = runPlan([...Array(n).fill("step"), ...tail], { home, part: "C" });
        assert.equal(repeated.outcome, plain.outcome);
        assert.equal(repeated.end, plain.end);
        assert.deepEqual(repeated.actions.map((a) => [a.card, a.from, a.to, a.seen]), plain.actions.map((a) => [a.card, a.from, a.to, a.seen]));
      }
    }
  }
  // Each iteration is its own action, of the Repeat card, in turn.
  const { actions } = runPlan([R(3), "wave"], { home: 3, part: "C" });
  assert.deepEqual(actions.map((a) => [a.k, a.index, a.card, a.iteration ?? 0, a.of ?? 0, a.to - a.from]), [[0, 0, "step", 1, 3, 1], [1, 0, "step", 2, 3, 1], [2, 0, "step", 3, 3, 1], [3, 1, "wave", 0, 0, 0]]);
  assert.equal(actions.at(-1).seen, true);
  assert.deepEqual(expand(["step", R(2)]).map((a) => a.index), [0, 1, 1]);
  // Changing the count changes the result.
  assert.equal(runPlan([R(2), "wave"], { home: 3, part: "C" }).outcome, "short");
  assert.equal(runPlan([R(3), "wave"], { home: 3, part: "C" }).outcome, "success");
  assert.equal(runPlan([R(3), "wave"], C).outcome, "past");
});

test("KM3: every plan within the limits, both homes, against an independent statement of the rules", () => {
  const plans = km3Plans();
  assert.ok(plans.length > 100);
  for (const home of [2, 3]) {
    for (const plan of plans) {
      const flat = plan.flatMap((c) => (typeof c === "object" ? Array(c.count).fill("step") : [c]));
      const result = runPlan(plan, { home, part: "C" });
      assert.deepEqual({ end: result.end, outcome: result.outcome }, expected(flat, home, "B"), plan.map(cardKey).join(","));
      for (const a of result.actions) assert.equal(a.to - a.from, a.card === "step" ? 1 : 0);
    }
  }
});

test("KM3: counts are validated; the limits refuse a plan whole, never cut it short", () => {
  for (const count of [0, 1, 4, 2.5, "2", null, undefined, -2, NaN, Infinity]) {
    assert.throws(() => checkPlan([{ type: "repeat", card: "step", count }], "C"), TypeError, String(count));
  }
  assert.throws(() => checkPlan([{ type: "repeat", card: "wave", count: 2 }], "C"), TypeError);
  assert.throws(() => checkPlan([{ type: "repeat", card: "step", count: 2, body: ["step"] }], "C"), TypeError, "no nested repeats");
  assert.throws(() => checkPlan([{ type: "loop", card: "step", count: 2 }], "C"), TypeError);
  assert.throws(() => checkPlan([R(2)], "B"), TypeError, "Repeat is KM3's card");
  // The limits: 4 Steps (the path), 6 actions.
  assert.equal(MAX_STEPS, SQUARES - 1);
  assert.equal(MAX_ACTIONS, 6);
  assert.throws(() => runPlan([R(3), R(2)], C), RangeError);
  assert.throws(() => runPlan([R(3), "step", "step"], C), RangeError);
  assert.throws(() => runPlan([R(3), R(3), R(3), R(3)], C), RangeError);
  assert.equal(withinLimits([R(2), R(2), "wave", "wave"]), true);
  assert.equal(withinLimits([R(2), R(3)]), false);
  // Nothing within the limits goes past the board or over 6 actions; the
  // largest plans reach both limits exactly.
  let most = 0;
  for (const plan of km3Plans()) {
    const { steps, actions } = planSize(plan);
    assert.ok(steps <= MAX_STEPS && actions <= MAX_ACTIONS);
    assert.equal(runPlan(plan, { home: 3, part: "C" }).actions.length, actions);
    most = Math.max(most, actions);
  }
  assert.equal(most, MAX_ACTIONS);
  // KM1's and KM2's plans are unchanged by the limits.
  for (const plan of allPlans(["step", "wave"])) assert.ok(withinLimits(plan));
});

test("KM3: introduced, demonstrated, practised together, then on their own; every new control demonstrated first", () => {
  assert.deepEqual(KM3.STAGES.map((s) => s.id), ["again", "demo", "g1", "g2", "indep", "finish"]);
  const taught = new Set(KM3.FROM_EARLIER);
  for (const stage of KM3.STAGES) {
    for (const need of stage.requires) assert.ok(taught.has(need), `${stage.id} requires ${need}, not taught before it`);
    if (stage.practice) for (const control of RECOVERY) assert.ok(taught.has(control), `${stage.id}: ${control}`);
    for (const t of stage.teaches) taught.add(t);
  }
  const demo = KM3.STAGES.find((s) => s.id === "demo").run.toString();
  // The ordinary plan runs first, then the guide builds Repeat Step × 2,
  // Wave and runs it.
  assert.ok(demo.indexOf('"step", "step", "wave"') < demo.indexOf('teach("repeat"'));
  assert.ok(demo.indexOf('teach("repeat"') < demo.indexOf('guideTap("repeat")'));
  assert.ok(demo.indexOf('teach("count"') < demo.indexOf('guideTap("count2")'));
  assert.ok(demo.lastIndexOf('guideTap("play"') > demo.indexOf('guideTap("count2")'));
  // Changing a count is shown before the child needs 3.
  const g2 = KM3.STAGES.find((s) => s.id === "g2").run.toString();
  assert.ok(g2.indexOf('guideTap("count3")') > -1 && g2.indexOf('guideTap("count3")') < g2.indexOf("practice()"));
  assert.deepEqual(KM3.STAGES.filter((s) => s.practice).map((s) => [s.id, s.home, Boolean(s.guided), Boolean(s.independent)]), [["g1", 2, true, false], ["g2", 3, true, false], ["indep", 3, false, true]]);
  for (const s of KM3.STAGES) assert.equal(s.part, "C");
  // Show me's plan for each home reaches it.
  for (const home of [2, 3]) assert.equal(runPlan(KM3.answer(home), { home, part: "C" }).outcome, "success");
  // The reasons.
  const why = (plan, home) => KM3.reasons(runPlan(plan, { home, part: "C" }), plan, home);
  assert.deepEqual(why([R(2), "wave"], 3), ["km3.why.short", "km2.why.alsowave"]);
  assert.deepEqual(why([R(2)], 3), ["km3.why.short"]);
  assert.deepEqual(why([R(3), "wave"], 2), ["km3.why.toomany"]);
  assert.deepEqual(why(["step", "step", "step", "wave"], 2), ["km1.why.past"]);
  assert.deepEqual(why(["wave", R(2)], 2), ["km3.why.wave"]);
  assert.deepEqual(why([R(2)], 2), ["km1.why.nowave"]);
});

test("KM3: guidance follows the plan as it is now and always gets closer; a working plan is never called wrong", () => {
  for (const home of [2, 3]) {
    for (const plan of km3Plans()) {
      const move = KM3.nextMove(plan, home);
      if (runPlan(plan, { home, part: "C" }).outcome === "success") {
        assert.equal(move.kind, "works", `${plan.map(cardKey)}`);
        continue;
      }
      // Following it reaches a working plan, at least one edit nearer
      // each time, within the limits (a plan of separate Steps that works
      // on the way counts: it is never called wrong).
      let p = plan;
      let d = KM3.distance(p, home);
      for (let k = 0; k < 12 && d > 0; k++) {
        const m = KM3.nextMove(p, home);
        assert.notEqual(m.kind, "works");
        if (m.kind === "remove") assert.ok(m.index >= 0 && m.index < p.length);
        if (m.kind === "count") assert.ok(typeof p[m.index] === "object" && p[m.index].count !== m.count);
        p = KM3.applyEdit(p, m);
        assert.ok(withinLimits(p) && p.length <= MAX_CARDS, `${plan.map(cardKey)} → ${p.map(cardKey)}`);
        const next = KM3.distance(p, home);
        assert.ok(next <= d - 1, `${plan.map(cardKey)} → ${p.map(cardKey)}`);
        d = next;
      }
      assert.equal(d, 0);
      assert.equal(runPlan(p, { home, part: "C" }).outcome, "success");
    }
  }
  // After an edit the advice changes with it.
  assert.deepEqual(KM3.nextMove([], 2), { kind: "add", do: "add", card: "repeat", distance: 2 });
  assert.equal(KM3.nextMove([R(2)], 3).kind, "count");
  assert.deepEqual(KM3.nextMove([R(2), "step"], 2), { kind: "remove", do: "remove", index: 1, card: "step", distance: 2 });
  assert.deepEqual(KM3.nextMove([R(3), "wave"], 2), { kind: "count", do: "count", index: 0, count: 2, distance: 1 });
});

test("KM3: Show me builds Repeat Step × (squares to home), Wave from any plan, never over the limits", () => {
  for (const home of [2, 3]) {
    for (const plan of km3Plans()) {
      let p = plan;
      for (const edit of KM3.showSteps(plan, home)) {
        p = KM3.applyEdit(p, edit);
        assert.ok(withinLimits(p), `${plan.map(cardKey)}`);
      }
      assert.deepEqual(p.map(cardKey), [`repeat:${home}`, "wave"]);
    }
  }
  // From a near plan, only what must change: the count.
  assert.deepEqual(KM3.showSteps([R(2), "wave"], 3), [{ do: "count", index: 0, count: 3 }]);
  assert.deepEqual(KM3.showSteps([], 2), [{ do: "add", card: "repeat" }, { do: "add", card: "wave" }]);
});

test("KM3: the English messages match the reviewed script word for word", () => {
  const script = read("kid-mode/locales/en/KM3-SCRIPT.md");
  const rows = [...script.matchAll(/^\| [CFGHW]\d+ ?✱? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.ok(rows.length > 0);
  for (const [, id, wording] of rows) assert.equal(allMessages[id], wording.trim(), id);
  // Every child-facing KM3 line is in the script (controls, the
  // comparison's labels and screen-reader strings excepted).
  const scripted = new Set(rows.map((r) => r[1]));
  for (const id of Object.keys(km3Messages).filter((id) => /^km3\./.test(id) && !/^km3\.(sr|ctl|compare)\./.test(id))) assert.ok(scripted.has(id), `${id} is not in KM3-SCRIPT.md`);
  const list = read("kid-mode/locales/en/KM3-RECORDING-LIST.md");
  const listed = [...list.matchAll(/^\| (\d+) \| [CFGHW]\d+(?: ✱)? \| `([a-z0-9.]+)` \| ([^|]+) \|/gm)];
  assert.equal(listed.length, rows.length);
  for (const [, , id, wording] of listed) assert.equal(fillMessage(allMessages[id], messages.names), wording.trim(), id);
});
