# CS.C04 — Change a value

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Follow a name before and after assignment.
- **repositoryTopics**: assignment
- **prerequisites**: CS chapters 1–3; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C04.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C04.OPEN.02]: Can pet refer to dog now?

**Bwoo** [CS.C04.OPEN.03]: Follow a name before and after assignment.

**Bloo** [CS.C04.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C04.OPEN.05]: Yes. We can pause whenever you want.

## CS.C04.M01 — A different pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. The later assignment changes the value we use through pet. It does not change the word cat everywhere.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C04.M01.001]: Can pet refer to dog now?

**Bwoo** [CS.C04.M01.002]: Yes.

**Bwoo** [CS.C04.M01.003]: The later assignment changes the value we use through pet.

**Bwoo** [CS.C04.M01.004]: It does not change the word cat everywhere.

**Bloo** [CS.C04.M01.005]: Why is there a word before the name?

**Bwoo** [CS.C04.M01.006]: It tells C# the kind of value this variable holds. string is text and int is a whole number.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C04.M01.007]: Predict the final message, then run.

**Bwoo** [CS.C04.M01.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C04.M01.009]: What should I look for?

**Bwoo** [CS.C04.M01.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Replace dog with another animal and run again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C04.M01.011]: Replace dog with another animal and run again.

**Bloo** [CS.C04.M01.012]: The later assignment changed pet.

**Bwoo** [CS.C04.M01.013]: We saw its later value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Replace dog with another animal and run again.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

string pet = "cat";
pet = "dog";
Console.WriteLine(pet);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'dog\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C04.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **assignment** [CS.C04.M01.WORD.01]: Giving a variable a value.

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

- [CS.C04.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C04.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C04.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C04.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C04.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C04.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C04.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C04.M02 — Before and after

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. The first output happens before the change. A later assignment does not rewrite an earlier result.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C04.M02.001]: Will the first message change too?

**Bwoo** [CS.C04.M02.002]: No.

**Bwoo** [CS.C04.M02.003]: The first output happens before the change.

**Bwoo** [CS.C04.M02.004]: A later assignment does not rewrite an earlier result.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C04.M02.005]: Predict both outputs, then run.

**Bwoo** [CS.C04.M02.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C04.M02.007]: What should I look for?

**Bwoo** [CS.C04.M02.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose two values and inspect which one each output used.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C04.M02.009]: Choose two values and inspect which one each output used.

**Bloo** [CS.C04.M02.010]: The first output used the first value.

**Bwoo** [CS.C04.M02.011]: The later output used the changed value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose two values and inspect which one each output used.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

string pet = "cat";
Console.WriteLine(pet);
pet = "dog";
Console.WriteLine(pet);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\ndog\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C04.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **current value** [CS.C04.M02.WORD.01]: The value reached at this point in the run.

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

- [CS.C04.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C04.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C04.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C04.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C04.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C04.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C04.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C04.M03 — One more apple

3–5 minutes; not a limit, not shown as a timer

**Goal:** Read the old number, add one, then assign the result. The old value helps make the new one.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C04.M03.001]: How can two become three?

**Bwoo** [CS.C04.M03.002]: Read the old number, add one, then assign the result.

**Bwoo** [CS.C04.M03.003]: The old value helps make the new one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C04.M03.004]: Predict the new count, then run.

**Bwoo** [CS.C04.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C04.M03.006]: What should I look for?

**Bwoo** [CS.C04.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Start at three instead of two. Keep adding one.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C04.M03.008]: Start at three instead of two. Keep adding one.

**Bloo** [CS.C04.M03.009]: We read the old count first.

**Bwoo** [CS.C04.M03.010]: The result became the new count.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Start at three instead of two. Keep adding one.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

int count = 2;
count = count + 1;
Console.WriteLine(count);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C04.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **operator** [CS.C04.M03.WORD.01]: A mark that performs an operation, such as plus.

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

- [CS.C04.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C04.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C04.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C04.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C04.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C04.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C04.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C04.M04 — Two different names

3–5 minutes; not a limit, not shown as a timer

**Goal:** These are two separate small number variables. Changing apples does not assign a new number to pears.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C04.M04.001]: Does changing apples change pears?

**Bwoo** [CS.C04.M04.002]: These are two separate small number variables.

**Bwoo** [CS.C04.M04.003]: Changing apples does not assign a new number to pears.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C04.M04.004]: Predict both counts, then run.

**Bwoo** [CS.C04.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C04.M04.006]: What should I look for?

**Bwoo** [CS.C04.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change only pears and inspect which output changes.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C04.M04.008]: Change only pears and inspect which output changes.

**Bloo** [CS.C04.M04.009]: Different names can track separate information.

**Bwoo** [CS.C04.M04.010]: We changed only one here.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change only pears and inspect which output changes.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

int apples = 2;
int pears = 1;
apples = 3;
Console.WriteLine(apples);
Console.WriteLine(pears);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n1\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C04.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **declaration** [CS.C04.M04.WORD.01]: Introducing a variable in languages that use declarations.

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

- [CS.C04.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C04.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C04.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C04.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C04.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C04.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C04.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C04.M05 — Find the changed name

3–5 minutes; not a limit, not shown as a timer

**Goal:** The changed value went to another name. Read the spelling at each assignment before changing anything.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C04.M05.001]: Why did our pet stay a cat?

**Bwoo** [CS.C04.M05.002]: The changed value went to another name.

**Bwoo** [CS.C04.M05.003]: Read the spelling at each assignment before changing anything.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C04.M05.004]: Run the valid example. Change the second assignment to pet, then run again.

**Bwoo** [CS.C04.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C04.M05.006]: What should I look for?

**Bwoo** [CS.C04.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep two names if that is your intention; explain which name each output reads.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C04.M05.008]: Keep two names if that is your intention; explain which name each output reads.

**Bloo** [CS.C04.M05.009]: This program ran but surprised us.

**Bwoo** [CS.C04.M05.010]: Reading the names helped explain why.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Keep two names if that is your intention; explain which name each output reads.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

string pet = "cat";
string pets = "dog";
Console.WriteLine(pet);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C04.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **bug** [CS.C04.M05.WORD.01]: A problem in code that makes it behave differently from what we intend.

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

- [CS.C04.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C04.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C04.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C04.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C04.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C04.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C04.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C04.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C04.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C04.CLOSE.03]: Yes. You can replay this chapter when you want.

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
