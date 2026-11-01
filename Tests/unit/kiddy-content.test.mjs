// Kiddy content: the say-hello pilot, the contextual tutorials and the cast
// stay consistent with themselves, with the real analyser, with real Python
// and with the app's runtime copy. The generated documents and
// ui/js/kiddy/content.js must be up to date (scripts/kiddy-content.mjs), so
// the lesson the app plays, its script, step records and recording
// inventory cannot drift apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lesson, tutorials, cast, explanations, lines, mainSteps, sourceById, analyze, resolveSpotlight, validate, GENERATED, RUNNABLE, KINDS } from "../../scripts/kiddy-content.mjs";
import { CONDITIONS, classifyLessonSource, lessonShaped } from "../../ui/js/kiddy/lessonShape.js";
import { LANGUAGES, runAvailability } from "../../ui/js/catalogues/index.js";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));

test("the generated documents and the app's content module are up to date", () => {
  for (const [path, make] of Object.entries(GENERATED)) {
    assert.equal(readFileSync(join(ROOT, path), "utf8"), make(), `${path} is out of date: run node scripts/kiddy-content.mjs`);
  }
});

test("the lesson, tutorials and cast pass every content rule", () => {
  assert.deepEqual(validate(), []);
});

test("the runnable-language list matches the catalogue registry (C++ is Explain-only)", () => {
  assert.deepEqual(LANGUAGES.filter((l) => runAvailability(l.id).available).map((l) => l.id).sort(), [...RUNNABLE].sort());
  assert.equal(RUNNABLE.includes("cpp"), false);
});

test("the main path follows the seven teaching questions in order and ends with a finish", () => {
  const order = ["what", "why", "where", "how", "when", "change", "try"];
  const asked = mainSteps().map((s) => s.question).filter(Boolean);
  assert.deepEqual([...new Set(asked)], order);
  for (let i = 1; i < asked.length; i += 1) assert.ok(order.indexOf(asked[i]) >= order.indexOf(asked[i - 1]), `question order at ${i}`);
  assert.equal(mainSteps().at(-1).expects.action, "finish");
});

test("the owner's opening exchange, editor introduction and print dialogue are present word for word", () => {
  const caption = (id) => lines().find((l) => l.id === id).caption;
  assert.equal(caption("open.snake.1"), "Python? Is that a snake?");
  assert.equal(caption("open.snake.2"), "This Python is a language. We use it to give the computer instructions!");
  assert.equal(caption("editor.where.1"), "Where do we put the instructions?");
  assert.equal(caption("editor.where.2"), "In this box on the left. This is our code editor.");
  assert.equal(caption("code.print.2"), "Does print need paper?");
  assert.equal(caption("code.print.3"), "Not here! It puts our message on the screen.");
  assert.equal(caption("close.recap.1"), "You wrote an instruction, ran it, and saw your message in Output.");
  // The cast: Bwoo teaches, Bloo is the curious learner.
  assert.deepEqual(lesson.cast, { teacher: "bwoo", student: "bloo" });
  assert.equal(cast.characters.bwoo.name, "Mr. Bwoo");
  assert.equal(cast.characters.bloo.name, "Ms. Bloo");
});

test("every required action is taught before it is needed, and only Run tutorials ask for Run", () => {
  const steps = mainSteps();
  const runAt = steps.findIndex((s) => s.expects.action === "run");
  assert.equal(steps[runAt].tutorial, "run", "the first Run task introduces Run itself");
  assert.ok(steps.findIndex((s) => s.tutorial === "editor") < steps.findIndex((s) => s.expects.action === "example"), "the editor is introduced before anything is written in it");
  // A prediction is asked before the first run.
  assert.ok(steps.slice(0, runAt).some((s) => /guess/i.test(s.lines.map((l) => l.caption).join(" "))));
  // Every task keeps an instruction in Chat and has help.
  for (const s of steps.filter((x) => x.kind === "task")) assert.ok(s.task && s.help.length, s.id);
});

test("lines are short, honest and free of praise, scores and mastery claims", () => {
  const forbidden = [
    [/explain (runs|ran|will run|makes .* run)/i, "Explain does not run code"],
    [/\b(well done|great job|good job|amazing|awesome|perfect|genius)\b/i, "no empty praise"],
    [/\b(score|points|stars?|streak|reward|level up|master(ed|y)?)\b/i, "no scores, rewards or mastery claims"],
    [/\b(hear|listen)\b/i, "no audio exists: nothing may suggest it"],
    [/quotes? always/i, "no false shortcut about quotes"],
    [/\bmagic/i, "no magical explanations"],
  ];
  for (const l of lines()) {
    for (const [pattern, why] of forbidden) assert.doesNotMatch(l.caption, pattern, `${l.id}: ${why}`);
    for (const sentence of l.caption.split(/(?<=[.!?])\s+/)) assert.ok(sentence.split(/\s+/).length <= 22, `${l.id}: long sentence "${sentence}"`);
  }
  for (const t of tutorials.tutorials) assert.doesNotMatch(t.text, /\b(hear|listen)\b/i);
});

test("the pilot stays within print and one string message", () => {
  const all = lines().map((l) => l.caption).join(" ");
  for (const word of ["variable", "loop", "input(", "def ", "return", "string"]) assert.ok(!all.includes(word), `untaught idea in the dialogue: ${word}`);
});

test("every source snapshot gives the documented analysis", () => {
  for (const source of lesson.sources) {
    const a = analyze(source.code);
    if (source.analysis.isEmpty) {
      assert.equal(a.isEmpty, true, source.id);
      continue;
    }
    const first = a.results[0];
    assert.equal(first.entryId, source.analysis.entryId, `${source.id}: entry`);
    assert.equal(first.state, source.analysis.state, `${source.id}: state`);
  }
});

test("every spotlight resolves on its snapshot, and every target exists in the workspace", () => {
  for (const step of lesson.steps.filter((s) => s.spotlight)) {
    const r = resolveSpotlight(step);
    assert.ok(r, `${step.id}: spotlight ${step.spotlight.part} not found`);
    const code = sourceById(step.source).code;
    assert.equal(r.ranges.map(([s, e]) => code.slice(s, e)).join(" "), r.text);
  }
});

test("the lesson recognises its mistakes from token roles, never punctuation inside a message", () => {
  const expected = {
    hello: null,
    cats: null,
    "child-name": null,
    "animal-sound": null,
    bananas: null,
    "single-quotes": null,
    apostrophe: null,
    "curly-inside": null,
    empty: "fix.empty",
    "no-end-quote": "fix.no-end-quote",
    "no-close-paren": "fix.no-close-paren",
    "no-quotes": "fix.no-quotes",
    "curly-quotes": "fix.curly-quotes",
    "no-parens": "fix.no-parens",
    "capital-print": "fix.capital-print",
    "extra-paren": "fix.unknown-shape",
  };
  for (const [id, problem] of Object.entries(expected)) assert.equal(classifyLessonSource(analyze(sourceById(id).code)), problem, id);
  // Valid code outside the lesson's scope is not a mistake once Python ran it.
  assert.equal(classifyLessonSource(analyze(sourceById("outside-scope").code), { ran: "succeeded" }), "fix.outside-scope");
  // The curly-quote condition looks only outside strings and comments.
  assert.equal(CONDITIONS.curlyQuotes(analyze('print("Bloo said “hi”")')), false);
  assert.equal(CONDITIONS.curlyQuotes(analyze("print(“Hello!”)")), true);
  assert.equal(lessonShaped(analyze('print("It\'s my turn!")')), true);
  // Every recovery a step names exists, and every classification has a step.
  for (const id of new Set(Object.values(expected).filter(Boolean).concat("fix.outside-scope", "fix.same-output"))) assert.ok(lesson.steps.some((s) => s.id === id && KINDS[s.kind] === "condition"), id);
});

test("each Kiddy wording mapping (K2, proposed) matches its example through the production conditions", () => {
  const matches = (entry, a) => {
    const r = a.results[0];
    if (!r) return false;
    const m = entry.match;
    if (m.entryId && r.entryId !== m.entryId) return false;
    if (m.state && r.state !== m.state) return false;
    const part = m.part ? r.parts.find((p) => p.label === m.part) : null;
    if (m.part && !part) return false;
    return (m.when || []).every((name) => {
      assert.ok(CONDITIONS[name], `unknown condition ${name}`);
      return CONDITIONS[name](a, r, part, { lessonExpectsString: true });
    });
  };
  for (const entry of explanations.python.entries) {
    if (!entry.example) continue;
    assert.ok(matches(entry, analyze(sourceById(entry.example).code)), `${entry.id} does not match its example`);
  }
});

const python = spawnSync("python3", ["--version"], { encoding: "utf8" });
test("every example gives the documented result in CPython", { skip: python.status !== 0 ? "python3 is not installed" : false }, () => {
  for (const source of lesson.sources) {
    const run = spawnSync("python3", ["-I", "-c", source.code], { encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
    if (source.run.status === "succeeded") {
      assert.equal(run.status, 0, `${source.id}: ${run.stderr}`);
      assert.equal(run.stdout, source.run.output, source.id);
    } else {
      assert.notEqual(run.status, 0, source.id);
      assert.match(run.stderr, new RegExp(`${source.run.errorName}: .*${source.run.messageIncludes.replace(/[()']/g, "\\$&")}`), source.id);
    }
  }
});

test("the cast's media exist and the poses a line uses are prepared or recorded as missing", () => {
  for (const character of Object.values(cast.characters)) {
    for (const media of Object.values(character.poses)) for (const file of [media.still, media.clip].filter(Boolean)) assert.ok(existsSync(join(ROOT, file)), file);
  }
  const used = new Set(lines().map((l) => `${lesson.cast[l.speaker]}.${l.pose}`));
  assert.ok(used.has("bloo.think"), "Bloo's missing think pose is used, and recorded as missing");
  assert.ok(cast.characters.bloo.missing.some((m) => m.startsWith("think:")));
});

// Relative links in the Kiddy documents and the status record lead to files.
test("internal links in the Kiddy documents resolve", () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".md")) files.push(path);
    }
  };
  walk(join(ROOT, "kid-mode"));
  files.push(join(ROOT, "docs/product/IMPLEMENTATION-STATUS.md"));
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const [, target] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = resolve(dirname(file), decodeURIComponent(target.split("#")[0]));
      assert.ok(existsSync(path), `${file.slice(ROOT.length)}: broken link ${target}`);
    }
  }
});

test("the lesson README states the generated line counts", () => {
  const all = lines();
  const words = (ls) => ls.reduce((n, l) => n + l.caption.replace(/`/g, "").split(/\s+/).filter(Boolean).length, 0);
  const main = all.filter((l) => KINDS[l.step.kind] === "main" && !l.help);
  const readme = readFileSync(join(ROOT, "kid-mode/lessons/say-hello/README.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(readme.includes(`${all.length} lines and ${words(all)} words in all; the main path is ${main.length} lines and ${words(main)} words`), "README counts are out of date");
});

// Every example in the progression is real Python the analyser recognises.
test("the curriculum's examples are recognised and run in CPython", { skip: python.status !== 0 ? "python3 is not installed" : false }, () => {
  const rows = readFileSync(join(ROOT, "kid-mode/CURRICULUM.md"), "utf8").split("\n").filter((row) => /^\| \d+ \|/.test(row));
  assert.equal(rows.length, 7);
  for (const row of rows) {
    const example = row.split(" | ")[3];
    const code = [...example.matchAll(/`([^`]+)`/g)].map((m) => m[1]).join("\n");
    const a = analyze(code);
    for (const r of a.results) assert.equal(r.state, "recognized", `${code}: ${r.entryId} ${r.state}`);
    const run = spawnSync("python3", ["-I", "-c", code], { encoding: "utf8" });
    assert.equal(run.status, 0, `${code}: ${run.stderr}`);
    assert.ok(run.stdout.length > 0, `${code} prints nothing`);
  }
});
