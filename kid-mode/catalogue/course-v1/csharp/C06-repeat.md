# CS.C06 — Do a small thing again

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Recognise each repeated action separately.
- **repositoryTopics**: loops
- **prerequisites**: CS chapters 1–5; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C06.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C06.OPEN.02]: Must I write the same message three times?

**Bwoo** [CS.C06.OPEN.03]: Recognise each repeated action separately.

**Bloo** [CS.C06.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C06.OPEN.05]: Yes. We can pause whenever you want.

## CS.C06.M01 — Three little hops

3–5 minutes; not a limit, not shown as a timer

**Goal:** A loop can repeat the same instruction. This loop is set up to show Hop three times.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C06.M01.001]: Must I write the same message three times?

**Bwoo** [CS.C06.M01.002]: A loop can repeat the same instruction.

**Bwoo** [CS.C06.M01.003]: This loop is set up to show Hop three times.

**Bloo** [CS.C06.M01.004]: What happens before each turn?

**Bwoo** [CS.C06.M01.005]: The check asks whether i is less than three. After each body, the update adds one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C06.M01.006]: Predict the number of lines, then run.

**Bwoo** [CS.C06.M01.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C06.M01.008]: What should I look for?

**Bwoo** [CS.C06.M01.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the repeat count to two. Count the actual output lines.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C06.M01.010]: Change the repeat count to two. Count the actual output lines.

**Bloo** [CS.C06.M01.011]: One body ran several times.

**Bwoo** [CS.C06.M01.012]: Each run produced one message.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the repeat count to two. Count the actual output lines.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

for (int i = 0; i < 3; i = i + 1)
{
    Console.WriteLine("Hop!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hop!\nHop!\nHop!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C06.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **loop** [CS.C06.M01.WORD.01]: Code that repeats a group of instructions.

### Teacher accuracy and recovery

- The for header starts int i = 0, checks i < 3 before each turn, then updates i after the body. Braces group the body. Do not ask for an unexplained whole-header transcription.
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

- [CS.C06.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C06.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C06.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C06.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C06.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C06.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C06.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C06.M02 — Choose how many

3–5 minutes; not a limit, not shown as a timer

**Goal:** The repeat count controls how often this body runs. Change only that count first.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C06.M02.001]: What if we want only two?

**Bwoo** [CS.C06.M02.002]: The repeat count controls how often this body runs.

**Bwoo** [CS.C06.M02.003]: Change only that count first.

**Bloo** [CS.C06.M02.004]: What happens before each turn?

**Bwoo** [CS.C06.M02.005]: The check asks whether i is less than three. After each body, the update adds one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C06.M02.006]: Change three to two in the loop limit, predict, then run.

**Bwoo** [CS.C06.M02.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C06.M02.008]: What should I look for?

**Bwoo** [CS.C06.M02.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try one or zero. Zero repeats produce no Hop lines.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C06.M02.010]: Try one or zero. Zero repeats produce no Hop lines.

**Bloo** [CS.C06.M02.011]: Changing the count changed the repetitions.

**Bwoo** [CS.C06.M02.012]: Zero repeats can be intentional.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try one or zero. Zero repeats produce no Hop lines.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

for (int i = 0; i < 2; i = i + 1)
{
    Console.WriteLine("Hop!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hop!\nHop!\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C06.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **iteration** [CS.C06.M02.WORD.01]: One pass through a loop body.

### Teacher accuracy and recovery

- The for header starts int i = 0, checks i < 3 before each turn, then updates i after the body. Braces group the body. Do not ask for an unexplained whole-header transcription.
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

- [CS.C06.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C06.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C06.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C06.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C06.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C06.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C06.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C06.M03 — Meet the counting number

3–5 minutes; not a limit, not shown as a timer

**Goal:** This loop counts from zero. With a limit of three, it uses zero, one and two.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C06.M03.001]: Why does it start with zero?

**Bwoo** [CS.C06.M03.002]: This loop counts from zero.

**Bwoo** [CS.C06.M03.003]: With a limit of three, it uses zero, one and two.

**Bloo** [CS.C06.M03.004]: What happens before each turn?

**Bwoo** [CS.C06.M03.005]: The check asks whether i is less than three. After each body, the update adds one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C06.M03.006]: Predict all three numbers, then run.

**Bwoo** [CS.C06.M03.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C06.M03.008]: What should I look for?

**Bwoo** [CS.C06.M03.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the limit to two. Look for zero and one, not two.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C06.M03.010]: Change the limit to two. Look for zero and one, not two.

**Bloo** [CS.C06.M03.011]: The starting number was zero.

**Bwoo** [CS.C06.M03.012]: The stopping limit was not included.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the limit to two. Look for zero and one, not two.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

for (int i = 0; i < 3; i = i + 1)
{
    Console.WriteLine(i);
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '0\n1\n2\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C06.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **index** [CS.C06.M03.WORD.01]: A position number; many sequence positions start at zero.

### Teacher accuracy and recovery

- The for header starts int i = 0, checks i < 3 before each turn, then updates i after the body. Braces group the body. Do not ask for an unexplained whole-header transcription.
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

- [CS.C06.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C06.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C06.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C06.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C06.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C06.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C06.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C06.M04 — A message for each pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** This loop visits each item in a small collection. The pet name reaches one item at a time.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C06.M04.001]: Can a loop visit different animals?

**Bwoo** [CS.C06.M04.002]: This loop visits each item in a small collection.

**Bwoo** [CS.C06.M04.003]: The pet name reaches one item at a time.

**Bloo** [CS.C06.M04.004]: What does this longer list name mean?

**Bwoo** [CS.C06.M04.005]: List<string> is a growable list of text. new creates this list.

**Bwoo** [CS.C06.M04.006]: The angle brackets say what kind of item goes in it. var lets C# work out this variable type.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C06.M04.007]: Predict the two animal lines, then run.

**Bwoo** [CS.C06.M04.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C06.M04.009]: What should I look for?

**Bwoo** [CS.C06.M04.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Swap the two items. Predict their new visiting order.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C06.M04.011]: Swap the two items. Predict their new visiting order.

**Bloo** [CS.C06.M04.012]: The loop visited the items in order.

**Bwoo** [CS.C06.M04.013]: Each visit showed one value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Swap the two items. Predict their new visiting order.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
using System.Collections.Generic;

var pets = new List<string> { "cat", "dog" };
foreach (string pet in pets)
{
    Console.WriteLine(pet);
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\ndog\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C06.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **item** [CS.C06.M04.WORD.01]: One value in a collection.

### Teacher accuracy and recovery

- Use List<string>, a growable list of text. Introduce new as creation, angle brackets as the item-type notation, and var as letting C# infer this local type. Split the setup across replayable explanation beats, with no memorisation requirement.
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

- [CS.C06.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C06.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C06.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C06.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C06.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C06.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C06.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C06.M05 — Check before repeating

3–5 minutes; not a limit, not shown as a timer

**Goal:** A while loop checks before each turn. This body increases the count so the check eventually becomes false.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C06.M05.001]: How does this loop know when to stop?

**Bwoo** [CS.C06.M05.002]: A while loop checks before each turn.

**Bwoo** [CS.C06.M05.003]: This body increases the count so the check eventually becomes false.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C06.M05.004]: Trace zero and one, then run the bounded example.

**Bwoo** [CS.C06.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C06.M05.006]: What should I look for?

**Bwoo** [CS.C06.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the limit from two to three; keep the update. Do not remove it.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C06.M05.008]: Change the limit from two to three; keep the update. Do not remove it.

**Bloo** [CS.C06.M05.009]: The check happened before each turn.

**Bwoo** [CS.C06.M05.010]: The update let the loop finish.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the limit from two to three; keep the update. Do not remove it.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;

int count = 0;
while (count < 2)
{
    Console.WriteLine(count);
    count = count + 1;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '0\n1\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C06.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **while** [CS.C06.M05.WORD.01]: A keyword for repeating while a condition stays true.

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

- [CS.C06.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C06.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C06.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C06.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C06.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C06.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C06.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C06.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C06.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C06.CLOSE.03]: Yes. You can replay this chapter when you want.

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
