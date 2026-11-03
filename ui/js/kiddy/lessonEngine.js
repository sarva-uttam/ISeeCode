// Kiddy Mode: plays one guided lesson (content.js, generated from
// kid-mode/lessons/) in the real workspace. It decides what Chat shows and
// where attention goes; it never draws output, never runs code itself and
// never parses code. It hears the workspace's own events (app.js
// emitLesson): source changes, documents, runs and their results, each with
// the document, revision and run they belong to, and acts only on those that
// belong to the lesson's document and the step waiting for them.
//
// Its state lives in page memory only. No progress, answer or timing is
// stored, and nothing is sent anywhere.

import { CONTENT } from "./content.js";
import { classifyLessonSource, lessonShaped, firstMessage } from "./lessonShape.js";

const LOADING = new Set(["loading", "starting", "preparing"]);
// Run results that are not the learner's mistake.
const SYSTEM = { "load-failure": "system.load-failed", "internal-error": "system.run-failed", "sandbox-violation": "system.run-failed", cancelled: "system.stopped", "not-run": "system.busy" };
export const PAUSED = {
  learner: "Paused. Look around as much as you like: your code and Output stay as they are. Press Resume when you're ready.",
  document: "Paused: another tab is open. Resume goes back to the lesson's tab.",
  hidden: "Paused while this page was hidden. Press Resume when you're ready.",
  language: "Paused: this tab is no longer Python. Choose Python for it again to go on, or exit the lesson.",
  tour: "Paused while the workspace tutorial is open.",
};

const stdout = (result) => (result.output || []).filter((o) => o.stream === "stdout").map((o) => o.text).join("");

export function createLessonEngine({ host, view, attention, content = CONTENT }) {
  const lesson = content.lesson;
  const byId = new Map(lesson.steps.map((s) => [s.id, s]));
  const main = lesson.steps.filter((s) => ["talk", "task", "finish"].includes(s.kind));
  const cast = (speaker) => content.cast[lesson.cast[speaker]];
  // One session per start; every callback checks it is still current.
  let s = null;

  const step = () => main[s.index];
  const beat = () => s.interject || beatOf(step());

  function beatOf(st) {
    return { id: st.id, kind: st.kind, lines: st.lines, attention: st.attention, focus: st.focus, tutorial: st.tutorial, spotlight: st.spotlight };
  }

  // A caption's {output} is the real program output the step is about.
  function fill(caption) {
    if (!caption.includes("{output}")) return [{ text: caption }];
    const out = s.output.replace(/\n$/, "");
    return caption.split("{output}").flatMap((piece, i) => (i ? [{ output: out === "" ? "(an empty line)" : out }, { text: piece }] : [{ text: piece }])).filter((p) => p.output !== undefined || p.text);
  }

  // One message of the thread. key identifies this showing of it: the beat
  // it belongs to (seq) and how many times that beat was replayed.
  const present = (line, key) => ({ key, id: line.id, speaker: line.speaker, character: lesson.cast[line.speaker], name: cast(line.speaker).name, pose: line.pose, parts: fill(line.caption) });
  const keyOf = (line) => `${s.seq}.${s.replay}:${line.id}`;
  const revealed = () => beat().lines.slice(0, s.shown);

  // What the conversation footer asks for: another message (a tap), the
  // learner's task (a real action; tapping does nothing), or nothing while
  // paused.
  function cue() {
    const st = step();
    const ex = st.expects;
    if (s.paused) return { kind: "paused", text: PAUSED[s.paused] };
    if (s.shown < beat().lines.length) return { kind: "tap", text: "Tap here to continue" };
    if (s.interject || st.kind === "task") return { kind: "task", text: st.task, example: ex.action === "example" && !s.exampleWritten ? ex.label : null };
    if (ex.action === "finish") return { kind: "tap", text: ex.cue || "Tap here to finish the lesson" };
    return { kind: "tap", text: ex.cue || "Tap here to continue" };
  }

  function model({ announce = false } = {}) {
    if (!s) return { active: false };
    const b = beat();
    const st = step();
    const shown = revealed().map((line) => present(line, keyOf(line)));
    const poses = {};
    for (const line of shown) poses[line.speaker] = line.pose;
    return {
      active: true,
      title: lesson.title,
      subtitle: lesson.subtitle,
      eyebrow: lesson.eyebrow,
      beat: { id: b.id, kind: b.kind, shown: s.shown, total: b.lines.length },
      // The whole conversation so far, oldest first: earlier beats, then the
      // current beat's revealed messages.
      thread: [...s.history, ...shown],
      latest: shown.at(-1)?.key || null,
      cue: cue(),
      task: st.kind === "task" ? st.task : null,
      paused: s.paused ? { reason: s.paused, message: PAUSED[s.paused], canResume: canResume() } : null,
      help: st.kind === "task" && !s.paused,
      showWhere: Boolean(b.focus) && !s.paused,
      poses: { teacher: poses.teacher || "idle", student: poses.student || "idle" },
      // The characters settle (still poses) while the learner works, while
      // paused, and always with reduced motion.
      still: Boolean(s.paused) || b.attention === "action" || host.motionReduced(),
      announce,
    };
  }

  function canResume() {
    if (!s?.paused) return false;
    if (s.paused === "language") return host.state().docId === s.docId && host.state().languageId === lesson.languageId;
    if (s.paused === "tour") return !host.tourOpen();
    return true;
  }

  function render(options) {
    view.render(model(options));
  }

  // Token indexes of the step's spotlight in the current code, or none.
  function spotTokens(b) {
    if (!b.spotlight) return [];
    const { source, docId } = host.state();
    if (docId !== s.docId) return [];
    const found = firstMessage(host.analyze(source));
    if (!found) return [];
    const part = b.spotlight.part === "Argument" ? found.part : found.result.parts.find((p) => p.label === b.spotlight.part);
    return part ? part.tokens : [];
  }

  function applyAttention({ tip = true } = {}) {
    if (!s || s.paused) {
      attention.clear();
      host.spotlight([]);
      return;
    }
    const b = beat();
    const targets = [b.focus, step().expects.action === "run" && b.attention === "action" ? "runButton" : null].filter(Boolean);
    const tutorial = b.tutorial && tip ? content.tutorials[b.tutorial] : null;
    attention.set({ state: b.attention, targets, tutorial });
    host.spotlight(spotTokens(b));
  }

  // The messages shown so far stay in the thread (not "getting ready"
  // notes); a new beat starts with its first message.
  function remember() {
    if (beat().id !== "system.loading") for (const line of revealed()) s.history.push(present(line, keyOf(line)));
    s.seq += 1;
    s.replay = 0;
    s.shown = 1;
  }

  // A tap or Enter on the conversation: the next message of this beat, or,
  // after its last, the next beat when the step only asks for reading. A
  // task's real action is never skipped this way.
  function advance() {
    if (s.paused) return;
    if (s.shown < beat().lines.length) {
      s.shown += 1;
      render({ announce: true });
      return;
    }
    const ex = step().expects;
    if (s.interject || step().kind === "task") return;
    if (ex.action === "continue") forward();
    else if (ex.action === "finish") end("finished");
  }

  function enter(index) {
    remember();
    s.index = index;
    s.interject = null;
    s.exampleWritten = false;
    s.pendingRun = null;
    render({ announce: true });
    applyAttention();
    // A step that waits for lesson-shaped code may already have it.
    if (step().expects.until === "lesson-shaped") checkShaped();
  }

  function interject(id) {
    const st = byId.get(id);
    if (!st) return;
    remember();
    s.interject = beatOf(st);
    render({ announce: true });
    applyAttention();
  }

  function forward() {
    if (s.index + 1 < main.length) enter(s.index + 1);
  }

  function checkShaped() {
    const { docId, source, languageId } = host.state();
    if (docId !== s.docId || languageId !== lesson.languageId) return;
    if (lessonShaped(host.analyze(source))) forward();
  }

  function pause(reason) {
    if (!s || s.paused === reason) return;
    // Pause stops pending progression: a run already started may finish,
    // but its result no longer moves the lesson.
    s.paused = reason;
    s.pendingRun = null;
    attention.clear();
    host.spotlight([]);
    render({ announce: true });
  }

  function resume() {
    if (!s?.paused) return;
    if (s.paused === "document" && host.state().docId !== s.docId) {
      host.switchTo(s.docId);
      if (!s || host.state().docId !== s.docId) return;
    }
    if (!canResume()) return render();
    s.paused = null;
    render({ announce: true });
    applyAttention();
  }

  function end(reason) {
    if (!s) return;
    const { docId } = s;
    s = null;
    attention.clear();
    host.spotlight([]);
    view.render({ active: false });
    host.ended(reason, docId);
  }

  function writeExample() {
    const st = step();
    if (st.expects.action !== "example" || s.exampleWritten || s.paused) return;
    const { docId, source } = host.state();
    if (docId !== s.docId) return;
    const code = lesson.examples[st.expects.example];
    // Never silently replace what the learner wrote.
    if (source.trim() && !host.confirm(`Replace the code in “${host.documentName(s.docId)}” with ${code}? You can undo it with Ctrl+Z.`)) return;
    s.exampleWritten = true;
    host.insertExample(0, source.length, code);
  }

  function onRunResult(event) {
    const pending = s.pendingRun;
    if (!pending || event.runId !== pending.runId || event.docId !== s.docId) return;
    s.pendingRun = null;
    if (s.paused) return;
    const { status } = event.result;
    if (SYSTEM[status]) return interject(SYSTEM[status]);
    // Only a result for the code on screen counts.
    if (event.revision !== host.state().revision) return interject("system.changed");
    const analysis = host.analyze(pending.source);
    if (status === "succeeded") {
      const problem = classifyLessonSource(analysis, { ran: "succeeded" });
      if (problem) return interject(problem);
      const output = stdout(event.result);
      if (step().expects.until === "run-new-message" && output === s.output) return interject("fix.same-output");
      s.output = output;
      return forward();
    }
    if (status === "syntax" || status === "runtime") return interject(classifyLessonSource(analysis) || "fix.unknown-shape");
    // A limit (time, memory, output) stopped the program: Python's own
    // message is in Output.
    return interject("fix.unknown-shape");
  }

  function handle(event) {
    if (!s) return;
    switch (event.type) {
      case "source":
        if (event.docId !== s.docId) return;
        if (event.languageId !== lesson.languageId) return pause("language");
        if (s.paused) return render();
        if (step().expects.until === "lesson-shaped") checkShaped();
        if (s) host.spotlight(spotTokens(beat()));
        return;
      case "document":
        if (event.docId !== s.docId) pause("document");
        else render();
        return;
      case "closed":
        if (event.docId === s.docId) end("closed");
        return;
      case "view":
        if (event.view !== "workspace") end("navigated");
        return;
      case "mode":
        if (!event.kiddy) end("mode");
        return;
      case "hidden":
        return pause("hidden");
      case "tour":
        return pause("tour");
      case "tour-closed":
        return render();
      case "run-start":
        // A run counts only when the step is waiting for one, in the
        // lesson's document, and the lesson isn't paused.
        s.pendingRun = event.docId === s.docId && !s.paused && step().expects.action === "run" ? { runId: event.runId, source: event.source, loading: false } : null;
        return;
      case "run-state":
        if (s.pendingRun && event.runId === s.pendingRun.runId && LOADING.has(event.state) && !s.pendingRun.loading) {
          s.pendingRun.loading = true;
          interject("system.loading");
        }
        return;
      case "run-result":
        return onRunResult(event);
    }
  }

  function act(id) {
    if (!s) return;
    switch (id) {
      case "advance":
        return advance();
      case "example":
        return writeExample();
      case "replay":
        // The current beat again from its first message: text only, no
        // edit, no run, no movement, and no copy left in the thread.
        if (s.paused) return;
        s.replay += 1;
        s.shown = 1;
        render({ announce: true });
        attention.showTip();
        return;
      case "help":
        if (s.paused || step().kind !== "task") return;
        if (s.interject?.kind === "help") return;
        remember();
        s.interject = { ...beatOf(step()), id: `${step().id}.help`, kind: "help", lines: step().help, tutorial: null };
        render({ announce: true });
        applyAttention();
        return;
      case "show-where":
        if (s.paused || !beat().focus) return;
        attention.reveal(beat().tutorial ? content.tutorials[beat().tutorial] : null);
        return;
      case "pause":
        return pause("learner");
      case "resume":
        return resume();
      case "exit":
        return end("exit");
    }
  }

  return {
    // Starts the lesson on its document (already open and active).
    start(docId) {
      if (s) end("restart");
      s = { docId, index: 0, interject: null, paused: null, history: [], seq: 0, replay: 0, shown: 1, output: "", pendingRun: null, exampleWritten: false };
      render({ announce: true });
      applyAttention();
    },
    act,
    handle,
    end,
    get active() {
      return Boolean(s);
    },
    get docId() {
      return s?.docId ?? null;
    },
    get stepId() {
      return s ? beat().id : null;
    },
    get paused() {
      return s?.paused ?? null;
    },
  };
}
