// Kiddy lesson engine (ui/js/kiddy/lessonEngine.js), driven through a
// controlled host: these are not runs of the app. They check the rules the
// browser tests can't reach reliably (late, out-of-order and stale results)
// and that no control repeats a side effect. The real workspace, runtime and
// characters are covered by Tests/e2e/kiddy-chat*.spec.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { createLessonEngine } from "../../ui/js/kiddy/lessonEngine.js";
import { CONTENT } from "../../ui/js/kiddy/content.js";

const MAIN = CONTENT.lesson.steps.filter((s) => ["talk", "task", "finish"].includes(s.kind)).map((s) => s.id);

function setup({ source = "", confirm = true } = {}) {
  const calls = { inserts: [], spot: [], ended: [], confirms: 0, switched: [] };
  const state = { docId: "lesson", source, revision: 1, languageId: "python", tour: false };
  const renders = [];
  const attn = { log: [], shown: false };
  const attention = {
    set: (a) => { attn.shown = true; attn.log.push(["set", a.state, a.targets.join(","), a.tutorial?.title || null]); },
    clear: () => { attn.shown = false; attn.log.push(["clear"]); },
    showTip: () => attn.log.push(["showTip"]),
    reveal: (t) => attn.log.push(["reveal", t?.title || null]),
  };
  let engine;
  const host = {
    state: () => ({ docId: state.docId, source: state.source, revision: state.revision, languageId: state.languageId }),
    analyze: (code) => analyzeSource({ languageId: "python", source: code }),
    documentName: () => "Say hello",
    insertExample: (start, end, text) => {
      calls.inserts.push(text);
      edit(state.source.slice(0, start) + text + state.source.slice(end), "lesson-demo");
      return true;
    },
    switchTo: (id) => {
      calls.switched.push(id);
      state.docId = id;
      engine.handle({ type: "document", docId: id });
    },
    spotlight: (tokens) => calls.spot.push(tokens),
    confirm: () => {
      calls.confirms += 1;
      return confirm;
    },
    motionReduced: () => false,
    tourOpen: () => state.tour,
    ended: (reason, docId) => calls.ended.push([reason, docId]),
  };
  engine = createLessonEngine({ host, view: { render: (m) => renders.push(m) }, attention });
  function edit(text, origin = "typing") {
    state.source = text;
    state.revision += 1;
    engine.handle({ type: "source", docId: state.docId, revision: state.revision, origin, languageId: state.languageId });
  }
  let runs = 0;
  // A run of the code on screen; returns a function giving its result.
  function run(docId = state.docId) {
    const runId = ++runs;
    const revision = state.revision;
    engine.handle({ type: "run-start", docId, revision, runId, source: state.source });
    return (result) => engine.handle({ type: "run-result", docId, revision, runId, result });
  }
  const ok = (text) => ({ status: "succeeded", output: [{ stream: "stdout", text }] });
  const last = () => renders.at(-1);
  const goTo = (id) => {
    while (engine.stepId !== id) {
      const step = engine.stepId;
      if (step === "code.write") engine.act("example");
      else if (step === "run.press") run()(ok(`${state.source.match(/"(.*)"/)?.[1] ?? ""}\n`));
      else if (step === "change.task") {
        edit('print("Bwoo likes bananas!")');
        run()(ok("Bwoo likes bananas!\n"));
      } else if (step === "own.task") {
        edit('print("Moo!")');
        run()(ok("Moo!\n"));
      } else engine.act("advance");
      // Reading steps take one tap per message, then one for the next beat.
      if (engine.stepId === step && !["code.write", "run.press", "change.task", "own.task"].includes(step)) continue;
      assert.notEqual(engine.stepId, step, `stuck at ${step}`);
    }
  };
  engine.start("lesson");
  return { engine, state, calls, renders, attn, edit, run, ok, last, goTo };
}

const texts = (m) => m.thread.map((l) => [l.name, l.parts.map((p) => p.output ?? p.text).join("")]);

test("the lesson starts with the owner's first message alone, conversation attention and a tap cue", () => {
  const { engine, last, attn } = setup();
  assert.equal(engine.stepId, "open.snake");
  const m = last();
  assert.equal(m.active, true);
  assert.deepEqual(texts(m), [["Ms. Bloo", "Python? Is that a snake?"]]);
  assert.deepEqual(m.cue, { kind: "tap", text: "Tap here to continue" });
  assert.deepEqual(attn.log.at(-1), ["set", "conversation", "", null]);
});

test("each tap reveals exactly one message, in order, and earlier messages stay in the thread", () => {
  const { engine, last } = setup();
  engine.act("advance");
  assert.deepEqual(texts(last()), [["Ms. Bloo", "Python? Is that a snake?"], ["Mr. Bwoo", "This Python is a language. We use it to give the computer instructions!"]]);
  assert.equal(engine.stepId, "open.snake");
  engine.act("advance");
  assert.equal(engine.stepId, "open.why");
  assert.equal(last().thread.length, 3);
  assert.equal(last().thread[2].parts[0].text, "Why does the computer need instructions?");
  // Every message has a stable, unique key.
  engine.act("advance");
  const keys = last().thread.map((m) => m.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(last().thread.map((m) => m.id), ["open.snake.1", "open.snake.2", "open.why.1", "open.why.2"]);
});

test("Replay shows the current beat again from its first message, without copies, edits or movement", () => {
  const { engine, calls, last, attn, goTo } = setup();
  goTo("editor.where");
  engine.act("advance");
  const before = last().thread.map((m) => m.id);
  const inserts = calls.inserts.length;
  for (let i = 0; i < 3; i += 1) engine.act("replay");
  assert.equal(engine.stepId, "editor.where");
  // The beat's second message is gone again, and nothing is duplicated.
  assert.deepEqual(last().thread.map((m) => m.id), before.slice(0, -1));
  assert.equal(last().beat.shown, 1);
  engine.act("advance");
  assert.deepEqual(last().thread.map((m) => m.id), before);
  assert.equal(calls.inserts.length, inserts);
  assert.equal(attn.log.at(-1)[0], "showTip");
});

test("taps never complete a task: the cue becomes the instruction and the lesson waits for the real action", () => {
  const { engine, goTo, last, run, ok } = setup();
  goTo("run.press");
  for (let i = 0; i < 10; i += 1) engine.act("advance");
  assert.equal(engine.stepId, "run.press");
  assert.equal(last().cue.kind, "task");
  assert.match(last().cue.text, /Press Run/);
  run()(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.output");
  // A task's instruction appears only after its messages; the real action
  // still counts if it comes sooner.
  const t = setup();
  t.goTo("change.task");
  assert.equal(t.last().cue.kind, "tap");
  t.edit('print("Moo!")');
  t.run()(t.ok("Moo!\n"));
  assert.equal(t.engine.stepId, "change.result");
});

test("Write it for me writes the example once, as one edit, and the lesson moves on; typing it works too", () => {
  const { engine, calls, goTo, edit } = setup();
  goTo("code.write");
  engine.act("example");
  engine.act("example");
  assert.deepEqual(calls.inserts, ['print("Hello!")']);
  assert.equal(engine.stepId, "code.print");
  // Pause and Read again later never write it again.
  engine.act("pause");
  engine.act("resume");
  engine.act("replay");
  assert.deepEqual(calls.inserts, ['print("Hello!")']);

  const typed = setup();
  typed.goTo("code.write");
  for (const partial of ["p", "print(", 'print("Hi', 'print("Hi there!"']) {
    typed.edit(partial);
    assert.equal(typed.engine.stepId, "code.write", partial);
  }
  typed.edit('print("Hi there!")');
  assert.equal(typed.engine.stepId, "code.print");
  assert.deepEqual(typed.calls.inserts, []);
  void edit;
});

test("the example never silently replaces the learner's code: Cancel keeps it", () => {
  const { engine, calls, goTo, edit, state } = setup({ confirm: false });
  goTo("code.write");
  edit("prin");
  engine.act("example");
  assert.equal(calls.confirms, 1);
  assert.deepEqual(calls.inserts, []);
  assert.equal(state.source, "prin");
  assert.equal(engine.stepId, "code.write");
});

test("only a successful run of the lesson's document, of the code on screen, completes a Run step", () => {
  const { engine, goTo, run, ok, edit, last } = setup();
  goTo("run.press");
  // Another document's run, and an unrelated run id, are ignored.
  run("other")(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.press");
  const late = run();
  const current = run();
  late(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.press", "a superseded run's result does not count");
  // The code changed while it ran: the result describes older code.
  edit('print("Hello!") ');
  current(ok("Hello!\n"));
  assert.equal(engine.stepId, "system.changed");
  // Run again, of the code on screen.
  run()(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.output");
  assert.deepEqual(last().thread.at(-1).parts.map((p) => p.output ?? p.text), ["Look at Output, under your code. Python printed: ", "Hello!"]);
});

test("Pause stops pending progression: a run finishing while paused doesn't move the lesson; Resume restores attention", () => {
  const { engine, goTo, run, ok, attn, last } = setup();
  goTo("run.press");
  const finish = run();
  engine.act("pause");
  assert.equal(attn.shown, false, "the attention layer is removed");
  assert.equal(last().paused.reason, "learner");
  assert.equal(last().still, true);
  finish(ok("Hello!\n"));
  engine.act("advance");
  assert.equal(engine.stepId, "run.press");
  // A run started while paused doesn't count either.
  run()(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.press");
  engine.act("resume");
  assert.equal(attn.shown, true);
  assert.deepEqual(attn.log.at(-1), ["set", "feature", "runButton", "Run"]);
  run()(ok("Hello!\n"));
  assert.equal(engine.stepId, "run.output");
});

test("Python errors get the lesson's specific help; system failures are never the learner's mistake", () => {
  const cases = [
    ['print("Hello!)', { status: "syntax" }, "fix.no-end-quote"],
    ['print("Hello!"', { status: "syntax" }, "fix.no-close-paren"],
    ["print(Hello!)", { status: "syntax" }, "fix.no-quotes"],
    ["print(“Hello!”)", { status: "syntax" }, "fix.curly-quotes"],
    ['print "Hello!"', { status: "syntax" }, "fix.no-parens"],
    ['Print("Hello!")', { status: "runtime" }, "fix.capital-print"],
    ['print("Hello!"))', { status: "syntax" }, "fix.unknown-shape"],
    ['name = "Sam"\nprint(name)', { status: "succeeded", output: [{ stream: "stdout", text: "Sam\n" }] }, "fix.outside-scope"],
    ['print("Hello!")', { status: "load-failure" }, "system.load-failed"],
    ['print("Hello!")', { status: "internal-error" }, "system.run-failed"],
    ['print("Hello!")', { status: "cancelled" }, "system.stopped"],
    ['print("Hello!")', { status: "not-run" }, "system.busy"],
  ];
  for (const [code, result, expected] of cases) {
    const { engine, goTo, edit, run } = setup();
    goTo("run.press");
    edit(code);
    run()(result);
    assert.equal(engine.stepId, expected, code);
    // The task still waits; nothing was rewritten.
    assert.equal(engine.active, true);
  }
});

test("the change task accepts any new message, not one exact sentence, and says when Output didn't change", () => {
  for (const message of ["Bwoo likes bananas!", "Woof woof!", "It's my turn!", "Bloo said “hi”"]) {
    const { engine, goTo, edit, run, ok, last } = setup();
    goTo("change.task");
    run()(ok("Hello!\n"));
    assert.equal(engine.stepId, "fix.same-output");
    edit(`print("${message}")`);
    run()(ok(`${message}\n`));
    assert.equal(engine.stepId, "change.result", message);
    assert.equal(last().thread.at(-1).parts[1].output, message);
  }
});

test("Help shows the task's help without moving on; the instruction stays in Chat", () => {
  const { engine, goTo, last } = setup();
  goTo("own.task");
  engine.act("help");
  assert.equal(engine.stepId, "own.task.help");
  assert.match(last().task, /Make Python say something new/);
  engine.act("advance");
  assert.equal(engine.stepId, "own.task.help");
});

test("finishing, exiting, leaving the workspace, leaving Kid mode and closing the tab end the lesson and clear attention", () => {
  for (const [how, reason] of [
    // Finishing is a tap after the recap's last message.
    [(t) => { t.goTo("close.recap"); for (let i = 0; i < 3 && t.engine.active; i += 1) t.engine.act("advance"); }, "finished"],
    [(t) => t.engine.act("exit"), "exit"],
    [(t) => t.engine.handle({ type: "view", view: "help" }), "navigated"],
    [(t) => t.engine.handle({ type: "mode", kiddy: false }), "mode"],
    [(t) => t.engine.handle({ type: "closed", docId: "lesson" }), "closed"],
  ]) {
    const t = setup();
    t.goTo("run.press");
    how(t);
    assert.equal(t.engine.active, false, reason);
    assert.deepEqual(t.calls.ended.at(-1), [reason, "lesson"]);
    assert.deepEqual(t.last(), { active: false });
    assert.equal(t.attn.shown, false);
    assert.deepEqual(t.calls.spot.at(-1), []);
  }
});

test("another tab, a hidden page and a language change pause; Resume needs the lesson's tab and Python", () => {
  const t = setup();
  t.goTo("code.print");
  t.state.docId = "other";
  t.engine.handle({ type: "document", docId: "other" });
  assert.equal(t.engine.paused, "document");
  t.engine.act("resume");
  assert.deepEqual(t.calls.switched, ["lesson"]);
  assert.equal(t.engine.paused, null);

  t.engine.handle({ type: "hidden" });
  assert.equal(t.engine.paused, "hidden");
  t.engine.act("advance");
  assert.equal(t.engine.stepId, "code.print");
  t.engine.act("resume");

  t.state.languageId = "javascript";
  t.edit('print("Hello!")');
  assert.equal(t.engine.paused, "language");
  assert.equal(t.last().paused.canResume, false);
  t.engine.act("resume");
  assert.equal(t.engine.paused, "language");
  t.state.languageId = "python";
  t.edit('print("Hello!")');
  assert.equal(t.last().paused.canResume, true);
  t.engine.act("resume");
  assert.equal(t.engine.paused, null);
});

test("the main path is the content's, and the characters settle while the learner works", () => {
  const t = setup();
  const seen = [t.engine.stepId];
  const stills = {};
  while (t.engine.stepId !== "close.recap") {
    t.goTo(MAIN[MAIN.indexOf(t.engine.stepId) + 1]);
    seen.push(t.engine.stepId);
    stills[t.engine.stepId] = t.last().still;
  }
  assert.deepEqual(seen, MAIN);
  assert.equal(stills["own.task"], true);
  assert.equal(stills["change.task"], true);
  assert.equal(stills["code.print"], false);
});
