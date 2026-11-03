// Kiddy Mode content: generates the say-hello pilot's readable documents and
// the app's runtime content module from their single sources, and checks
// them, so the lesson the app plays, its script, step records, recording
// inventory and tutorial list cannot drift from each other.
//   kid-mode/lessons/say-hello/lesson.en.json   the lesson (schema iseecode.kiddy-lesson/2)
//   kid-mode/tutorials/workspace.en.json        contextual tutorials
//   kid-mode/characters/cast.json               names and prepared poses
//   kid-mode/explanations/en/*.json             the proposed K2 Kiddy wording
// Highlights and examples are resolved against the real analyser
// (ui/js/analysis), never restated by hand.
//   node scripts/kiddy-content.mjs          write the generated files
//   node scripts/kiddy-content.mjs --check  exit 1 if any is out of date or invalid
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { analyzeSource } from "../ui/js/analysis/analyze.js";
import { toPlainText } from "../ui/js/catalogues/shared/text.js";
import { TARGETS, ATTENTION } from "../ui/js/kiddy/targets.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => JSON.parse(readFileSync(`${ROOT}${path}`, "utf8"));
const LESSON_DIR = "kid-mode/lessons/say-hello";

export const lesson = read(`${LESSON_DIR}/lesson.en.json`);
export const tutorials = read("kid-mode/tutorials/workspace.en.json");
export const cast = read("kid-mode/characters/cast.json");
export const explanations = { python: read("kid-mode/explanations/en/python.json"), shared: read("kid-mode/explanations/en/shared.json") };

// Languages whose code ISeeCode can run (ui/js/catalogues/index.js; C++ is
// explain-only). A lesson in any other language may not ask for Run or
// point at Run or Output. Tests/unit/kiddy-content.test.mjs checks this
// list against the catalogue registry.
export const RUNNABLE = ["python", "javascript", "csharp"];

export const KINDS = { talk: "main", task: "main", finish: "main", recovery: "condition", system: "condition" };
export const ACTIONS = { continue: "The learner taps the conversation (or presses Enter on it) for each message, then for the next beat", example: "Show me: the lesson writes the example as one undoable edit, or the learner types it", run: "The learner presses the real Run", finish: "The learner taps the conversation to finish the lesson" };
export const UNTIL = {
  "lesson-shaped": "The lesson document holds one `print` with one message in quotes (typed, pasted or written by Show me).",
  "run-succeeded": "A real run of the lesson document, of the code on screen, succeeds with a lesson-shaped program.",
  "run-new-message": "A real run of the lesson document succeeds with a lesson-shaped program, and its output differs from the previous accepted run's.",
};
export const QUESTIONS = { what: "What is it?", why: "Why do I need it?", where: "Where do I put it?", how: "How do I use it?", when: "When does it happen?", change: "What happens if I change it?", try: "Can I try it myself?" };

export const mainSteps = () => lesson.steps.filter((s) => KINDS[s.kind] === "main");
export const sourceById = (id) => lesson.sources.find((s) => s.id === id) || null;
export const tutorialById = (id) => tutorials.tutorials.find((t) => t.id === id) || null;
export const speakerName = (speaker) => cast.characters[lesson.cast[speaker]]?.name || speaker;

// Every line, in step order, with its step; help lines too.
export function lines() {
  return lesson.steps.flatMap((step) => [
    ...step.lines.map((line) => ({ ...line, step, help: false })),
    ...(step.help || []).map((line) => ({ ...line, step, help: true })),
  ]);
}

export function analyze(code) {
  return analyzeSource({ languageId: lesson.languageId, source: code });
}

// A step's token spotlight resolved on its source: { ranges, text } or null.
// inner: the text between a string part's quotes.
export function resolveSpotlight(step) {
  const s = step.spotlight;
  const source = s && sourceById(step.source);
  if (!source) return null;
  const a = analyze(source.code);
  const part = a.results.flatMap((r) => r.parts).find((p) => p.label === s.part);
  if (!part) return null;
  if (s.inner) return { ranges: [[part.start + 1, part.end - 1]], text: source.code.slice(part.start + 1, part.end - 1) };
  return { ranges: part.tokens.map((i) => [a.tokens[i].start, a.tokens[i].end]), text: part.text };
}

export const allExplanations = () => [...explanations.python.entries, ...explanations.shared.entries];

// The standard (Normal) wording the mapping's example currently produces.
export function standardWording(entry) {
  const source = sourceById(entry.example);
  if (!source) return null;
  const result = analyze(source.code).results[0];
  if (!result) return null;
  if (entry.match.part) {
    const part = result.parts.find((p) => p.label === entry.match.part);
    return part ? part.term : null;
  }
  return toPlainText(result.quick);
}

// Every rule the app relies on. Returns a list of problems (empty: valid).
export function validate() {
  const problems = [];
  const fail = (message) => problems.push(message);
  const html = readFileSync(`${ROOT}index.html`, "utf8");
  if (lesson.schema !== "iseecode.kiddy-lesson/2") fail(`lesson schema ${lesson.schema}`);
  const stepIds = lesson.steps.map((s) => s.id);
  if (new Set(stepIds).size !== stepIds.length) fail("duplicate step id");
  const lineIds = lines().map((l) => l.id);
  if (new Set(lineIds).size !== lineIds.length) fail("duplicate line id");
  const sourceIds = lesson.sources.map((s) => s.id);
  if (new Set(sourceIds).size !== sourceIds.length) fail("duplicate source id");
  for (const role of ["teacher", "student"]) if (!cast.characters[lesson.cast[role]]) fail(`cast: no character for ${role}`);
  for (const [id, character] of Object.entries(cast.characters)) {
    if (!character.poses.idle) fail(`${id}: an idle pose is required (the fallback for every other pose)`);
    for (const [pose, media] of Object.entries(character.poses)) {
      for (const file of [media.still, media.clip].filter(Boolean)) if (!existsSync(`${ROOT}${file}`)) fail(`${id}.${pose}: missing ${file}`);
    }
  }
  const tutorialIds = tutorials.tutorials.map((t) => t.id);
  if (new Set(tutorialIds).size !== tutorialIds.length) fail("duplicate tutorial id");
  for (const t of tutorials.tutorials) {
    if (!TARGETS[t.target]) fail(`tutorial ${t.id}: unknown target ${t.target}`);
    if (!t.title || !t.text) fail(`tutorial ${t.id}: title and text are required`);
  }
  for (const [name, target] of Object.entries(TARGETS)) {
    const sel = target.selector;
    const ok = sel.startsWith("#") ? html.includes(`id="${sel.slice(1)}"`) : sel.split(/[\s:]+/).filter((p) => p.startsWith(".")).every((c) => html.includes(c.slice(1)));
    if (!ok) fail(`target ${name}: ${sel} is not in index.html`);
  }
  const runnable = RUNNABLE.includes(lesson.languageId);
  const main = mainSteps();
  if (main.at(-1)?.expects?.action !== "finish") fail("the main path must end with a finish step");
  for (const step of lesson.steps) {
    const where = `step ${step.id}`;
    if (!KINDS[step.kind]) fail(`${where}: kind ${step.kind}`);
    if (step.question && !QUESTIONS[step.question]) fail(`${where}: question ${step.question}`);
    if (!ATTENTION.includes(step.attention)) fail(`${where}: attention ${step.attention}`);
    if (step.focus && !TARGETS[step.focus]) fail(`${where}: unknown focus ${step.focus}`);
    if (step.attention !== "conversation" && !step.focus) fail(`${where}: ${step.attention} needs a focus target`);
    if (step.tutorial) {
      const t = tutorialById(step.tutorial);
      if (!t) fail(`${where}: unknown tutorial ${step.tutorial}`);
      else if (t.target !== step.focus) fail(`${where}: tutorial ${t.id} points at ${t.target}, the step at ${step.focus}`);
      if (step.attention !== "feature") fail(`${where}: a tutorial is shown only in the feature state`);
      if (t?.runnableOnly && !runnable) fail(`${where}: ${t.id} needs Run, which ${lesson.languageId} doesn't have`);
    }
    if (step.source && !sourceById(step.source)) fail(`${where}: missing source ${step.source}`);
    if (step.spotlight) {
      const r = resolveSpotlight(step);
      if (!r) fail(`${where}: spotlight ${step.spotlight.part} not found on ${step.source}`);
    }
    if (KINDS[step.kind] === "main") {
      if (!step.expects || !ACTIONS[step.expects.action]) fail(`${where}: expects.action`);
      if (step.expects?.until && !UNTIL[step.expects.until]) fail(`${where}: until ${step.expects.until}`);
      if (step.kind === "task" && !step.task) fail(`${where}: a task needs its instruction (task)`);
      if (step.kind === "task" && !(step.help || []).length) fail(`${where}: a task needs help`);
      if (step.expects?.action === "run" && !runnable) fail(`${where}: ${lesson.languageId} can't be run (Explain only)`);
      if (step.expects?.action === "example" && (!sourceById(step.expects.example) || !step.expects.label)) fail(`${where}: example ${step.expects.example} needs its source and a button label`);
      // Reading is advanced by tapping the conversation, not by a button.
      if (["continue", "finish"].includes(step.expects?.action) && step.expects.label) fail(`${where}: reading steps have a cue, not a button label`);
      // Every required action is taught before it is needed: Run's own tip
      // plays before any later step asks for a run.
      if (step.expects?.action === "run" && step.tutorial !== "run" && !main.slice(0, main.indexOf(step)).some((s) => s.tutorial === "run")) fail(`${where}: asks for Run before Run is introduced`);
    } else if (step.expects) fail(`${where}: recovery and system steps don't advance the lesson`);
    for (const ref of step.recovery || []) {
      const r = lesson.steps.find((s) => s.id === ref);
      if (!r || KINDS[r.kind] !== "condition") fail(`${where}: recovery ${ref}`);
    }
    if (["run", "output"].includes(step.focus) && !runnable) fail(`${where}: points at ${step.focus} in an explain-only language`);
    for (const line of [...step.lines, ...(step.help || [])]) {
      if (!line.id.startsWith(`${step.id}.`)) fail(`${line.id}: line ids start with their step id`);
      if (!lesson.cast[line.speaker]) fail(`${line.id}: speaker ${line.speaker}`);
      const character = cast.characters[lesson.cast[line.speaker]];
      if (character && !character.poses[line.pose] && !character.missing.some((m) => m.startsWith(`${line.pose}:`))) fail(`${line.id}: pose ${line.pose} is neither prepared nor recorded as missing`);
      if (!line.caption?.trim()) fail(`${line.id}: caption`);
      if ((line.caption.match(/`/g) || []).length % 2) fail(`${line.id}: unbalanced code marks`);
      for (const [, slot] of line.caption.matchAll(/\{(\w+)\}/g)) if (slot !== "output") fail(`${line.id}: unknown slot {${slot}}`);
      if (/\{output\}/.test(line.caption) && !(step.focus === "output")) fail(`${line.id}: {output} only where Output is shown`);
    }
  }
  for (const e of explanations.python.entries) if (e.example && !sourceById(e.example)) fail(`${e.id}: missing example ${e.example}`);
  return problems;
}

// --- Generated files ---------------------------------------------------------

const cell = (text) => String(text ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const codeCell = (text) => (text ? `\`${text.replace(/\n/g, "⏎")}\`` : "(empty)");
const HEADER = (from) => `<!-- Generated by scripts/kiddy-content.mjs from ${from}. Do not edit by hand. -->\n`;
const words = (ls) => ls.reduce((n, l) => n + l.caption.replace(/`/g, "").split(/\s+/).filter(Boolean).length, 0);
const recordingId = (line) => `${lesson.id}.${line.id}`;
const filename = (line) => `${line.id.replace(/\./g, "-")}--${lesson.cast[line.speaker]}.wav`;

function targetText(step) {
  if (!step.focus) return "Chat only";
  const t = TARGETS[step.focus];
  const spot = step.spotlight ? resolveSpotlight(step) : null;
  return `${t.name} (\`${t.selector}\`)${spot ? `; in the code: ${step.spotlight.inner ? "inside the quotes of " : ""}the "${step.spotlight.part}" part, \`${spot.text}\` at ${spot.ranges.map(([s, e]) => `${s}–${e}`).join(" and ")}` : ""}`;
}

export function stepsMarkdown() {
  const out = [HEADER(`${LESSON_DIR}/lesson.en.json`), `# ${lesson.title} — every step\n`, `Status: ${lesson.status}.\n`, "The lesson specification is [README.md](README.md); the dialogue on its own is [SCRIPT.md](SCRIPT.md); the recordings are [RECORDINGS.md](RECORDINGS.md). The rules every step follows (attention states, tutorials, completion) are in [../../K3-CHAT-WORKSPACE.md](../../K3-CHAT-WORKSPACE.md).\n"];
  out.push("## Code snapshots\n", "Every snapshot is checked by `Tests/unit/kiddy-content.test.mjs` (the analyser and CPython) and `Tests/e2e/kiddy-pilot-run.spec.mjs` (the app's own Pyodide). *Valid* programs run; *mistake* examples show recovery and are never offered as working code.\n", "| ID | Kind | Code | Analysis now | Real run | Note |", "|---|---|---|---|---|---|");
  for (const s of lesson.sources) {
    const a = analyze(s.code);
    const first = a.results[0];
    const analysis = a.isEmpty ? "empty" : `\`${first.entryId}\` ${first.state}`;
    const run = s.run.status === "succeeded" ? `succeeded, output ${s.run.output ? codeCell(JSON.stringify(s.run.output).slice(1, -1)) : "(nothing)"}` : `${s.run.status}: ${s.run.errorName} (${cell(s.run.messageIncludes)})`;
    out.push(`| \`${s.id}\` | ${s.kind} | ${codeCell(s.code)} | ${analysis} | ${run} | ${cell(s.note || "")} |`);
  }
  out.push("");
  const section = (title, list) => {
    out.push(`## ${title}\n`);
    for (const step of list) {
      out.push(`### \`${step.id}\`\n`, "| Field | Value |\n|---|---|");
      out.push(`| Kind | ${step.kind} |`);
      if (step.question) out.push(`| Teaching question | ${QUESTIONS[step.question]} |`);
      out.push(`| Attention | ${step.attention} |`);
      out.push(`| Focus target | ${cell(targetText(step))} |`);
      if (step.tutorial) out.push(`| Contextual tutorial | \`${step.tutorial}\`: ${cell(tutorialById(step.tutorial).text)} |`);
      if (step.task) out.push(`| Instruction kept in Chat | ${cell(step.task)} |`);
      if (step.expects) out.push(`| Expected action | ${cell(ACTIONS[step.expects.action])}${step.expects.label ? ` (button: "${step.expects.label}")` : ""}${step.expects.cue ? ` (cue: "${step.expects.cue}")` : ""} |`);
      if (step.expects?.until) out.push(`| Completes when | ${cell(UNTIL[step.expects.until])} |`);
      if (step.recovery?.length) out.push(`| Recovery | ${step.recovery.map((r) => `\`${r}\``).join(", ")} |`);
      out.push("");
      out.push("| Message ID | Speaker | Pose | Caption |\n|---|---|---|---|");
      for (const l of step.lines) out.push(`| \`${l.id}\` | ${speakerName(l.speaker)} | ${l.pose} | ${cell(l.caption)} |`);
      for (const l of step.help || []) out.push(`| \`${l.id}\` (Help) | ${speakerName(l.speaker)} | ${l.pose} | ${cell(l.caption)} |`);
      out.push("");
    }
  };
  section("Main path", mainSteps());
  section("Recovery and system states (only when their condition occurs)", lesson.steps.filter((s) => KINDS[s.kind] === "condition"));
  return out.join("\n");
}

export function scriptMarkdown() {
  const out = [HEADER(`${LESSON_DIR}/lesson.en.json`), `# ${lesson.title} — script\n`, `Status: ${lesson.status}.\n`, `Cast for this lesson: the teacher is ${speakerName("teacher")} and the curious learner is ${speakerName("student")} (\`cast\` in the lesson source; the characters are in [../../characters/cast.json](../../characters/cast.json)). Each block is one teaching beat; Chat reveals its messages one at a time, each on the learner's tap. *Italic* lines are the cue or what the step waits for.\n`];
  const block = (step) => {
    out.push(`### \`${step.id}\`${step.question ? ` — ${QUESTIONS[step.question]}` : ""}\n`);
    for (const l of step.lines) out.push(`**${speakerName(l.speaker)}:** ${l.caption}  `);
    if (step.task) out.push(`*Waits: ${step.task}*  `);
    else if (step.expects) out.push(`*${step.expects.cue ? `Cue: ${step.expects.cue}` : "Cue: Tap here to continue"}*  `);
    for (const l of step.help || []) out.push(`*Help — ${speakerName(l.speaker)}:* ${l.caption}  `);
    out.push("");
  };
  out.push("## Main path\n");
  mainSteps().forEach(block);
  out.push("## Recovery and system states\n");
  lesson.steps.filter((s) => KINDS[s.kind] === "condition").forEach(block);
  return out.join("\n");
}

export function recordingsMarkdown() {
  const all = lines();
  const main = all.filter((l) => KINDS[l.step.kind] === "main" && !l.help);
  const by = (speaker) => all.filter((l) => l.speaker === speaker).length;
  const out = [
    HEADER(`${LESSON_DIR}/lesson.en.json`),
    `# ${lesson.title} — recording inventory\n`,
    "Status: **no recordings exist**. Captions stand in for them, and Chat offers Replay (the beat's messages again), never a control that suggests working audio. Nothing is to be recorded until the owner approves the script, voices and the pronunciation of the names. No synthetic or browser speech is used.\n",
    `**${all.length} lines**: ${by("teacher")} for ${speakerName("teacher")}, ${by("student")} for ${speakerName("student")}; ${words(all)} words. The main path is ${main.length} lines and ${words(main)} words; the rest play only on their condition or when Help is pressed. \`{output}\` is the real program output, filled in when the line is shown; a recording would stop before it. Counts are generated from the lesson source and checked by \`Tests/unit/kiddy-content.test.mjs\`.\n`,
    "| # | Recording ID | Speaker | Pose | Caption | Step | Suggested file |",
    "|---|---|---|---|---|---|---|",
  ];
  all.forEach((l, i) => out.push(`| ${i + 1} | \`${recordingId(l)}\` | ${speakerName(l.speaker)} | ${l.pose} | ${cell(l.caption)} | \`${l.step.id}\`${l.help ? " (Help)" : ""} | \`${filename(l)}\` |`));
  out.push("");
  return out.join("\n");
}

export function tutorialsMarkdown() {
  const out = [HEADER("kid-mode/tutorials/workspace.en.json"), "# Kiddy contextual tutorials\n", `Status: ${tutorials.status}.\n`, "Each tutorial is a small tip anchored to a real control. A lesson step names one with `tutorial`; it appears only when that step plays, or when the learner presses Show me where. Escape hides it without changing the lesson. Normal Mode's Tutorial is unchanged.\n", "| ID | Target | Title | Text | Used by |", "|---|---|---|---|---|"];
  for (const t of tutorials.tutorials) {
    const used = lesson.steps.filter((s) => s.tutorial === t.id).map((s) => `\`${lesson.id}/${s.id}\``).join(", ") || "Not used yet";
    out.push(`| \`${t.id}\` | ${TARGETS[t.target].name} (\`${TARGETS[t.target].selector}\`) | ${t.title} | ${cell(t.text)}${t.runnableOnly ? " *(runnable languages only)*" : ""} | ${used} |`);
  }
  out.push("");
  return out.join("\n");
}

export function mappingsMarkdown() {
  const out = [
    HEADER(`${LESSON_DIR}/lesson.en.json and kid-mode/explanations/en/*.json`),
    "# Kiddy explanation mappings: say-hello pilot (Python)\n",
    `Status: ${explanations.python.status}. The approach, schema, conditions and fallback rules are in [../../K2-EXPLANATIONS.md](../../K2-EXPLANATIONS.md). \"Standard wording now\" is what the current catalogue (${explanations.python.catalogueVersion}) produces for the example; it is computed, not copied.\n`,
    "## Python\n",
    "| ID | Matches | Example | Standard wording now | Proposed Kiddy wording |",
    "|---|---|---|---|---|",
  ];
  for (const e of explanations.python.entries) {
    const source = sourceById(e.example);
    const match = [e.match.entryId && `\`${e.match.entryId}\``, e.match.state, e.match.part && `part "${e.match.part}"`, ...(e.match.when || []).map((w) => `\`${w}\``)].filter(Boolean).join(", ");
    out.push(`| \`${e.id}\` | ${match} | ${source ? codeCell(source.code) : "(none in the pilot)"} | ${cell(standardWording(e) ?? e.replaces)} | ${cell(e.text)}${e.gap ? `<br>*Catalogue gap: ${cell(e.gap)}*` : ""} |`);
  }
  out.push("\n## Shared (every language)\n", "| ID | Label | Matches | Replaces | Proposed Kiddy wording |", "|---|---|---|---|---|");
  for (const e of explanations.shared.entries) out.push(`| \`${e.id}\` | ${cell(e.label || "")} | \`${JSON.stringify(e.match)}\` | ${cell(e.replaces)} | ${cell(e.text)} |`);
  out.push("");
  return out.join("\n");
}

// The app's copy of the content: only what it plays (no review notes).
export function runtimeModule() {
  const steps = lesson.steps.map(({ id, kind, attention, focus, tutorial, spotlight, task, expects, recovery, lines: ls, help }) => ({ id, kind, attention, focus: focus || null, tutorial: tutorial || null, spotlight: spotlight || null, task: task || null, expects: expects || null, recovery: recovery || [], lines: ls.map(({ id: lid, speaker, pose, caption }) => ({ id: lid, speaker, pose, caption })), help: (help || []).map(({ id: lid, speaker, pose, caption }) => ({ id: lid, speaker, pose, caption })) }));
  const examples = Object.fromEntries(steps.filter((s) => s.expects?.example).map((s) => [s.expects.example, sourceById(s.expects.example).code]));
  const content = {
    lesson: { id: lesson.id, eyebrow: lesson.eyebrow, title: lesson.title, subtitle: lesson.subtitle, languageId: lesson.languageId, catalogueVersion: lesson.catalogueVersion, cast: lesson.cast, document: lesson.document, examples, steps },
    tutorials: Object.fromEntries(tutorials.tutorials.map(({ id, target, title, text }) => [id, { id, target, title, text }])),
    cast: Object.fromEntries(Object.entries(cast.characters).map(([id, c]) => [id, { id, name: c.name, width: c.width, poses: c.poses }])),
    crop: { waistLine: cast.presentation.waistLine, sourceHeight: cast.presentation.sourceHeight },
  };
  return `// Generated by scripts/kiddy-content.mjs from kid-mode/ (lesson, tutorials, cast). Do not edit by hand.\nexport const CONTENT = ${JSON.stringify(content, null, 1)};\n`;
}

export const GENERATED = {
  [`${LESSON_DIR}/STEPS.md`]: stepsMarkdown,
  [`${LESSON_DIR}/SCRIPT.md`]: scriptMarkdown,
  [`${LESSON_DIR}/RECORDINGS.md`]: recordingsMarkdown,
  "kid-mode/tutorials/TUTORIALS.md": tutorialsMarkdown,
  "kid-mode/explanations/en/PYTHON-PILOT.md": mappingsMarkdown,
  "ui/js/kiddy/content.js": runtimeModule,
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const problems = validate();
  for (const p of problems) console.error(`invalid: ${p}`);
  let stale = 0;
  for (const [path, make] of Object.entries(GENERATED)) {
    const text = make();
    let current = null;
    try {
      current = readFileSync(`${ROOT}${path}`, "utf8");
    } catch {}
    if (current === text) continue;
    if (check) {
      console.error(`out of date: ${path}`);
      stale += 1;
    } else {
      writeFileSync(`${ROOT}${path}`, text);
      console.log(`wrote ${path}`);
    }
  }
  if (stale || problems.length) process.exit(1);
}
