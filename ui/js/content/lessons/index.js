// Structure and terminology lessons. The lesson sequence is shared; each
// language supplies its own examples, labels and theory.

import { cppLessons } from "./cpp.js";
import { pythonLessons } from "./python.js";
import { javascriptLessons } from "./javascript.js";
import { csharpLessons } from "./csharp.js";

// Each lesson has a full title (the page heading) and a short name for the
// lesson list (R2); a language may override either.
export const LESSON_SEQUENCE = [
  { id: "code-structure", title: "Lines, expressions, statements and blocks", short: "Code structure" },
  { id: "parts-of-code", title: "Keywords, identifiers, literals, operators and punctuation", short: "Tokens and syntax" },
  { id: "variables", title: "Variables: declaration and initialization", short: "Variables" },
  { id: "assignment", title: "Assignment: changing a variable", short: "Assignment" },
  { id: "conditions", title: "Conditions and comparisons", short: "Conditions" },
  { id: "loops", title: "Loops", short: "Loops" },
  { id: "functions", title: "Functions: parameters, arguments and return", short: "Functions" },
  { id: "program-structure", title: "How a program is laid out", short: "Program layout" },
];

const BY_LANGUAGE = {
  cpp: cppLessons,
  python: pythonLessons,
  javascript: javascriptLessons,
  csharp: csharpLessons,
};

// A language may give a lesson its own title (Python's variables lesson is
// about names and assignment, not declarations).
export function lessonTitle(id, languageId = null) {
  return (languageId && BY_LANGUAGE[languageId]?.[id]?.title) || LESSON_SEQUENCE.find((lesson) => lesson.id === id)?.title || id;
}

export function lessonShortTitle(id, languageId = null) {
  return (languageId && BY_LANGUAGE[languageId]?.[id]?.short) || LESSON_SEQUENCE.find((lesson) => lesson.id === id)?.short || lessonTitle(id, languageId);
}

export function getLesson(languageId, lessonId) {
  const meta = LESSON_SEQUENCE.find((lesson) => lesson.id === lessonId);
  const content = BY_LANGUAGE[languageId]?.[lessonId];
  if (!meta || !content) return null;
  return { ...meta, ...content, languageId };
}

export function listLessons(languageId) {
  return LESSON_SEQUENCE.filter((lesson) => BY_LANGUAGE[languageId]?.[lesson.id]).map((lesson) => ({ ...lesson, title: lessonTitle(lesson.id, languageId), short: lessonShortTitle(lesson.id, languageId) }));
}
