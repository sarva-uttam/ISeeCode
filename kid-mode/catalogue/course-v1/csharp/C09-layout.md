# CS.C09 — Read the whole small program

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Connect source arrangement to execution order.
- **repositoryTopics**: program-structure, code-structure, parts-of-code
- **prerequisites**: CS chapters 1–8; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C09.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C09.OPEN.02]: Which part prepares our helper?

**Bwoo** [CS.C09.OPEN.03]: Connect source arrangement to execution order.

**Bloo** [CS.C09.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C09.OPEN.05]: Yes. We can pause whenever you want.

## CS.C09.M01 — Find the pieces

3–5 minutes; not a limit, not shown as a timer

**Goal:** A complete example can contain setup, a helper definition and the instructions that use it. They have different jobs.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C09.M01.001]: Which part prepares our helper?

**Bwoo** [CS.C09.M01.002]: A complete example can contain setup, a helper definition and the instructions that use it.

**Bwoo** [CS.C09.M01.003]: They have different jobs.

**Bloo** [CS.C09.M01.004]: Do we need to write Main here?

**Bwoo** [CS.C09.M01.005]: Not in this program form. C# follows these top-level instructions.

**Bwoo** [CS.C09.M01.006]: using System lets us write Console. It does not show a message by itself.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C09.M01.007]: Point to each part, then run or inspect the complete example.

**Bwoo** [CS.C09.M01.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C09.M01.009]: What should I look for?

**Bwoo** [CS.C09.M01.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the message in the helper, keeping the program structure.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C09.M01.011]: Change the message in the helper, keeping the program structure.

**Bloo** [CS.C09.M01.012]: Different parts have different jobs.

**Bwoo** [CS.C09.M01.013]: We can find each part in the code.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the message in the helper, keeping the program structure.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

greet();

void greet()
{
    Console.WriteLine("Hi!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hi!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C09.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **definition** [CS.C09.M01.WORD.01]: Code that describes a named thing, such as a function.

### Teacher accuracy and recovery

- Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- The program ran. Let’s compare the instruction with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- You stopped the program. You can try again when you are ready.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CS.C09.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C09.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C09.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C09.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C09.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C09.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C09.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C09.M02 — Where does the work begin?

3–5 minutes; not a limit, not shown as a timer

**Goal:** Source arrangement is not always execution order. Follow the highlighted starting instruction for this language.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C09.M02.001]: Does every first line run first?

**Bwoo** [CS.C09.M02.002]: Source arrangement is not always execution order.

**Bwoo** [CS.C09.M02.003]: Follow the highlighted starting instruction for this language.

**Bloo** [CS.C09.M02.004]: Do we need to write Main here?

**Bwoo** [CS.C09.M02.005]: Not in this program form. C# follows these top-level instructions.

**Bwoo** [CS.C09.M02.006]: using System lets us write Console. It does not show a message by itself.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C09.M02.007]: Predict Start then Hi, then run or inspect.

**Bwoo** [CS.C09.M02.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C09.M02.009]: What should I look for?

**Bwoo** [CS.C09.M02.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change Start to Ready. Keep the helper call after it.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C09.M02.011]: Change Start to Ready. Keep the helper call after it.

**Bloo** [CS.C09.M02.012]: We found the starting work.

**Bwoo** [CS.C09.M02.013]: The helper body ran when called.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change Start to Ready. Keep the helper call after it.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine("Start");
greet();

void greet()
{
    Console.WriteLine("Hi!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Start\nHi!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C09.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **entry point** [CS.C09.M02.WORD.01]: Where execution begins in this program form.

### Teacher accuracy and recovery

- Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- The program ran. Let’s compare the instruction with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- You stopped the program. You can try again when you are ready.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CS.C09.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C09.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C09.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C09.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C09.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C09.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C09.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C09.M03 — Which lines belong together?

3–5 minutes; not a limit, not shown as a timer

**Goal:** A block groups instructions. This language uses indentation or braces to show that group.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C09.M03.001]: How do we know what belongs to if?

**Bwoo** [CS.C09.M03.002]: A block groups instructions.

**Bwoo** [CS.C09.M03.003]: This language uses indentation or braces to show that group.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C09.M03.004]: Find the two grouped messages and the message after the group. Run.

**Bwoo** [CS.C09.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C09.M03.006]: What should I look for?

**Bwoo** [CS.C09.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Make the condition false. The message after the group still appears.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C09.M03.008]: Make the condition false. The message after the group still appears.

**Bloo** [CS.C09.M03.009]: The group belonged to the choice.

**Bwoo** [CS.C09.M03.010]: The later instruction was outside it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Make the condition false. The message after the group still appears.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

if (true)
{
    Console.WriteLine("One");
    Console.WriteLine("Two");
}
Console.WriteLine("After");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'One\nTwo\nAfter\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C09.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **block** [CS.C09.M03.WORD.01]: A group of instructions treated together.

### Teacher accuracy and recovery

- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- The program ran. Let’s compare the instruction with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- You stopped the program. You can try again when you are ready.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CS.C09.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C09.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C09.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C09.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C09.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C09.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C09.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C09.M04 — Meet the pieces of a line

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. A name, a written value and an operator have different jobs. Keywords are reserved words with language meanings.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C09.M04.001]: Are all these words the same kind?

**Bwoo** [CS.C09.M04.002]: No.

**Bwoo** [CS.C09.M04.003]: A name, a written value and an operator have different jobs.

**Bwoo** [CS.C09.M04.004]: Keywords are reserved words with language meanings.

**Bloo** [CS.C09.M04.005]: Why is there a word before the name?

**Bwoo** [CS.C09.M04.006]: It tells C# the kind of value this variable holds. string is text and int is a whole number.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C09.M04.007]: Point to the name, number and assignment mark. Run the example.

**Bwoo** [CS.C09.M04.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C09.M04.009]: What should I look for?

**Bwoo** [CS.C09.M04.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose a different name and update every use. Do not use a reserved keyword.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C09.M04.011]: Choose a different name and update every use. Do not use a reserved keyword.

**Bloo** [CS.C09.M04.012]: The pieces had different jobs.

**Bwoo** [CS.C09.M04.013]: Together they formed an instruction.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose a different name and update every use. Do not use a reserved keyword.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

int count = 2;
Console.WriteLine(count);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '2\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C09.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **token** [CS.C09.M04.WORD.01]: A small meaningful piece of code.
- **keyword** [CS.C09.M04.WORD.02]: A reserved word with a language meaning.

### Teacher accuracy and recovery

- string declares text and int declares a small whole-number variable. Its declared type limits assignments. Explain this before expecting the child to choose a declaration.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- The program ran. Let’s compare the instruction with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- You stopped the program. You can try again when you are ready.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CS.C09.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C09.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C09.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C09.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C09.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C09.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C09.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C09.M05 — Follow a call and come back

3–5 minutes; not a limit, not shown as a timer

**Goal:** At a call, follow the helper body. When it finishes, continue after the call. This is a teaching trace, not a recorded debugger.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C09.M05.001]: Where do we go after the helper?

**Bwoo** [CS.C09.M05.002]: At a call, follow the helper body.

**Bwoo** [CS.C09.M05.003]: When it finishes, continue after the call.

**Bwoo** [CS.C09.M05.004]: This is a teaching trace, not a recorded debugger.

**Bloo** [CS.C09.M05.005]: Do we need to write Main here?

**Bwoo** [CS.C09.M05.006]: Not in this program form. C# follows these top-level instructions.

**Bwoo** [CS.C09.M05.007]: using System lets us write Console. It does not show a message by itself.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C09.M05.008]: Predict Before, Hi, After. Run or inspect and compare.

**Bwoo** [CS.C09.M05.009]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C09.M05.010]: What should I look for?

**Bwoo** [CS.C09.M05.011]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Move the call after After and predict the order.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C09.M05.012]: Move the call after After and predict the order.

**Bloo** [CS.C09.M05.013]: The call visited the helper.

**Bwoo** [CS.C09.M05.014]: Then execution continued in the caller.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Move the call after After and predict the order.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine("Before");
greet();
Console.WriteLine("After");

void greet()
{
    Console.WriteLine("Hi!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Before\nHi!\nAfter\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C09.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **trace** [CS.C09.M05.WORD.01]: Following the steps of an example to explain its behaviour.

### Teacher accuracy and recovery

- Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- The program ran. Let’s compare the instruction with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- You stopped the program. You can try again when you are ready.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CS.C09.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C09.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C09.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C09.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C09.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C09.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C09.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C09.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C09.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C09.CLOSE.03]: Yes. You can replay this chapter when you want.

## Local review card

{
  "title": "Today I met",
  "source": "Snapshot of the child’s actual current source and matching source/input revision result; if stale, label it and offer a fresh run where supported.",
  "cpp": "Show predicted output labelled as such; do not turn native teacher results into child browser output.",
  "actions": [
    "Play again: preserve work; open a separate copy only with consent.",
    "Show a grown-up: local on-screen review only; no upload, account or external message.",
    "Next chapter: navigate only when that chapter is actually implemented and available."
  ],
  "wordCards": "Vocabulary encountered, not proof of understanding; session-only by default."
}

## Media and lifecycle

{
  "characters": "Owner-supplied Bwoo and Bloo; waist-up, opposite sides; visible only during active teaching. Idle garden exception is separate.",
  "audio": "Every utterance has a recording ID. No recordings supplied. Optional TTS is a proposed later implementation, never claimed available.",
  "motion": "No required sound or celebration; optional gentle acknowledgement only if supplied and motion preference permits."
}

{
  "pause": "Pause progression/media and remove dimming; keep source and message position.",
  "replay": "Replay current beat captions; never insert, run, reset or create a document again.",
  "exit": "Remove teaching characters and overlays, preserve work and return idle Chat.",
  "history": "Keep message order; a tap reveals one message, never bypassing a required action.",
  "storage": "No accounts, tracking, streaks, stored reward collection or new progress persistence in this content package."
}
