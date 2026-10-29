// Inline lesson practice (R6): the program each lesson offers to edit and
// run in place, and one instruction for it. The audit (docs/product/
// R6-INLINE-PRACTICE.md) checked every lesson's Try it program:
// - "try": the lesson's own Try it program (lesson.tryCode), unchanged: a
//   complete program in the lesson's language that prints something.
// - "companion": the Try it program is complete but prints nothing, so a
//   run would show no output; the companion is that same program with
//   output lines added (the lesson's Try it program itself is untouched).
// None of these programs reads input. C++ lessons have no practice: C++
// can't be run here yet (runAvailability); they keep their Try it program
// and Try it in the editor.
//
// Each example has a stable id: language:lesson:try. Lessons have one
// practice example each (the id leaves room for more).

import { getLesson } from "./index.js";

const P = {
  python: {
    "code-structure": { from: "try", instruction: "Change score = 12 to score = 8, then run it again: level stays 1, because the if block doesn't run." },
    "parts-of-code": { from: "try", instruction: "Change price = 5 to price = 3 and run it: Big is no longer printed." },
    variables: {
      from: "companion",
      code: 'age = 45\nage = 46\nname = "Ana"\nprint(name, age)',
      instruction: "Give age a third value on a new line before the print, then run it to see which value is printed.",
    },
    assignment: { from: "try", instruction: "Change count += 2 to count += 5, then run it to see the new count." },
    conditions: { from: "try", instruction: "Try age = 70, then age = 10, and run it each time to see which price is chosen." },
    loops: { from: "try", instruction: "Change range(1, 4) to range(1, 6) and run it: the for loop prints two more numbers." },
    functions: { from: "try", instruction: "Change add(2, 3) to add(10, 20) and run it. Notice what print(shown) prints, since show_sum returns nothing." },
    "program-structure": { from: "try", instruction: "Call add with other numbers, then run it: the last line prints the square root of the new total + 4." },
  },
  javascript: {
    "code-structure": {
      from: "companion",
      code: "let price = 4;\nlet total = price * 3\n  + 10;\nlet score = 12;\nlet level = 1;\nif (score > 10) {\n  level = 2;\n  score = 0;\n}\nconsole.log(total);\nconsole.log(level);",
      instruction: "Change score = 12 to score = 8, then run it again: level stays 1, because the block doesn't run.",
    },
    "parts-of-code": { from: "try", instruction: "Change price = 5 to price = 3 and run it: Big is no longer printed." },
    variables: {
      from: "companion",
      code: 'let age = 45;\nage = 46;\nconst name = "Ana";\nconsole.log(name, age);',
      instruction: 'Try giving name a new value with name = "Bo"; and run it: a const can\'t be assigned again, so the run stops with an error.',
    },
    assignment: { from: "try", instruction: "Change count += 2 to count += 5, then run it to see the new count." },
    conditions: { from: "try", instruction: "Try age = 12 and run it to see the other price." },
    loops: { from: "try", instruction: "Change count <= 3 to count <= 5 and run it: the while loop prints two more numbers." },
    functions: { from: "try", instruction: "Change add(2, 3) to add(10, 20) and run it. Notice what console.log(shown) prints, since showSum returns nothing." },
    "program-structure": { from: "try", instruction: "Call add with other numbers, then run it to see the new total." },
  },
  csharp: {
    "code-structure": { from: "try", instruction: "Change score = 12 to score = 8, then run it again: level stays 1, because the if block doesn't run." },
    "parts-of-code": { from: "try", instruction: "Change price = 5 to price = 3 and run it: Big is no longer printed." },
    variables: {
      from: "companion",
      code: "using System;\n\nint age = 45;\nage = 46;\ndouble height = 1.75;\nConsole.WriteLine(age);\nConsole.WriteLine(height);",
      instruction: 'Try age = "old"; and run it: the compiler refuses, because age holds whole numbers.',
    },
    assignment: { from: "try", instruction: "Change count += 2 to count += 5, then run it to see the new count." },
    conditions: { from: "try", instruction: "Try age = 12 and run it to see the other price." },
    loops: { from: "try", instruction: "Change Console.Write(count) to Console.WriteLine(count) and run it: each number gets its own line." },
    functions: { from: "try", instruction: "Change Add(2, 3) to Add(10, 20) and run it to see the new total." },
    "program-structure": { from: "try", instruction: "Call Add with other numbers, then run it to see the new total." },
  },
};

// The practice example for a lesson, or null (C++, or a lesson without one).
// { id, languageId, lessonId, starter, instruction, from }
export function getPractice(languageId, lessonId) {
  const entry = P[languageId]?.[lessonId];
  const lesson = getLesson(languageId, lessonId);
  if (!entry || !lesson) return null;
  const starter = entry.from === "try" ? lesson.tryCode : entry.code;
  return { id: `${languageId}:${lessonId}:try`, languageId, lessonId, starter, instruction: entry.instruction, from: entry.from };
}

// Every practice example, for the audit and its tests.
export function listPractice() {
  return Object.entries(P).flatMap(([languageId, lessons]) => Object.keys(lessons).map((lessonId) => getPractice(languageId, lessonId)));
}
