// Kiddy K2: the say-hello pilot's content stays consistent with itself, with
// the real analyser and with real Python. The generated documents must be up
// to date (scripts/kiddy-content.mjs), so the script, step records and
// recording inventory cannot drift apart.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lesson, explanations, lines, sourceById, analyze, resolveHighlight, allExplanations, REGIONS, GENERATED } from "../../scripts/kiddy-content.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const stepIds = new Set(lesson.steps.map((s) => s.id));

test("the generated step records, script, recording inventory and mappings are up to date", () => {
  for (const [path, make] of Object.entries(GENERATED)) {
    assert.equal(readFileSync(join(ROOT, path), "utf8"), make(), `${path} is out of date: run node scripts/kiddy-content.mjs`);
  }
});

test("IDs are unique and every reference resolves", () => {
  assert.equal(stepIds.size, lesson.steps.length, "duplicate step id");
  const sourceIds = lesson.sources.map((s) => s.id);
  assert.equal(new Set(sourceIds).size, sourceIds.length, "duplicate source id");
  const explanationIds = allExplanations().map((e) => e.id);
  assert.equal(new Set(explanationIds).size, explanationIds.length, "duplicate explanation id");
  const ids = lines().map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate line id");
  for (const step of lesson.steps) {
    for (const ref of [...step.prerequisites, ...step.recovery]) assert.ok(stepIds.has(ref), `${step.id} refers to missing step ${ref}`);
    if (step.source) assert.ok(sourceById(step.source), `${step.id}: missing source ${step.source}`);
    if (step.explanation) assert.ok(explanationIds.includes(step.explanation), `${step.id}: missing explanation ${step.explanation}`);
    assert.match(step.phase, /^[A-G]$/);
  }
  for (const e of explanations.python.entries) if (e.example) assert.ok(sourceById(e.example), `${e.id}: missing example ${e.example}`);
});

test("the recording inventory counts every line once", () => {
  const all = lines();
  const inventory = readFileSync(join(ROOT, "kid-mode/lessons/say-hello/RECORDINGS.md"), "utf8");
  const rows = inventory.split("\n").filter((row) => /^\| \d+ \| `say-hello\./.test(row));
  assert.equal(rows.length, all.length);
  const teacher = all.filter((l) => l.role === "teacher").length;
  assert.match(inventory, new RegExp(`\\*\\*${all.length} lines\\*\\*: ${teacher} teacher, ${all.length - teacher} student`));
});

test("lines use role IDs, plain teaching language and honest claims", () => {
  const names = /\b(Bwoo|Bloo)\b/i;
  const forbidden = [
    [/explain (runs|ran|will run|makes .* run)/i, "Explain does not run code"],
    [/\b(well done|great job|good job|amazing|awesome|perfect|genius)\b/i, "no empty praise"],
    [/\b(score|points|stars?|streak|reward|level up|master(ed|y)?)\b/i, "no scores, rewards or mastery claims"],
    [/quotes? always/i, "no false shortcut about quotes"],
    [/\bmagic/i, "no magical explanations"],
  ];
  for (const l of lines()) {
    assert.ok(["teacher", "student"].includes(l.role), `${l.id}: role ${l.role}`);
    assert.ok(l.spoken.trim() && l.caption.trim(), `${l.id}: spoken and caption are required`);
    assert.doesNotMatch(`${l.spoken} ${l.caption} ${l.adult || ""}`, names, `${l.id}: character names belong in the character records, not the script`);
    for (const [pattern, why] of forbidden) assert.doesNotMatch(`${l.spoken} ${l.caption}`, pattern, `${l.id}: ${why}`);
    // Short sentences: no spoken sentence over 22 words.
    for (const sentence of l.spoken.split(/(?<=[.!?])\s+/)) assert.ok(sentence.split(/\s+/).length <= 22, `${l.id}: long sentence "${sentence}"`);
  }
  for (const e of allExplanations()) assert.doesNotMatch(e.text, names);
});

test("the pilot's objectives stay within print and one string message", () => {
  const spoken = lines().map((l) => l.spoken).join(" ");
  for (const word of ["variable", "loop", "input(", "def ", "return"]) assert.ok(!spoken.includes(word), `untaught idea in the dialogue: ${word}`);
  // The term string is introduced once the learner has run a change.
  const first = lines().find((l) => /\bstring\b/.test(l.spoken));
  assert.equal(first.step.id, "guided.result");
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
    if (source.analysis.unterminatedString) assert.ok(a.tokens.some((t) => t.type === "string" && t.unterminated), `${source.id}: unterminated string token`);
  }
});

test("every part highlight resolves on its snapshot, and every region exists in the workspace", () => {
  const html = readFileSync(join(ROOT, "index.html"), "utf8");
  for (const step of lesson.steps) {
    const h = step.highlight;
    if (!h) continue;
    if (h.kind === "region") {
      for (const name of [h.region, h.then].filter(Boolean)) {
        assert.ok(REGIONS[name], `${step.id}: unknown region ${name}`);
        if (REGIONS[name].selector) assert.ok(html.includes(`id="${REGIONS[name].selector.slice(1)}"`), `${step.id}: ${name} not in index.html`);
      }
      continue;
    }
    if (!step.source) continue;
    const r = resolveHighlight(step);
    assert.ok(r, `${step.id}: highlight ${h.label} not found`);
    const code = sourceById(step.source).code;
    assert.equal(r.ranges.map(([s, e]) => code.slice(s, e)).join(" "), r.text);
  }
});

// Reference definitions of the conditions the Kiddy mappings use, written
// only against the existing analysis output (results, parts, tokens), to
// show each is observable without another interpreter. K3 implements them.
const CONDITIONS = {
  singleStringArgument: (a) => { const args = a.results[0].parts.filter((p) => p.label === "Argument"); return args.length === 1 && /^["']/.test(args[0].text); },
  partIsString: (a, part) => /^["']/.test(part.text),
  stringsTerminated: (a) => a.tokens.every((t) => t.type !== "string" || !t.unterminated),
  hasOpenParenthesis: (a) => a.tokens.some((t) => t.text === "("),
  unterminatedString: (a) => a.tokens.some((t) => t.type === "string" && t.unterminated),
  noParenthesis: (a) => !a.tokens.some((t) => t.text === "("),
  lessonExpectsString: () => true,
  noStringArgument: (a) => !a.tokens.some((t) => t.type === "string"),
  noCurlyQuotes: (a) => !/[\u201c\u201d\u2018\u2019]/.test(a.source),
  curlyQuotes: (a) => /[“”‘’]/.test(a.source),
  calleeLowercaseIsPrint: (a) => { const name = a.results[0].parts.find((p) => p.label === "Function name"); return Boolean(name) && name.text !== "print" && name.text.toLowerCase() === "print"; },
};

test("each Kiddy mapping matches its example through the existing analysis, and no other pilot snapshot", () => {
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
      return CONDITIONS[name](a, part);
    });
  };
  for (const entry of explanations.python.entries) {
    if (!entry.example) continue;
    const a = analyze(sourceById(entry.example).code);
    assert.ok(matches(entry, a), `${entry.id} does not match its example`);
  }
  // Mistake snapshots must each get a specific mapping, or none (fallback);
  // never two competing ones.
  for (const source of lesson.sources.filter((s) => s.kind === "mistake")) {
    const a = analyze(source.code);
    const whole = explanations.python.entries.filter((e) => !e.match.part && matches(e, a));
    assert.ok(whole.length <= 1, `${source.id} matches ${whole.map((e) => e.id).join(", ")}`);
  }
  // The valid pilot line gets the line wording, not a mistake's.
  const hello = analyze(sourceById("hello").code);
  assert.deepEqual(explanations.python.entries.filter((e) => !e.match.part && !(e.match.when || []).includes("lessonExpectsString") && matches(e, hello)).map((e) => e.id), ["python.print.line"]);
});

const python = spawnSync("python3", ["--version"], { encoding: "utf8" });
test("every example gives the documented result in CPython", { skip: python.status !== 0 ? "python3 is not installed" : false }, () => {
  for (const source of lesson.sources) {
    const run = spawnSync("python3", ["-I", "-c", source.code], { encoding: "utf8" });
    if (source.run.status === "succeeded") {
      assert.equal(run.status, 0, `${source.id}: ${run.stderr}`);
      assert.equal(run.stdout, source.run.output, source.id);
    } else {
      assert.notEqual(run.status, 0, source.id);
      assert.match(run.stderr, new RegExp(`${source.run.errorName}: .*${source.run.messageIncludes.replace(/[()']/g, "\\$&")}`), source.id);
    }
  }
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
  const count = (ls) => ls.reduce((n, l) => n + l.spoken.split(/\s+/).filter(Boolean).length, 0);
  const main = all.filter((l) => l.step.phase !== "F" && l.step.id !== "guided.result-other");
  const readme = readFileSync(join(ROOT, "kid-mode/lessons/say-hello/README.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(readme.includes(`(${all.length} lines, ${count(all)} words in total; the main path without recovery is ${main.length} lines and ${count(main)} words`), "README counts are out of date");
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
