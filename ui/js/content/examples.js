// Example programs, most reusing lesson code so terminology matches; each
// states what ISeeCode can do with it. The workspace no longer offers them
// (WORKSPACE-HELP-REFINEMENT: examples come from Lessons' Try it); the tests'
// program-input cases still read them.

import { getLesson, listLessons } from "./lessons/index.js";
import { runAvailability } from "../catalogues/index.js";

const PRACTICE = {
  cpp: { title: "Practice: finish the declaration", code: "int age =" },
  python: { title: "Practice: finish the if statement", code: "age = 20\nif age >= 18" },
  javascript: { title: "Practice: finish the declaration", code: "let age =" },
  csharp: { title: "Practice: finish the output line", code: 'Console.WriteLine("Hello")' },
};

// Stage 8C: a program that reads input, for the languages whose Run takes
// program input. The first line says what to type; nothing is filled in.
const INPUT_EXAMPLES = {
  python: {
    title: "Input: read a name and an age",
    code: '# Type a name and an age into Program input, one per line, then press Run.\nname = input("Name? ")\nage = int(input("Age? "))\nprint("Hello,", name)\nprint("Next year you will be", age + 1)\n',
  },
  csharp: {
    title: "Input: read a name and an age",
    code: '// Type a name and an age into Program input, one per line, then press Run.\nusing System;\n\nConsole.Write("Name? ");\nstring name = Console.ReadLine();\nConsole.Write("Age? ");\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine("Hello, " + name);\nConsole.WriteLine("Next year you will be " + (age + 1));\n',
  },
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
  const reading = INPUT_EXAMPLES[languageId];
  return [
    ...fromLessons,
    ...(reading && runnable ? [{ id: "input", title: reading.title, code: reading.code, status: "Explainable · runnable · reads Program input" }] : []),
    { id: "practice", title: practice.title, code: practice.code, status: "Incomplete on purpose · for practice" },
  ];
}

// The example offered by the empty editor and the empty Meaning panel
// (FRONTEND-FINAL-A): the complete "parts of code" lesson program, which
// prints its result (lesson tests check that it runs, and for C++ that it
// compiles). For C++ it is for exploring with Explain.
export function starterExample(languageId) {
  const lesson = getLesson(languageId, "parts-of-code");
  return { title: lesson.title, code: lesson.tryCode, runnable: runAvailability(languageId).available };
}
