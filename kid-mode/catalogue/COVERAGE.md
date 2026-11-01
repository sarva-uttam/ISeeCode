# Complete coverage map — outlines, not finished scripts

Baseline: the actual shared LESSON_SEQUENCE in ui/js/content/lessons/index.js at f99544d.
Each of the following eight IDs exists for Python, JavaScript, C# and C++.

The first child-facing route is deliberately different from the Normal catalogue order. A beginner needs a message to inspect before a taxonomy of tokens. All existing topics remain mapped.

## Python small lessons

| Existing topic ID | Child-facing purpose | Small lessons within the topic | Teaching caution |
|---|---|---|---|
| code-structure | Make a message; then put two messages in order | P01 Say hello; P02 Change your message; P03 One line, then another; P04 Small calculations | Introduce Output before statement/expression vocabulary. Later compare a calculation with the instruction that shows its result. |
| parts-of-code | Meet the little pieces | P05 Words and marks; P06 Notes for people; P07 Spot a missing mark | Name only pieces already encountered: print, message text, round brackets, quotes; comments later. Formal token categories are optional deeper steps, not the opening screen. |
| variables | Give a value a name | P08 A name for a pet; P09 Name or message?; P10 Text and numbers | Separate quoted text from a name referring to a value. Introduce type vocabulary only after contrasting examples. |
| assignment | Change what a name refers to | P11 Change the pet; P12 Before and after; P13 Add one | First show two assignments and two outputs. Only introduce reading the old value to compute a new one after simple addition is comfortable. |
| conditions | Let the program check | P14 Same or different?; P15 A choice; P16 Another choice | Teach comparison before if, then else. Indentation or braces get their own supported step. Never call = and == interchangeable. |
| loops | Do a little thing again | P17 Repeat a message; P18 How many times?; P19 The numbers in a loop; P20 Stop at the right time | Teach fixed repetition before changing counters or while. Explain Python range starting at zero before printing its index. Check safe termination in while. |
| functions | Give instructions a name | P21 Make a greeting; P22 Use it again; P23 Give it a message; P24 Give a result back | Separate definition/call, parameter/argument and return/output across different lessons. No four-term vocabulary dump. |
| program-structure | See how the pieces fit | P25 Put a small program together; P26 Follow a call; P27 A whole program of your own | Revisit already learned concepts. Explain language-specific entry points and setup accurately. Do not front-load a compiler lecture. |

P01 is fully scripted in [python/P01-HELLO.md](python/P01-HELLO.md). P02–P27 are outlines, not completed scripts. Authors must check dependencies; a child can stop after any small lesson. Split further if a step introduces too much.

## Four-language coverage matrix

| Existing topic | Python | JavaScript | C# | C++ |
|---|---|---|---|---|
| code-structure | Planned; P01 drafted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| parts-of-code | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| variables | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| assignment | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| conditions | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| loops | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| functions | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |
| program-structure | Planned; not scripted | Planned; not scripted | Planned; not scripted | Planned; Explain only; not scripted |

## JavaScript adaptation notes

Start with console.log("Hello!"). Teach the complete spelling as the message-showing instruction before decomposing console and the dot. Never claim log is a keyword. Add semicolons consistently as this course's style; do not claim every JavaScript statement requires one.

Use let for values that will change. Teach declaration separately from later assignment. Do not introduce var/hoisting or const/rebinding distinctions before the basic name/value example is secure. Formal coverage may add them as later small lessons.

Prefer === for initial comparisons and explain that it checks without converting kinds. Do not silently translate Python == into JavaScript == and hide coercion. Braces group a block. for headers need separate support for start/check/change; no pasted unexplained triple header.

Functions: show declaration then call, later one parameter, later return. A value returned from a call is not automatically printed. Program layout uses top-level code; do not invent a mandatory main.

## C# adaptation notes

Use the runtime-supported top-level program shape with using System; and Console.WriteLine("Hello!");. Explain setup as “This line makes the System names available”; revisit the namespace later. Do not imply using executes the message. The semicolon ends this instruction.

Introduce string for text and int for small whole numbers in separate steps. Say these declarations choose the kind of value a variable can hold. Keep bool and comparisons for their own lesson. Never say all C# values are strings or that Console is a keyword.

Braces, semicolons and type declarations add reading work; spend small lessons on them rather than presenting a Python-length timeline as equivalent. Use only small safe arithmetic initially.

Functions use a real supported C# form, such as local functions in top-level code. Teach calls before parameters and return. Returning a value is distinct from Console.WriteLine. Do not incorrectly insist every C# source must contain a visibly written Main method.

## C++ adaptation notes

Opening child wording: “We can look at this C++ code together. This page cannot run C++ yet.” Offer an obvious route back to a runnable language, without treating C++ as broken.

Use a complete program with #include <iostream>, int main(), braces and std::cout. Explain the setup in short revisit-able steps; do not pretend the child must understand everything to inspect the message. Keep std:: explicit.

Keep predicted output labelled “What this program would show”. Explain and source highlighting are the real available actions. Never require Run, animate a fabricated execution result or claim an observed run.

Variables distinguish declaration and later assignment. Use small int and std::string examples with required includes. Comparison uses ==, assignment uses =. Fixed repetition comes before complex loop conditions. A complete function example defines helpers before main or declares them first; do not show a standalone function call at file scope as runnable C++.

return 0 from main reports successful completion; it does not print zero. Show return from helper functions separately. Avoid pointers, manual memory and templates in the beginner route; those are not hidden prerequisites.

## Expansion checklist for each language

Write a language-specific hello lesson, message-change lesson and order lesson before adapting names, assignments, choices, loops, functions and program layout. Carry every original topic into its own checked small lessons. Do not label a translation complete because the topic has a row here.

Every adaptation needs new exact code, source offsets/highlights, error cases, runtime evidence where supported, dialogue, recordings inventory and supported-answer checks. Language-specific syntax cannot be delegated to the child's guesswork.

## Later depth within existing topics

The normal lessons contain finer distinctions. Keep a traceability list while authoring: expressions/statements/blocks; token categories and punctuation; declaration/initialization/type; reassignment and scope; comparisons/branches; loop control; arguments/parameters/return/local names; file structure and entry point.

Those distinctions are coverage obligations for later small lessons, not permission to load them all into the first lesson. The outlines here do not yet close that detailed traceability work.
