// Kiddy K3: the wording adapter, the lesson's mistake recognition and the
// lesson controller's ownership rules. The controller runs here against a
// controlled host: its events (runs, results, edits) are written by the
// test to reach orderings a browser can't produce on demand (a result
// arriving after Pause, out of order, from another document, an internal
// runner error). These are controlled tests, not observed faults; the real
// runtime and real failures are covered by Tests/e2e/kiddy-lesson-run.spec.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { classifyLessonSource, kiddyWording, kiddyPartWording, explanationFor, lessonShaped, CONDITIONS, plain } from "../../ui/js/kiddy/explanations.js";
import { createLessonController, groupsOf, STILL_MS } from "../../ui/js/kiddy/lessonController.js";
import { LESSON } from "../../ui/js/kiddy/content.js";

const py = (source) => analyzeSource({ languageId: "python", source });

test("quote checks follow token roles: apostrophes and curly marks inside a string are message text", () => {
  for (const source of ['print("It\'s mine")', 'print("say “hi”")', "print('“Hello”')", 'print("I’m Sam")']) {
    const a = py(source);
    assert.equal(CONDITIONS.curlyQuotes(a), false, source);
    assert.equal(classifyLessonSource(a), null, source);
    assert.equal(kiddyWording(a, 0).id, "python.print.line", source);
  }
  assert.equal(CONDITIONS.curlyQuotes(py("print(“Hello!”)")), true);
  assert.equal(classifyLessonSource(py("print(“Hello!”)")), "fix.curly-quotes");
});

test("every lesson mistake snapshot gets its own recovery, and valid snapshots none", () => {
  const expected = { "no-close-paren": "fix.no-close-paren", "no-end-quote": "fix.no-end-quote", "no-quotes": "fix.no-quotes", "no-quotes-word": "fix.no-quotes", "curly-quotes": "fix.curly-quotes", "no-parens": "fix.no-parens", "extra-paren": "fix.unknown-shape", "capital-print": "fix.capital-print", empty: "fix.empty", "outside-scope": "fix.unknown-shape", escape: null, hello: null, cats: null, "child-name": null, "animal-sound": null, "single-quotes": null };
  for (const source of LESSON.sources) {
    assert.equal(classifyLessonSource(py(source.code)), expected[source.id], source.id);
    // Every recovery the lesson can choose exists in the lesson.
    if (expected[source.id]) assert.ok(LESSON.steps.some((s) => s.id === expected[source.id]));
  }
});

test("the independent task accepts many different messages, one line or several", () => {
  for (const source of ['print("Moo!")', 'print("Woof woof!")', "print('Quack')", 'print("Roar!")\nprint("Roar!")', 'print("Baa, baa! I\'m a sheep.")', 'print("")', 'print("🐱 Meow")']) {
    assert.equal(lessonShaped(py(source)), true, source);
  }
  for (const source of ['print("Hi", "there")', "print(name)", 'x = "Moo"', 'print(f"Moo")']) assert.equal(lessonShaped(py(source)), false, source);
});

test("Kiddy wording is honest about what it doesn't cover, and only pins its own catalogue", () => {
  const assignment = py('name = "Sam"');
  assert.equal(kiddyWording(assignment, 0, {}).label, "Not in Kiddy words yet");
  assert.equal(kiddyWording(assignment, 0, { inLesson: true }).label, "From a later lesson");
  const unsupported = py('print("Hello!"))');
  assert.equal(kiddyWording(unsupported, 0, {}).label, "Not explained yet");
  const js = analyzeSource({ languageId: "javascript", source: 'console.log("Hi");' });
  assert.equal(kiddyWording(js, 0, {}).label, "Not in Kiddy words yet");
  assert.match(plain(kiddyWording(js, 0, {}).parts), /Run shows what JavaScript really does/);
  // A catalogue version the wording wasn't reviewed against: no Python wording.
  const moved = { ...py('print("Hello!")'), catalogueVersion: "python-9.9.9" };
  assert.equal(kiddyWording(moved, 0, {}).id, "shared.not-in-kiddy-words");
  // Lesson-only conditions apply only in the lesson.
  assert.notEqual(kiddyWording(py("print(Hello)"), 0, {}).id, "python.print.no-string-argument");
  assert.equal(kiddyWording(py("print(Hello)"), 0, { lessonExpectsString: true }).id, "python.print.no-string-argument");
  // Slots show source text only.
  assert.deepEqual(kiddyWording(py('print("Moo")'), 0).parts.at(-1), { code: '"Moo"' });
  assert.equal(kiddyPartWording(py('print("Moo")'), 0, 0).id, "python.print.part.function");
  assert.equal(explanationFor("python.print.line", py('name = "Sam"')), null, "no line wording for other code");
});

test("caption groups: a line with then ends a group; the step's action is the last gate", () => {
  const ids = (id) => groupsOf(LESSON.steps.find((s) => s.id === id)).map((g) => `${g.lines.length}:${g.gate}`);
  assert.deepEqual(ids("demo.type"), ["1:demo", "1:continue"]);
  assert.deepEqual(ids("demo.run"), ["1:demo", "2:continue"]);
  assert.deepEqual(ids("predict.message"), ["1:demo", "1:ready", "1:run"]);
  assert.deepEqual(ids("guided.change"), ["3:edit"]);
  assert.deepEqual(ids("finish.next"), ["1:choice"]);
  // Learner-paced: the main path needs far fewer presses than lines.
  const main = ["arrive.welcome", "arrive.editor-output", "arrive.explain-panel", "arrive.lesson-controls", "demo.type", "demo.print", "demo.message", "demo.brackets", "demo.explain", "demo.run", "demo.connect", "guided.result", "predict.check", "predict.explain-check", "own.result", "finish.recap"];
  const continues = main.flatMap((id) => groupsOf(LESSON.steps.find((s) => s.id === id))).filter((g) => g.gate === "continue").length;
  const lines = main.reduce((n, id) => n + LESSON.steps.find((s) => s.id === id).lines.length, 0);
  assert.ok(continues <= 16 && lines >= 40, `${continues} Continue presses for ${lines} lines`);
});

// --- The controller against a controlled host ---------------------------------

function harness() {
  const listeners = new Set();
  const doc = { listeners: new Set(), visibilityState: "visible", addEventListener: (type, l) => doc.listeners.add(l) };
  const state = { docId: "lesson", source: "", revision: 1, languageId: "python" };
  const calls = { runs: 0, explains: 0, inserts: [], spot: null, ended: [] };
  let view = null;
  const emit = (event) => { for (const l of [...listeners]) l(event); };
  const host = {
    document: doc,
    state: () => ({ ...state }),
    analyze: (source) => analyzeSource({ languageId: state.languageId, source }),
    documentExists: (id) => id === "lesson" || id === "other",
    documentName: () => "Say hello",
    insertDemo: (start, end, text) => {
      calls.inserts.push(text);
      state.source = state.source.slice(0, start) + text + state.source.slice(end);
      state.revision += 1;
      emit({ type: "source", docId: state.docId, revision: state.revision, origin: "lesson-demo", changeType: "source" });
      return true;
    },
    explain: () => { calls.explains += 1; emit({ type: "explain", docId: state.docId, revision: state.revision }); },
    run: async () => { calls.runs += 1; return true; },
    workspaceRunning: () => false,
    outputShowsResult: () => false,
    switchTo: () => {},
    spotlight: (spot) => { calls.spot = spot; },
    confirm: () => true,
    kiddy: () => true,
    view: () => "workspace",
    tourOpen: () => false,
    ended: (message) => calls.ended.push(message),
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  };
  const strip = { render: (vm) => { view = vm; }, hide: () => { view = null; } };
  const lesson = createLessonController({ host, strip });
  const type = (source) => {
    state.source = source;
    state.revision += 1;
    emit({ type: "source", docId: state.docId, revision: state.revision, origin: "typing", changeType: "source" });
  };
  let runId = 0;
  const startRun = () => { runId += 1; emit({ type: "run-start", docId: state.docId, revision: state.revision, runId }); return { runId, revision: state.revision }; };
  const finish = (run, result) => emit({ type: "run-result", docId: state.docId, revision: run.revision, runId: run.runId, result: { output: [], ...result } });
  const ok = (text) => ({ status: "succeeded", output: [{ stream: "stdout", text }] });
  return { lesson, host, state, calls, emit, type, startRun, finish, ok, doc, get view() { return view; }, act: (id) => lesson.act(id) };
}

async function toStep(t, id) {
  for (let i = 0; i < 60 && t.view.stepId !== id; i += 1) {
    const action = t.view.actions.find((a) => a.primary);
    if (!action) throw new Error(`stuck at ${t.view.stepId}`);
    await t.act(action.id);
    if (t.view.stepId === "demo.run" && t.view.group === 0 && t.calls.runs) {
      const run = t.startRun();
      t.finish(run, t.ok("Hello!\n"));
    }
  }
  assert.equal(t.view.stepId, id);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("controlled: a result that arrives after Pause, from before a step change or from another document never moves the lesson", async () => {
  const t = harness();
  t.lesson.start("lesson");
  await toStep(t, "demo.run");
  await t.act("demo");
  assert.equal(t.calls.runs, 1);
  const run = t.startRun();
  await t.act("pause");
  t.finish(run, t.ok("Hello!\n"));
  assert.equal(t.view.stepId, "demo.run");
  assert.equal(t.view.group, 0, "a paused lesson doesn't advance on a run started before the pause");
  await t.act("demo");
  assert.equal(t.calls.runs, 1, "Pause stops the demonstration from being pressed again");
  await t.act("resume");
  assert.equal(t.view.note, "Press Run to run the example.");
  // Another document's result.
  t.emit({ type: "run-start", docId: "other", revision: 99, runId: 50 });
  t.emit({ type: "run-result", docId: "other", revision: 99, runId: 50, result: t.ok("Hello!\n") });
  assert.equal(t.view.group, 0);
  // Out of order: the result for an older run id after a newer run started.
  const first = t.startRun();
  const second = t.startRun();
  t.finish(first, t.ok("Hello!\n"));
  assert.equal(t.view.group, 0, "only the run the lesson is watching counts");
  t.finish(second, t.ok("Hello!\n"));
  assert.equal(t.view.group, 1);
});

test("controlled: a result for code that changed while it ran is stale; internal and load failures are system states, not mistakes", async () => {
  const t = harness();
  t.lesson.start("lesson");
  await toStep(t, "guided.change");
  t.type('print("Hi there!")');
  await wait(STILL_MS + 50);
  assert.equal(t.view.stepId, "guided.run");
  let run = t.startRun();
  t.type('print("Hi there!!")');
  t.finish(run, t.ok("Hi there!\n"));
  assert.equal(t.view.stepId, "guided.run");
  assert.match(t.view.note, /changed while it was running/);
  run = t.startRun();
  t.finish(run, { status: "internal-error", failure: { message: "x" } });
  assert.equal(t.view.recovery.id, "system.run-failed");
  assert.match(t.view.recovery.lines[0].text, /not your code/);
  run = t.startRun();
  t.finish(run, { status: "load-failure", failure: { message: "HTTP 404" } });
  assert.equal(t.view.recovery.id, "system.load-failed");
  run = t.startRun();
  t.finish(run, { status: "timeout", failure: { message: "the sandbox stopped responding" } });
  assert.equal(t.view.recovery.id, "system.run-failed");
  run = t.startRun();
  t.finish(run, { status: "syntax", failure: { name: "SyntaxError" } });
  assert.equal(t.view.recovery.id, "fix.unknown-shape", "a Python error in code the lesson can't diagnose");
  run = t.startRun();
  t.finish(run, t.ok("Hi there!!\n"));
  assert.equal(t.view.stepId, "guided.result");
});

test("controlled: Read again changes nothing; Leave ends everything pending; learner edits are never typed over", async () => {
  const t = harness();
  t.lesson.start("lesson");
  await toStep(t, "demo.type");
  t.type("my own code");
  const before = { ...t.state };
  await t.act("read-again");
  assert.deepEqual(t.state, before);
  assert.equal(t.view.replay, true);
  const demo = t.view.actions.find((a) => a.id === "demo");
  assert.equal(demo.label, "Replace my code with the example");
  assert.match(demo.description, /undo/);
  assert.equal(t.calls.inserts.length, 0, "nothing is written until the learner presses it");
  await t.act("demo");
  assert.deepEqual(t.calls.inserts, ['print("Hello!")']);
  await toStep(t, "demo.run");
  await t.act("demo");
  const run = t.startRun();
  await t.act("leave");
  t.finish(run, t.ok("Hello!\n"));
  assert.equal(t.view, null);
  assert.equal(t.calls.spot, null);
  assert.match(t.calls.ended[0], /Your code is still in the “Say hello” tab/);
});

test("controlled: the page being hidden, a language change and another tab pause; Resume waits until it can", async () => {
  const t = harness();
  t.lesson.start("lesson");
  t.doc.visibilityState = "hidden";
  for (const l of t.doc.listeners) l();
  assert.equal(t.view.paused.canResume, true);
  assert.match(t.view.paused.text, /hidden/);
  await t.act("continue");
  assert.equal(t.view.stepId, "arrive.welcome", "nothing moves while paused");
  t.state.languageId = "javascript";
  t.emit({ type: "source", docId: "lesson", revision: 9, origin: "language", changeType: "language" });
  assert.equal(t.view.paused.canResume, false);
  await t.act("resume");
  assert.ok(t.view.paused);
  t.state.languageId = "python";
  t.state.docId = "other";
  t.emit({ type: "document", docId: "other" });
  assert.equal(t.view.paused.goToLesson, true);
  t.state.docId = "lesson";
  t.emit({ type: "document", docId: "lesson" });
  await t.act("resume");
  assert.equal(t.view.paused, null);
  t.emit({ type: "closed", docId: "lesson" });
  assert.equal(t.view, null);
  assert.match(t.calls.ended.at(-1), /tab was closed/);
});

test("controlled: the prediction's button records nothing, and Help ends with Show me", async () => {
  const t = harness();
  t.lesson.start("lesson");
  await toStep(t, "guided.change");
  await t.act("help");
  assert.equal(t.view.recovery.id, "help.ask");
  await t.act("help");
  await t.act("help");
  const showMe = t.view.actions.find((a) => a.id === "show-me");
  assert.match(showMe.description, /Hi there!.*undo/);
  await t.act("show-me");
  assert.equal(t.state.source, 'print("Hi there!")');
  assert.equal(t.view.stepId, "guided.run");
  const run = t.startRun();
  t.finish(run, t.ok("Hi there!\n"));
  await toStep(t, "predict.message");
  await t.act("demo");
  assert.equal(t.state.source, 'print("I like cats!")');
  assert.equal(t.view.actions[0].id, "ready");
  await t.act("ready");
  assert.equal(t.view.group, 2);
  const cats = t.startRun();
  t.finish(cats, t.ok("I like cats!\n"));
  assert.equal(t.view.stepId, "predict.check");
});

test("controlled: a demonstration run happens at most once; after a failure the learner retries with Run", async () => {
  const t = harness();
  t.lesson.start("lesson");
  await toStep(t, "demo.run");
  await t.act("demo");
  const run = t.startRun();
  t.finish(run, { status: "load-failure", failure: { message: "HTTP 404" } });
  assert.equal(t.view.recovery.id, "system.load-failed");
  assert.equal(t.view.actions.some((a) => a.id === "demo"), false);
  await t.act("demo");
  assert.equal(t.calls.runs, 1);
  const retry = t.startRun();
  t.finish(retry, t.ok("Hello!\n"));
  assert.equal(t.view.group, 1);
});
