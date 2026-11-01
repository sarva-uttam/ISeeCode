// Kiddy K3: the guided "Make your code say hello" lesson in the real
// workspace. It reads the lesson from the reviewed source
// (kid-mode/lessons/say-hello/lesson.en.json, through content.js) and moves
// only on the learner's Continue or on real workspace events: a source
// change in the lesson's document, the Walkthrough being built, a run's
// result. It never draws output, never parses code itself (the existing
// analysis and kiddy/explanations.js) and owns no runner: a demonstration
// presses the workspace's own Explain or Run (host.explain, host.run).
//
// Learner-paced: a caption group stays until the learner presses Continue
// or does what it asks. There is no reading timer. Continue moves through
// the dialogue; it is not an answer and proves nothing.
//
// Ownership: every pending thing (a demonstration run, the still-editor
// check, the loading notice) carries the session's token. Pause, Leave,
// every step change and every new session take a new token, so a late
// callback from before is dropped instead of moving the lesson.
//
// Memory only: the lesson's place, its prediction button and the help used
// are never stored. Its code lives in an ordinary document.

import { LESSON } from "./content.js";
import { classifyLessonSource, explanationFor, lessonMessage, lessonShaped, plain } from "./explanations.js";

const step = (id) => LESSON.steps.find((s) => s.id === id);
const code = (id) => LESSON.sources.find((s) => s.id === id).code;
const HELLO = code("hello");
const CATS = code("cats");
// The main path, in order. Phase F's steps play only on their condition.
const MAIN = ["arrive.welcome", "arrive.editor-output", "arrive.explain-panel", "arrive.lesson-controls", "demo.type", "demo.print", "demo.message", "demo.brackets", "demo.explain", "demo.run", "demo.connect", "guided.change", "guided.run", "guided.result", "predict.message", "predict.check", "predict.explain", "predict.explain-check", "own.task", "own.result", "finish.recap", "finish.next"];
// The editor has been still this long before the lesson looks at the code.
export const STILL_MS = 2000;
// A runtime still getting ready after this long: say so, once per run.
const LOADING_MS = 1500;
const LEARNER = new Set(["typing", "paste", "keyboard"]);
const DEMO_LABELS = { "demo.type": "Watch me write it", "demo.explain": "Watch me press Explain", "demo.run": "Watch me press Run", "predict.message": "Watch me change it" };
const REGION_NAMES = { editor: "the editor", output: "Output", learningPanel: "Understand your code", runButton: "Run", explainButton: "Explain", lessonStrip: "the lesson buttons" };
// Steps whose tasks accept the learner's own run, and the ones that watch edits.
const RUN_TASKS = new Set(["guided.change", "guided.run", "predict.message", "own.task", "own.result"]);
const RESULT_TEXT = step("guided.result").lines;

// The lesson's caption groups for a step: lines up to and including one
// with "then" form a group that waits for that; the last group waits for
// the step's own action.
export function groupsOf(s) {
  const groups = [];
  let lines = [];
  for (const line of s.lines) {
    lines.push(line);
    if (line.then) {
      groups.push({ lines, gate: line.then });
      lines = [];
    }
  }
  const end = { "learner:edit": "edit", "learner:run": "run", "learner:explain": "explain", choice: "choice" }[s.action] || "continue";
  if (lines.length || !groups.length) groups.push({ lines, gate: end });
  else groups[groups.length - 1] = { ...groups[groups.length - 1], gate: groups[groups.length - 1].gate, after: end };
  return groups;
}

const inner = (message) => message.slice(1, -1);

export function createLessonController({ host, strip }) {
  let s = null; // the session, or null
  let stillTimer = null;
  let loadingTimer = null;

  const active = () => Boolean(s);
  const current = () => step(s.stepId);
  const groups = () => groupsOf(current());
  const analysis = () => host.analyze(host.state().source);
  const onLessonDoc = () => s && host.state().docId === s.docId;
  const context = () => ({ inLesson: true, lessonExpectsString: true });

  function clearTimers() {
    clearTimeout(stillTimer);
    clearTimeout(loadingTimer);
    stillTimer = null;
    loadingTimer = null;
  }

  // A new token: anything started under the old one is now ignored.
  function bump() {
    clearTimers();
    s.token += 1;
    s.watchRun = null;
  }

  function enter(stepId, { group = 0, then = null } = {}) {
    bump();
    s.stepId = stepId;
    s.group = group;
    s.recovery = null;
    s.help = 0;
    s.note = null;
    s.extra = null;
    s.then = then;
    s.demoRunMissed = false;
    s.demoPressed = false;
    s.waitingDemoRun = false;
    if (stepId === "own.task") s.taskStart = host.state().source;
    render();
  }

  function next() {
    if (s.then) return enter(s.then);
    const at = MAIN.indexOf(s.stepId);
    enter(MAIN[at + 1]);
  }

  // The gate the current group waits for.
  const gate = () => groups()[s.group].gate;
  const lastGroup = () => s.group === groups().length - 1;

  function forward() {
    if (!lastGroup()) {
      s.group += 1;
      s.note = null;
      bump();
      render();
      return;
    }
    next();
  }

  // --- Demonstrations: one atomic, undoable edit (origin lesson-demo), or a
  // press of the real Explain or Run. Each happens once, on a press. -------

  function replaceAll(text) {
    return host.insertDemo(0, host.state().source.length, text);
  }

  // Replaces the message of a lesson-shaped single print, or else all of
  // the code, with the given program's message.
  function replaceMessage(program) {
    const a = analysis();
    const message = a.results.length === 1 ? lessonMessage(a.results[0]) : null;
    if (!message) return replaceAll(program);
    const token = a.tokens.find((t) => t.type === "string" && t.text === message);
    const wanted = program.slice(program.indexOf("("), program.lastIndexOf(")")).slice(1);
    return host.insertDemo(token.start, token.end, wanted);
  }

  const showsExample = () => host.state().source === code(current().source);
  const needsExample = () => current().phase === "B" && current().source && !showsExample() && s.stepId !== "demo.type";

  async function demo() {
    const id = s.stepId;
    if (id === "demo.type") {
      if (!host.state().source) host.insertDemo(0, 0, HELLO);
      else replaceAll(HELLO);
      s.lastGood = HELLO;
      return forward();
    }
    if (id === "demo.explain") {
      if (!showsExample()) return;
      const hadOutput = host.outputShowsResult();
      host.explain();
      if (hadOutput) s.extra = step("demo.explain-had-output").lines;
      return forward();
    }
    if (id === "demo.run") {
      if (!showsExample() || host.workspaceRunning()) return;
      const token = s.token;
      s.watchRun = { purpose: "demo", token, runId: null };
      s.waitingDemoRun = true;
      render();
      const started = await host.run();
      if (s && s.token === token && !started) {
        s.watchRun = null;
        s.waitingDemoRun = false;
        render();
      }
      return;
    }
    if (id === "predict.message") {
      replaceMessage(CATS);
      return forward();
    }
  }

  // --- Help: one rung per press; the last offers Show me ------------------------

  const isTask = () => ["edit", "run"].includes(gate()) || (s.stepId === "predict.message" && s.group > 0);

  function showMeEffect() {
    const target = s.stepId === "own.task" || s.stepId === "own.result" ? "Woof woof!" : "Hi there!";
    const a = analysis();
    if (s.recovery?.id === "fix.empty") return null;
    const shaped = lessonShaped(a) && a.results.length === 1;
    const message = shaped ? inner(lessonMessage(a.results[0])) : null;
    const changed = shaped && (s.stepId === "own.task" ? host.state().source !== s.taskStart : message !== "Hello!");
    if (gate() === "run" && shaped && (changed || s.stepId === "predict.message")) {
      return { kind: "run", description: "Show me presses Run for you. Your code stays as it is." };
    }
    return { kind: "edit", text: `print("${target}")`, description: shaped ? `Show me changes the message in your code to "${target}". You can undo it with Ctrl+Z.` : `Show me replaces the code in this tab with print("${target}"). You can undo it with Ctrl+Z.` };
  }

  async function showMe() {
    const effect = showMeEffect();
    if (!effect) return;
    s.showMeDone = true;
    if (effect.kind === "run") {
      s.recovery = null;
      render();
      await host.run();
      return;
    }
    const a = analysis();
    if (lessonShaped(a) && a.results.length === 1) replaceMessage(effect.text);
    else replaceAll(effect.text);
    s.recovery = null;
    render();
  }

  // --- Events ---------------------------------------------------------------------

  function onSource(event) {
    if (!s || event.docId !== s.docId) return;
    if (event.changeType === "language" || event.changeType === "load") {
      if (host.state().languageId !== LESSON.languageId) return pause("language");
    }
    // Paused: only whether Resume can be pressed may have changed.
    if (s.paused) return render();
    if (!LEARNER.has(event.origin) && event.origin !== "lesson-demo") return;
    // The learner is typing: nothing moves or speaks over them. The code is
    // looked at once the editor has been still.
    clearTimeout(stillTimer);
    const token = s.token;
    if (LEARNER.has(event.origin)) {
      s.note = null;
      stillTimer = setTimeout(() => s && s.token === token && !s.paused && settle(), STILL_MS);
    } else {
      settle({ quiet: true });
    }
    render();
  }

  // The editor has been still: recompute guidance from the current code.
  function settle({ quiet = false } = {}) {
    if (!s || s.paused || !onLessonDoc()) return;
    const a = analysis();
    const problem = classifyLessonSource(a);
    if (!problem && lessonShaped(a)) s.lastGood = host.state().source;
    if (!RUN_TASKS.has(s.stepId) || (s.stepId === "predict.message" && s.group === 0)) return render();
    if (problem && !quiet) {
      if (s.recovery?.id !== problem) s.recovery = { id: problem };
      return render();
    }
    if (!problem && s.recovery && s.recovery.id.startsWith("fix.")) s.recovery = null;
    // A new message in guided practice: on to "press Run".
    if (!problem && s.stepId === "guided.change" && a.results.length === 1 && inner(lessonMessage(a.results[0])) !== "Hello!") return enter("guided.run");
    render();
  }

  function acceptsRuns() {
    if (s.paused) return false;
    if (s.watchRun?.purpose === "demo") return true;
    if (s.stepId === "demo.run" && s.demoRunMissed) return true;
    if (s.recovery?.id?.startsWith("system.")) return true;
    if (s.stepId === "predict.message") return s.group > 0;
    return RUN_TASKS.has(s.stepId);
  }

  function onRunStart(event) {
    if (!s || event.docId !== s.docId || !acceptsRuns()) return;
    s.watchRun = { purpose: s.watchRun?.purpose || "learner", token: s.token, runId: event.runId, revision: event.revision };
  }

  function onRunState(event) {
    if (!s || !s.watchRun || s.watchRun.runId !== event.runId || s.paused) return;
    if (!["loading", "starting", "preparing"].includes(event.state) || loadingTimer || s.watchRun.loadingShown) return;
    const token = s.token;
    const watch = s.watchRun;
    loadingTimer = setTimeout(() => {
      loadingTimer = null;
      if (!s || s.token !== token || s.watchRun !== watch) return;
      watch.loadingShown = true;
      s.recovery = { id: "system.loading" };
      render();
    }, LOADING_MS);
  }

  function onRunResult(event) {
    if (!s || event.docId !== s.docId) return;
    const watch = s.watchRun;
    // Not this lesson's run, a run from before Pause or a step change, or
    // one the lesson didn't wait for: shown in Output as usual, ignored here.
    if (!watch || watch.runId !== event.runId || watch.token !== s.token || s.paused) return;
    clearTimeout(loadingTimer);
    loadingTimer = null;
    s.watchRun = null;
    s.waitingDemoRun = false;
    if (s.recovery?.id === "system.loading") s.recovery = null;
    const result = event.result;
    const state = host.state();
    if (event.revision !== state.revision) {
      s.note = "Your code changed while it was running, so this result is about the code from before. Press Run again to run the new code.";
      if (s.stepId === "demo.run") s.demoRunMissed = true;
      return render();
    }
    const status = result.status;
    // The demonstration has had its one press: from here the learner
    // retries with the real Run, as the system lines say.
    if (s.stepId === "demo.run" && status !== "succeeded") s.demoRunMissed = true;
    if (status === "load-failure") return recover("system.load-failed");
    if (status === "internal-error" || status === "sandbox-violation" || (status === "timeout" && result.failure?.message === "the sandbox stopped responding")) return recover("system.run-failed");
    if (status === "not-run") return recover("system.busy");
    if (status === "cancelled") {
      s.note = "The run was stopped. Press Run when you are ready.";
      return render();
    }
    if (status !== "succeeded") return recover(classifyLessonSource(analysis()) || "fix.unknown-shape");
    succeeded(result.output.filter((o) => o.stream === "stdout").map((o) => o.text).join(""));
  }

  function recover(id) {
    s.recovery = { id };
    s.note = null;
    render();
  }

  // A real, current, successful run: what it means for this step.
  function succeeded(output) {
    const a = analysis();
    const source = host.state().source;
    s.recovery = null;
    s.note = null;
    if (s.stepId === "demo.run") {
      if (source === HELLO && output === "Hello!\n") return forward();
      s.note = "Output shows something different from the lesson's example. Look at Output to see exactly what it wrote.";
      return render();
    }
    const single = a.results.length === 1 ? lessonMessage(a.results[0]) : null;
    if (["guided.change", "guided.run"].includes(s.stepId)) {
      if (!lessonShaped(a)) return enter("guided.result-other", { then: "predict.message" });
      if (single && inner(single) === "Hello!" && output === "Hello!\n") return recover("fix.same-output");
      if (single && output === `${inner(single)}\n`) return enter("guided.result");
      return enter("guided.result-other", { then: "predict.message" });
    }
    if (s.stepId === "predict.message") {
      if (source === CATS && output === "I like cats!\n") return enter("predict.check");
      return enter("guided.result-other", { then: "predict.explain" });
    }
    if (s.stepId === "own.task") {
      if (lessonShaped(a) && source === s.taskStart) {
        s.note = "This is the same code as before. Change the words to the sound your animal makes, then press Run.";
        return render();
      }
      if (lessonShaped(a)) return enter("own.result");
      return enter("guided.result-other", { then: "own.result" });
    }
    render();
  }

  function onExplain(event) {
    if (!s || s.paused || event.docId !== s.docId) return;
    if (s.stepId === "predict.explain") enter("predict.explain-check");
  }

  // --- Lifecycle ----------------------------------------------------------------

  function pause(reason) {
    if (!s || s.paused === reason) return;
    // A stronger reason replaces a weaker one; any keeps the lesson paused.
    s.paused = reason;
    bump();
    s.waitingDemoRun = false;
    if (s.stepId === "demo.run" && s.group === 0 && s.demoPressed) s.demoRunMissed = true;
    render();
  }

  // Why Resume can't be pressed yet, or "".
  function blocked() {
    if (!host.documentExists(s.docId)) return "closed";
    if (!host.kiddy()) return "mode";
    if (host.view() !== "workspace") return "page";
    if (host.state().docId !== s.docId) return "document";
    if (host.state().languageId !== LESSON.languageId) return "language";
    if (host.tourOpen()) return "tour";
    return "";
  }

  function resume() {
    if (!s || !s.paused || blocked()) return;
    s.paused = null;
    bump();
    if (s.stepId === "demo.run" && s.group === 0 && s.demoPressed) s.demoRunMissed = true;
    render();
    settle({ quiet: true });
  }

  function end(message) {
    if (!s) return;
    clearTimers();
    s = null;
    host.spotlight(null);
    strip.hide();
    host.ended(message);
  }

  function start(docId) {
    if (s) end(null);
    s = { token: 0, docId, stepId: MAIN[0], group: 0, paused: null, recovery: null, help: 0, note: null, extra: null, then: null, watchRun: null, lastGood: null, taskStart: "", demoRunMissed: false };
    enter(MAIN[0]);
  }

  // --- Actions from the strip ---------------------------------------------------------

  async function act(id) {
    if (!s) return;
    if (id === "leave") return end("You left the lesson. Your code is still in the “" + host.documentName(s.docId) + "” tab.");
    if (id === "pause") return pause("learner");
    if (id === "resume") return resume();
    if (id === "go-to-lesson") return host.switchTo(s.docId);
    if (id === "read-again") return render({ replay: true });
    if (s.paused) return;
    // Only what the strip offers now: a late or repeated press does nothing.
    if (!["help"].includes(id) && !actions().some((a) => a.id === id)) return;
    if (id === "continue") return forward();
    if (id === "demo") {
      if (s.stepId === "demo.run") s.demoPressed = true;
      return demo();
    }
    if (id === "ready") return forward();
    if (id === "example-back") {
      replaceAll(code(current().source));
      return render();
    }
    if (id === "bring-back") {
      replaceAll(s.lastGood || HELLO);
      s.recovery = null;
      return render();
    }
    if (id === "help") {
      s.help = Math.min(s.help + 1, isTask() ? 3 : 1);
      return render();
    }
    if (id === "show-me") return showMe();
    if (id === "keep-coding") return end("The lesson is finished. Your code is still in the “" + host.documentName(s.docId) + "” tab. Keep coding!");
    if (id === "start-again") {
      const source = host.state().source;
      if (source.trim() && !host.confirm(`Start the lesson again from the beginning? This replaces the code in “${host.documentName(s.docId)}” with an empty editor. You can undo it with Ctrl+Z.`)) return;
      if (source) replaceAll("");
      s.lastGood = null;
      return enter(MAIN[0]);
    }
  }

  // --- What the strip shows ---------------------------------------------------------------

  const caption = (line) => ({ role: line.role, text: line.caption });

  function spotlightFor() {
    const st = current();
    const recovery = s.recovery ? step(s.recovery.id) : null;
    const h = (recovery && recovery.highlight) || st.highlight;
    if (!h) return { spot: null, cue: null };
    const done = (st.id === "demo.run" || st.id === "demo.explain") && s.group > 0;
    if (h.kind === "region") {
      const region = done && h.then ? h.then : h.region;
      const cue = h.then && !done ? `Look at: ${REGION_NAMES[h.region]}, then ${REGION_NAMES[h.then]}.` : `Look at: ${REGION_NAMES[region]}.`;
      return { spot: { region }, cue };
    }
    const a = analysis();
    for (let i = 0; i < a.results.length; i += 1) {
      const parts = a.results[i].parts.filter((p) => p.label === h.label);
      const part = parts.find((p) => h.text === undefined || p.text === h.text) || (recovery ? parts[0] : null) || (st.source ? null : parts[0]);
      if (!part) continue;
      const tokens = part.tokens;
      const then = h.then ? `, then ${REGION_NAMES[h.then]}` : "";
      const cue = h.kind === "part-inner" && /^["']/.test(part.text) ? `Look at: the words between the quote marks (${part.text.slice(1, -1)})${then}.` : `Look at: ${part.text} (${part.label})${then}.`;
      return { spot: { tokens }, cue };
    }
    return { spot: null, cue: null };
  }

  function actions() {
    const list = [];
    if (s.paused) return list;
    const g = gate();
    if (needsExample()) {
      list.push({ id: "example-back", label: "Put the example back", description: `Your code is different from the lesson's example now. This replaces the code in this tab with ${code(current().source)}. You can undo it with Ctrl+Z.` });
      if (g === "demo" && (s.stepId === "demo.explain" || s.stepId === "demo.run")) return list;
    }
    if (s.recovery?.id === "fix.empty") list.push({ id: "bring-back", label: "Bring back my code", primary: true, description: `This writes ${s.lastGood || HELLO} in the editor. You can undo it with Ctrl+Z.` });
    if (g === "demo" && !(s.stepId === "demo.run" && s.waitingDemoRun) && !(s.stepId === "demo.run" && s.demoRunMissed)) {
      const replacing = s.stepId === "demo.type" && host.state().source;
      list.push({ id: "demo", label: replacing ? "Replace my code with the example" : DEMO_LABELS[s.stepId], primary: true, description: replacing ? `This tab already has code. Pressing this replaces it with ${HELLO}. You can undo it with Ctrl+Z.` : s.stepId === "predict.message" ? `This changes the message in your code to "I like cats!". You can undo it with Ctrl+Z.` : null });
    }
    if (g === "ready") list.push({ id: "ready", label: "I have my idea", primary: true, description: "Nothing is recorded. Press it when you have thought about it." });
    if (g === "continue") list.push({ id: "continue", label: "Continue", primary: true });
    if (g === "choice") {
      list.push({ id: "keep-coding", label: "Keep coding", primary: true }, { id: "start-again", label: "Start again" });
    }
    if (s.help === 3 && isTask() && !s.recovery?.id?.startsWith("system.")) {
      const effect = showMeEffect();
      if (effect) list.push({ id: "show-me", label: "Show me", description: effect.description });
    }
    return list;
  }

  const PAUSED = {
    learner: "Paused. Nothing in the lesson moves on until you press Resume.",
    hidden: "Paused because the page was hidden. Press Resume to go on.",
    page: "Paused because you left the workspace. Come back to it, then press Resume.",
    mode: "Paused because Normal mode was chosen. Choose Kid again to go on.",
    document: "Paused because another tab is open. Go back to the lesson's tab, then press Resume.",
    language: "This lesson is for Python. Switch this tab back to Python, or leave the lesson.",
    tour: "Paused while the workspace tutorial was open. Press Resume to go on.",
  };

  function render({ replay = false } = {}) {
    if (!s) return;
    const st = current();
    const group = groups()[s.group];
    let lines = group.lines.map(caption);
    // demo.explain over an earlier result: the truthful variant of its line.
    if (s.extra) lines = s.extra.map(caption);
    if (s.stepId === "guided.result-other") lines = [...lines, caption(RESULT_TEXT[RESULT_TEXT.length - 1])];
    // Phase B's demonstration lines describe the example: until it is back,
    // the lines after a demonstration aren't shown over different code.
    let recovery = null;
    if (s.recovery) {
      const r = step(s.recovery.id);
      recovery = { id: r.id, kind: r.id.split(".")[0], lines: r.lines.filter((l, i) => !(r.id === "help.show-me" && i > 0)).map(caption) };
    } else if (s.help) {
      const help = step("help.ask").lines.map(caption);
      const teacher = group.lines.filter((l) => l.role === "teacher").slice(-1).map(caption);
      recovery = { id: "help.ask", kind: "help", lines: [...help, ...teacher] };
      const { cue: look } = onLessonDoc() ? spotlightFor() : { cue: null };
      if (s.help >= 2 && look) recovery.lines.push({ role: "cue", text: look });
      if (s.help === 3 && isTask()) recovery.lines.push(caption(step("help.show-me").lines[0]));
    }
    const { spot, cue: look } = s.paused || !onLessonDoc() ? { spot: null, cue: null } : spotlightFor();
    // From Help's second rung the cue is part of the clue, not repeated.
    const cue = recovery?.id === "help.ask" && s.help >= 2 ? null : look;
    host.spotlight(spot && host.kiddy() ? spot : null);
    let explanation = null;
    const explanationId = (s.recovery && step(s.recovery.id).explanation) || st.explanation;
    if (!s.paused && onLessonDoc() && explanationId && !(st.source && !showsExample() && st.phase === "B")) {
      const found = explanationFor(explanationId, analysis(), context());
      if (found) explanation = { id: found.id, text: plain(found.parts), parts: found.parts };
    }
    const reason = s.paused || null;
    const blockedBy = reason ? blocked() : "";
    strip.render({
      title: `Lesson: ${LESSON.title}`,
      stepId: s.stepId,
      group: s.group,
      goal: st.objective,
      captions: lines,
      captionKey: `${s.stepId}:${s.group}:${s.extra ? 1 : 0}`,
      recovery,
      cue,
      explanation,
      note: s.note || (s.waitingDemoRun ? "Running the example…" : null) || (s.stepId === "demo.run" && s.demoRunMissed && !s.recovery ? "Press Run to run the example." : null),
      actions: actions(),
      paused: reason ? { text: PAUSED[reason] || PAUSED.learner, canResume: !blockedBy, goToLesson: blockedBy === "document" } : null,
      helpAvailable: !reason,
      replay,
      visible: host.kiddy() && host.view() === "workspace",
    });
  }

  host.subscribe((event) => {
    if (!s) return;
    switch (event.type) {
      case "source": return onSource(event);
      case "document": if (event.docId !== s.docId) pause("document"); else render(); return;
      case "closed": if (event.docId === s.docId) end("The lesson ended because its tab was closed."); return;
      case "run-start": return onRunStart(event);
      case "run-state": return onRunState(event);
      case "run-result": return onRunResult(event);
      case "explain": return onExplain(event);
      case "view": if (event.view !== "workspace") pause("page"); else render(); return;
      case "mode": if (!event.kiddy) pause("mode"); else render(); return;
      case "tour": return pause("tour");
      case "tour-closed": return render();
      default: return undefined;
    }
  });
  // A hidden page pauses; coming back needs Resume (no autoplay).
  const doc = host.document || globalThis.document;
  doc?.addEventListener("visibilitychange", () => {
    if (doc.visibilityState === "hidden") pause("hidden");
  });

  return {
    start,
    act,
    get active() {
      return active();
    },
    get docId() {
      return s ? s.docId : null;
    },
    // For the panel's Kiddy wording: the lesson expects a string message.
    lessonContext(docId) {
      return s && docId === s.docId ? context() : null;
    },
    refresh: () => render(),
  };
}
