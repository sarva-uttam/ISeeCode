// Kiddy Mode's own lesson catalogue (Kiddy idle-screen checkpoint, 3
// November 2026). Kid lessons are not Normal's lessons: this lists only the
// Kid lessons that are actually built, by language, in the header's
// language order. A language with none says so; nothing planned is listed
// as playable. The curriculum to come will add entries here.

import { CONTENT } from "./content.js";

export const KIDDY_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "csharp", label: "C#" },
  { id: "cpp", label: "C++" },
];

const pilot = CONTENT.lesson;

export const KIDDY_CATALOGUE = Object.freeze({
  python: [{ id: pilot.id, title: pilot.title, subtitle: pilot.subtitle, status: "Development preview", available: true }],
  javascript: [],
  csharp: [],
  cpp: [],
});

export const kiddyLessons = (languageId) => KIDDY_CATALOGUE[languageId] || [];

// The language's first lesson that can be played, or null.
export const firstKiddyLesson = (languageId) => kiddyLessons(languageId).find((l) => l.available) || null;

// Where the catalogue opens: the active document's language when it has a
// Kid lesson, otherwise the first language that has one (shown as the
// selected language, never silently replaced by a Normal lesson).
export function catalogueLanguageFor(languageId) {
  if (firstKiddyLesson(languageId)) return languageId;
  return KIDDY_LANGUAGES.find((l) => firstKiddyLesson(l.id))?.id || KIDDY_LANGUAGES[0].id;
}
