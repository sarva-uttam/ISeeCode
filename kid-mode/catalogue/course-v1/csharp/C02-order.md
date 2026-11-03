# CS.C02 — One instruction, then another

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Follow the order of two instructions.
- **repositoryTopics**: code-structure
- **prerequisites**: CS chapters 1–1; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C02.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C02.OPEN.02]: Which message will we see first?

**Bwoo** [CS.C02.OPEN.03]: Follow the order of two instructions.

**Bloo** [CS.C02.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C02.OPEN.05]: Yes. We can pause whenever you want.

## CS.C02.M01 — Two little messages

3–5 minutes; not a limit, not shown as a timer

**Goal:** These two output instructions run in order. Look from the first instruction to the next.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C02.M01.001]: Which message will we see first?

**Bwoo** [CS.C02.M01.002]: These two output instructions run in order.

**Bwoo** [CS.C02.M01.003]: Look from the first instruction to the next.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C02.M01.004]: Predict both messages in order, then run.

**Bwoo** [CS.C02.M01.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C02.M01.006]: What should I look for?

**Bwoo** [CS.C02.M01.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose two different greetings and keep their order.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C02.M01.008]: Choose two different greetings and keep their order.

**Bloo** [CS.C02.M01.009]: The first instruction showed its message first.

**Bwoo** [CS.C02.M01.010]: The next came after it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose two different greetings and keep their order.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine("Hello!");
Console.WriteLine("Goodbye!");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\nGoodbye!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C02.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **sequence** [CS.C02.M01.WORD.01]: An order of steps.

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

- [CS.C02.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C02.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C02.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C02.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C02.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C02.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C02.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C02.M02 — Swap the order

3–5 minutes; not a limit, not shown as a timer

**Goal:** Moving an instruction can change when its message appears. Keep each instruction complete.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C02.M02.001]: What if we move this instruction?

**Bwoo** [CS.C02.M02.002]: Moving an instruction can change when its message appears.

**Bwoo** [CS.C02.M02.003]: Keep each instruction complete.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C02.M02.004]: Swap the two output instructions, predict, then run.

**Bwoo** [CS.C02.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C02.M02.006]: What should I look for?

**Bwoo** [CS.C02.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Any two messages are fine. Compare the order before and after.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C02.M02.008]: Any two messages are fine. Compare the order before and after.

**Bloo** [CS.C02.M02.009]: The same messages can appear in a different order.

**Bwoo** [CS.C02.M02.010]: Their instruction order matters.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Any two messages are fine. Compare the order before and after.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine("Goodbye!");
Console.WriteLine("Hello!");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Goodbye!\nHello!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C02.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **statement** [CS.C02.M02.WORD.01]: An instruction that forms part of a program.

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

- [CS.C02.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C02.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C02.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C02.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C02.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C02.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C02.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C02.M03 — A note for people

3–5 minutes; not a limit, not shown as a timer

**Goal:** A comment is a note in the code. This comment does not show a message in Output.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C02.M03.001]: Can I leave myself a note?

**Bwoo** [CS.C02.M03.002]: A comment is a note in the code.

**Bwoo** [CS.C02.M03.003]: This comment does not show a message in Output.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C02.M03.004]: Find the comment, change its words, then run.

**Bwoo** [CS.C02.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C02.M03.006]: What should I look for?

**Bwoo** [CS.C02.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Write a different note. The displayed message should stay the same.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C02.M03.008]: Write a different note. The displayed message should stay the same.

**Bloo** [CS.C02.M03.009]: People can read the note.

**Bwoo** [CS.C02.M03.010]: This program does not run it as an instruction.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Write a different note. The displayed message should stay the same.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

// A note for people
Console.WriteLine("Hello!");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C02.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **comment** [CS.C02.M03.WORD.01]: A note in code that is not executed.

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

- [CS.C02.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C02.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C02.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C02.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C02.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C02.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C02.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C02.M04 — Let the program add

3–5 minutes; not a limit, not shown as a timer

**Goal:** This example adds two small numbers before showing the result. The plus sign asks for addition.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C02.M04.001]: Can it show a number?

**Bwoo** [CS.C02.M04.002]: This example adds two small numbers before showing the result.

**Bwoo** [CS.C02.M04.003]: The plus sign asks for addition.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C02.M04.004]: Predict two plus one, then run.

**Bwoo** [CS.C02.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C02.M04.006]: What should I look for?

**Bwoo** [CS.C02.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change one number to another from zero to five and predict again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C02.M04.008]: Change one number to another from zero to five and predict again.

**Bloo** [CS.C02.M04.009]: The calculation made a value.

**Bwoo** [CS.C02.M04.010]: The output instruction showed it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change one number to another from zero to five and predict again.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine(2 + 1);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C02.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **expression** [CS.C02.M04.WORD.01]: Code that works out a value.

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

- [CS.C02.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C02.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C02.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C02.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C02.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C02.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C02.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C02.M05 — One complete instruction

3–5 minutes; not a limit, not shown as a timer

**Goal:** Not always. In this course we usually put one simple instruction on each line so it is easier to read.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C02.M05.001]: Does every new line mean a new instruction?

**Bwoo** [CS.C02.M05.002]: Not always.

**Bwoo** [CS.C02.M05.003]: In this course we usually put one simple instruction on each line so it is easier to read.

**Bloo** [CS.C02.M05.004]: Why do the big letters matter?

**Bwoo** [CS.C02.M05.005]: Console.WriteLine has that exact spelling. It is a method that writes a line.

**Bwoo** [CS.C02.M05.006]: The dot reaches WriteLine. The semicolon ends this instruction.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C02.M05.007]: Point to the whole output instruction, then run the complete example.

**Bwoo** [CS.C02.M05.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C02.M05.009]: What should I look for?

**Bwoo** [CS.C02.M05.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep the punctuation. Change only the message.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C02.M05.011]: Keep the punctuation. Change only the message.

**Bloo** [CS.C02.M05.012]: A line helps us read.

**Bwoo** [CS.C02.M05.013]: The language rules decide where an instruction ends.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Keep the punctuation. Change only the message.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

Console.WriteLine("Hello!");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C02.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **punctuation** [CS.C02.M05.WORD.01]: Marks that help give code its structure.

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

- [CS.C02.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C02.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C02.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C02.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C02.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C02.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C02.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C02.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C02.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C02.CLOSE.03]: Yes. You can replay this chapter when you want.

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
