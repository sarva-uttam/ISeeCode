// Exact standard output of each inline practice starter (R6, ui/js/content/
// lessons/practice.js). Python: CPython 3.14.4 (python3 -I), JavaScript:
// Node 24, both recorded 29 October 2026 and re-checked natively by
// Tests/unit/practice.test.mjs; C#: the recorded Try it outputs
// (csharp-lesson-output.mjs), and for the Variables companion the output
// of its two WriteLine calls. The browser tests expect the same from the
// shipped runtimes (Tests/e2e/lesson-practice.spec.mjs).
import { CSHARP_LESSON_OUTPUT } from "./csharp-lesson-output.mjs";

export const PRACTICE_OUTPUT = {
  "python:code-structure:try": "2\n",
  "python:parts-of-code:try": "Big\n10\n",
  "python:variables:try": "Ana 46\n",
  "python:assignment:try": "46\n4\nage is 46\n",
  "python:conditions:try": "10\n",
  "python:loops:try": "1\n2\n3\nDone\n1\n2\n3\n",
  "python:functions:try": "5\n9\nNone\n",
  "python:program-structure:try": "Start\n5\n3.0\n",
  "javascript:code-structure:try": "22\n2\n",
  "javascript:parts-of-code:try": "Big\n10\n",
  "javascript:variables:try": "Ana 46\n",
  "javascript:assignment:try": "46\n4\nage is 46\n",
  "javascript:conditions:try": "10\n",
  "javascript:loops:try": "1\n2\n3\nDone\n1\n2\n3\n",
  "javascript:functions:try": "5\n9\nundefined\n",
  "javascript:program-structure:try": "Start\n5\n",
  ...Object.fromEntries(Object.entries(CSHARP_LESSON_OUTPUT).filter(([id]) => id !== "variables").map(([id, out]) => [`csharp:${id}:try`, out])),
  "csharp:variables:try": "46\n1.75\n",
};
