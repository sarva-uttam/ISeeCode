// Examples offered from the editor. Most reuse lesson code so terminology
// matches; each states what ISeeCode can do with it.

import { getLesson, listLessons } from "./lessons/index.js";
import { runAvailability } from "../catalogues/index.js";

const PRACTICE = {
  cpp: { title: "Practice: finish the declaration", code: "int age =" },
  python: { title: "Practice: finish the if statement", code: "age = 20\nif age >= 18" },
  javascript: { title: "Practice: finish the declaration", code: "let age =" },
  csharp: { title: "Practice: finish the output line", code: 'Console.WriteLine("Hello")' },
};

export function getExamples(languageId) {
  const runnable = runAvailability(languageId).available;
  const fromLessons = listLessons(languageId).map((lesson) => ({
    id: `lesson:${lesson.id}`,
    title: lesson.title,
    code: getLesson(languageId, lesson.id).tryCode,
    status: runnable ? "Explainable · runnable" : "Explainable · not runnable yet",
  }));
  const practice = PRACTICE[languageId];
  return [
    ...fromLessons,
    { id: "practice", title: practice.title, code: practice.code, status: "Incomplete on purpose · for practice" },
  ];
}
