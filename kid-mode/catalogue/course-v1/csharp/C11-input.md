# CS.C11 — Read a prepared answer

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks.

## Teacher chapter card

- **bigIdea**: Read Program input with Console.ReadLine and handle the end of input.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C11.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C11.OPEN.02]: Does it read what I type during the run?

**Bwoo** [CS.C11.OPEN.03]: Read Program input with Console.ReadLine and handle the end of input.

**Bloo** [CS.C11.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C11.OPEN.05]: Yes. We can pause whenever you want.

## CS.C11.M01 — Find the answer box

3–5 minutes; not a limit, not shown as a timer

**Goal:** Here we prepare Program input before Run. ReadLine reads the next line from that prepared text.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C11.M01.001]: Does it read what I type during the run?

**Bwoo** [CS.C11.M01.002]: Here we prepare Program input before Run.

**Bwoo** [CS.C11.M01.003]: ReadLine reads the next line from that prepared text.

**Bloo** [CS.C11.M01.004]: What do the two question marks do?

**Bwoo** [CS.C11.M01.005]: If there is no line, this example chooses empty text. Otherwise it keeps the line it read.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C11.M01.006]: Enter Bloo on one input line, then predict and run.

**Bwoo** [CS.C11.M01.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C11.M01.008]: What should I look for?

**Bwoo** [CS.C11.M01.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try a fictional name. Explain ?? \"\" as the chosen empty-text fallback for no line.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C11.M01.010]: Try a fictional name. Explain ?? "" as the chosen empty-text fallback for no line.

**Bloo** [CS.C11.M01.011]: We prepared text before starting.

**Bwoo** [CS.C11.M01.012]: The read operation took its next line.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try a fictional name. Explain ?? \"\" as the chosen empty-text fallback for no line.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
string answer = Console.ReadLine() ?? "";
Console.WriteLine(answer);
```

**Program input:** 'Bloo\n'

**Expected stdout — prediction, not a fabricated child result:** 'Bloo\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C11.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input** [CS.C11.M01.WORD.01]: Text a program reads.
- **standard input** [CS.C11.M01.WORD.02]: The prepared stream of text this program reads.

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

- [CS.C11.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C11.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C11.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C11.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C11.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C11.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C11.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C11.M02 — Show the question first

3–5 minutes; not a limit, not shown as a timer

**Goal:** WriteLine shows the question. ReadLine then reads the next prepared answer.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C11.M02.001]: How will we see our question?

**Bwoo** [CS.C11.M02.002]: WriteLine shows the question.

**Bwoo** [CS.C11.M02.003]: ReadLine then reads the next prepared answer.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C11.M02.004]: Prepare cat, predict the two output lines and run.

**Bwoo** [CS.C11.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C11.M02.006]: What should I look for?

**Bwoo** [CS.C11.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the question and answer together.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C11.M02.008]: Change the question and answer together.

**Bloo** [CS.C11.M02.009]: The prompt was output.

**Bwoo** [CS.C11.M02.010]: The answer came from prepared input.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the question and answer together.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
Console.WriteLine("Pet?");
string pet = Console.ReadLine() ?? "";
Console.WriteLine(pet);
```

**Program input:** 'cat\n'

**Expected stdout — prediction, not a fabricated child result:** 'Pet?\ncat\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C11.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **prompt** [CS.C11.M02.WORD.01]: A message asking for information.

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

- [CS.C11.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C11.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C11.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C11.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C11.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C11.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C11.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C11.M03 — Read two lines

3–5 minutes; not a limit, not shown as a timer

**Goal:** Each ReadLine call moves to the next prepared line. The order of calls matters.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C11.M03.001]: Which answer comes next?

**Bwoo** [CS.C11.M03.002]: Each ReadLine call moves to the next prepared line.

**Bwoo** [CS.C11.M03.003]: The order of calls matters.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C11.M03.004]: Prepare two input lines and run.

**Bwoo** [CS.C11.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C11.M03.006]: What should I look for?

**Bwoo** [CS.C11.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Swap the supplied lines and predict again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C11.M03.008]: Swap the supplied lines and predict again.

**Bloo** [CS.C11.M03.009]: Two calls read two lines in order.

**Bwoo** [CS.C11.M03.010]: We supplied both before starting.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Swap the supplied lines and predict again.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
string pet = Console.ReadLine() ?? "";
string sound = Console.ReadLine() ?? "";
Console.WriteLine(pet);
Console.WriteLine(sound);
```

**Program input:** 'cat\nMeow\n'

**Expected stdout — prediction, not a fabricated child result:** 'cat\nMeow\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C11.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input line** [CS.C11.M03.WORD.01]: One line in the prepared input stream.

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

- [CS.C11.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C11.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C11.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C11.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C11.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C11.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C11.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C11.M04 — No answer left

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. ReadLine returns null when no line remains. This check chooses a message for that case.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C11.M04.001]: Is no line the same as blank text?

**Bwoo** [CS.C11.M04.002]: No.

**Bwoo** [CS.C11.M04.003]: ReadLine returns null when no line remains.

**Bwoo** [CS.C11.M04.004]: This check chooses a message for that case.

**Bloo** [CS.C11.M04.005]: Why does string have a question mark?

**Bwoo** [CS.C11.M04.006]: string? allows null as well as text. null means no line was available here.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C11.M04.007]: Run with no supplied input. Inspect the branch.

**Bwoo** [CS.C11.M04.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C11.M04.009]: What should I look for?

**Bwoo** [CS.C11.M04.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Then supply one word and predict the other branch. Explain string? and null before using this example.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C11.M04.011]: Then supply one word and predict the other branch. Explain string? and null before using this example.

**Bloo** [CS.C11.M04.012]: ReadLine can return null.

**Bwoo** [CS.C11.M04.013]: Our check handled that case.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Then supply one word and predict the other branch. Explain string? and null before using this example.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
string? answer = Console.ReadLine();
if (answer == null)
{
    Console.WriteLine("No line left");
}
else
{
    Console.WriteLine(answer);
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'No line left\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C11.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **null** [CS.C11.M04.WORD.01]: A value representing no object or no available result in this example.
- **nullable** [CS.C11.M04.WORD.02]: Allowed to have null as well as a value of the stated type.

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

- [CS.C11.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C11.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C11.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C11.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C11.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C11.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C11.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C11.M05 — Make an answer card

3–5 minutes; not a limit, not shown as a timer

**Goal:** It can read your prepared word and show it after a heading. No name or personal information is needed.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C11.M05.001]: Can our program show my choice?

**Bwoo** [CS.C11.M05.002]: It can read your prepared word and show it after a heading.

**Bwoo** [CS.C11.M05.003]: No name or personal information is needed.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C11.M05.004]: Choose a word, predict, prepare input and run.

**Bwoo** [CS.C11.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C11.M05.006]: What should I look for?

**Bwoo** [CS.C11.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Accept any short text. Do not parse a number in this first input chapter.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C11.M05.008]: Accept any short text. Do not parse a number in this first input chapter.

**Bloo** [CS.C11.M05.009]: We chose the input.

**Bwoo** [CS.C11.M05.010]: The program read it and showed it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Accept any short text. Do not parse a number in this first input chapter.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
string word = Console.ReadLine() ?? "";
Console.WriteLine("You chose:");
Console.WriteLine(word);
```

**Program input:** 'fox\n'

**Expected stdout — prediction, not a fabricated child result:** 'You chose:\nfox\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C11.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input** [CS.C11.M05.WORD.01]: Text a program reads.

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

- [CS.C11.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C11.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C11.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C11.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C11.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C11.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C11.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C11.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C11.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C11.CLOSE.03]: Yes. You can replay this chapter when you want.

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
