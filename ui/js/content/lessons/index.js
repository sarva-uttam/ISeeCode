// Structure and terminology lessons. The lesson sequence is shared; each
// language supplies its own examples, labels and theory.

import { cppLessons } from "./cpp.js";
import { pythonLessons } from "./python.js";
import { javascriptLessons } from "./javascript.js";
import { csharpLessons } from "./csharp.js";

export const LESSON_SEQUENCE = [
  { id: "code-structure", title: "Lines, expressions, statements and blocks" },
  { id: "parts-of-code", title: "Keywords, identifiers, literals, operators and punctuation" },
  { id: "variables", title: "Variables: declaration and initialization" },
  { id: "assignment", title: "Assignment: changing a variable" },
  { id: "conditions", title: "Conditions and comparisons" },
  { id: "loops", title: "Loops" },
  { id: "functions", title: "Functions: parameters, arguments and return" },
  { id: "program-structure", title: "How a program is laid out" },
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

export function getLesson(languageId, lessonId) {
  const meta = LESSON_SEQUENCE.find((lesson) => lesson.id === lessonId);
  const content = BY_LANGUAGE[languageId]?.[lessonId];
  if (!meta || !content) return null;
  return { ...meta, ...content, languageId };
}

export function listLessons(languageId) {
  return LESSON_SEQUENCE.filter((lesson) => BY_LANGUAGE[languageId]?.[lesson.id]).map((lesson) => ({ ...lesson, title: lessonTitle(lesson.id, languageId) }));
}
