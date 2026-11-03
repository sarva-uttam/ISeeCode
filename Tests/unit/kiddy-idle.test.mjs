// Kiddy idle-screen and language checkpoint (3 November 2026): Kiddy's own
// catalogue lists only built lessons; the idle scene's media stays pending
// until the owner supplies it; Normal's accents cover every language in
// both themes and leave semantic colours alone.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONTENT } from "../../ui/js/kiddy/content.js";
import { KIDDY_CATALOGUE, KIDDY_LANGUAGES, catalogueLanguageFor, firstKiddyLesson, kiddyLessons } from "../../ui/js/kiddy/catalogue.js";
import { IDLE_SCENE, sceneConfig } from "../../ui/js/kiddy/idleScene.js";

test("the Kiddy catalogue lists only lessons that exist, never Normal's", () => {
  assert.deepEqual(KIDDY_LANGUAGES.map((l) => l.id), ["python", "javascript", "csharp", "cpp"]);
  const available = Object.values(KIDDY_CATALOGUE).flat().filter((l) => l.available);
  assert.deepEqual(available.map((l) => l.id), [CONTENT.lesson.id]);
  assert.equal(firstKiddyLesson("python").id, CONTENT.lesson.id);
  for (const id of ["javascript", "csharp", "cpp"]) {
    assert.equal(firstKiddyLesson(id), null);
    assert.deepEqual(kiddyLessons(id), []);
  }
  // Normal lesson ids are not here.
  assert.equal(available.some((l) => ["code-structure", "variables"].includes(l.id)), false);
});

test("the catalogue opens at the document's language when it has a Kid lesson, otherwise at the first that does", () => {
  assert.equal(catalogueLanguageFor("python"), "python");
  assert.equal(catalogueLanguageFor("cpp"), "python");
  assert.equal(catalogueLanguageFor("javascript"), "python");
});

test("the idle scene's media is honestly pending; a test hook can supply media", () => {
  assert.equal(IDLE_SCENE.video, null);
  assert.equal(IDLE_SCENE.poster, null);
  assert.equal(IDLE_SCENE.still, null);
  assert.equal(IDLE_SCENE.seconds, 20);
  assert.equal(sceneConfig({}), IDLE_SCENE);
  assert.equal(sceneConfig({ __iseecodeKiddyScene: { video: "a.webm" } }).video, "a.webm");
});

const accents = readFileSync(new URL("../../ui/css/accents.css", import.meta.url), "utf8");

test("every language has an accent in Dark and Light; the rules skip Kid mode and high contrast", () => {
  for (const id of ["python", "javascript", "csharp", "cpp"]) {
    assert.match(accents, new RegExp(`\\nbody\\[data-accent="${id}"\\] \\{`));
    assert.match(accents, new RegExp(`:root\\[data-theme="light"\\] body\\[data-accent="${id}"\\] \\{`));
  }
  const rules = accents.split("/* The surfaces. */")[1];
  for (const selector of rules.match(/^[^\s@}][^{]*\{/gm)) {
    if (/forced-colors|course-title::after/.test(selector) && !selector.startsWith(":root")) continue;
    assert.match(selector, /:root:not\(\[data-palette="kiddy"\]\):not\(\[data-contrast="high"\]\)/, selector);
  }
  // Semantic colours are not redefined.
  for (const token of ["--danger", "--focus", "--primary", "--state-", "--role-", "--bg", "--surface", "--code-bg"]) assert.equal(accents.includes(`${token}:`), false, token);
});
