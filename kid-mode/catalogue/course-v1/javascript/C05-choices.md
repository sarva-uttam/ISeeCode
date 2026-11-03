# JS.C05 — Let the program choose

Language: JavaScript. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Use a true-or-false check to choose a path.
- **repositoryTopics**: conditions
- **prerequisites**: JS chapters 1–4; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [JS.C05.OPEN.01]: Let’s try JavaScript together.

**Bloo** [JS.C05.OPEN.02]: How can the program check our pet?

**Bwoo** [JS.C05.OPEN.03]: Use a true-or-false check to choose a path.

**Bloo** [JS.C05.OPEN.04]: Can we look at a little example?

**Bwoo** [JS.C05.OPEN.05]: Yes. We can pause whenever you want.

## JS.C05.M01 — Are these values the same?

3–5 minutes; not a limit, not shown as a timer

**Goal:** This comparison checks whether pet has the text cat. Its answer is true or false.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C05.M01.001]: How can the program check our pet?

**Bwoo** [JS.C05.M01.002]: This comparison checks whether pet has the text cat.

**Bwoo** [JS.C05.M01.003]: Its answer is true or false.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C05.M01.004]: Predict the check, then run.

**Bwoo** [JS.C05.M01.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C05.M01.006]: What should I look for?

**Bwoo** [JS.C05.M01.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change cat to dog in one place only. Predict the check again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C05.M01.008]: Change cat to dog in one place only. Predict the check again.

**Bloo** [JS.C05.M01.009]: A comparison asks a question.

**Bwoo** [JS.C05.M01.010]: Its answer is a true-or-false value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change cat to dog in one place only. Predict the check again.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
console.log(pet === "cat");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'true\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'true\n'

**Action-to-result echo** [JS.C05.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **comparison** [JS.C05.M01.WORD.01]: Code that checks how values relate.
- **Boolean** [JS.C05.M01.WORD.02]: A true-or-false value.

### Teacher accuracy and recovery

- === checks strict equality here. Do not replace it with == without introducing conversion rules.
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

- [JS.C05.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C05.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C05.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C05.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C05.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C05.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C05.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C05.M02 — A message only sometimes

3–5 minutes; not a limit, not shown as a timer

**Goal:** The if instruction runs its grouped message only when this check is true.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C05.M02.001]: Can a message wait for a check?

**Bwoo** [JS.C05.M02.002]: The if instruction runs its grouped message only when this check is true.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C05.M02.003]: Predict whether Meow appears, then run.

**Bwoo** [JS.C05.M02.004]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C05.M02.005]: What should I look for?

**Bwoo** [JS.C05.M02.006]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change pet to dog. No message from this if is a valid result.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C05.M02.007]: Change pet to dog. No message from this if is a valid result.

**Bloo** [JS.C05.M02.008]: The check controls this group.

**Bwoo** [JS.C05.M02.009]: A false check skips it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change pet to dog. No message from this if is a valid result.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "cat")
{
    console.log("Meow!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Meow!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Meow!\n'

**Action-to-result echo** [JS.C05.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **condition** [JS.C05.M02.WORD.01]: A check used to decide what happens.
- **if** [JS.C05.M02.WORD.02]: A keyword that introduces a conditional choice.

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

- [JS.C05.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C05.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C05.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C05.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C05.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C05.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C05.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C05.M03 — A second path

3–5 minutes; not a limit, not shown as a timer

**Goal:** The else group gives the other path. In this example, one of the two messages runs.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C05.M03.001]: What happens when the check is false?

**Bwoo** [JS.C05.M03.002]: The else group gives the other path.

**Bwoo** [JS.C05.M03.003]: In this example, one of the two messages runs.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C05.M03.004]: Predict which message appears, then run.

**Bwoo** [JS.C05.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C05.M03.006]: What should I look for?

**Bwoo** [JS.C05.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose cat or dog and predict the matching branch.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C05.M03.008]: Choose cat or dog and predict the matching branch.

**Bloo** [JS.C05.M03.009]: One check chose between two groups.

**Bwoo** [JS.C05.M03.010]: Only the chosen message appeared.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose cat or dog and predict the matching branch.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "cat")
{
    console.log("Meow!");
}
else
{
    console.log("Hello, pet!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Meow!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Meow!\n'

**Action-to-result echo** [JS.C05.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **else** [JS.C05.M03.WORD.01]: A keyword introducing the alternative branch.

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

- [JS.C05.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C05.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C05.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C05.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C05.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C05.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C05.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C05.M04 — Enough apples?

3–5 minutes; not a limit, not shown as a timer

**Goal:** The greater-than sign asks whether apples is bigger than two. It is not an assignment.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C05.M04.001]: Can we check a number too?

**Bwoo** [JS.C05.M04.002]: The greater-than sign asks whether apples is bigger than two.

**Bwoo** [JS.C05.M04.003]: It is not an assignment.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C05.M04.004]: Predict the branch for three apples, then run.

**Bwoo** [JS.C05.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C05.M04.006]: What should I look for?

**Bwoo** [JS.C05.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try one, two and three separately. Equality with two is not greater than two.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C05.M04.008]: Try one, two and three separately. Equality with two is not greater than two.

**Bloo** [JS.C05.M04.009]: The number changed the comparison.

**Bwoo** [JS.C05.M04.010]: The comparison chose the message.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try one, two and three separately. Equality with two is not greater than two.", "tapCannotBypass": true}

### Exact complete source

```javascript
let apples = 3;
if (apples > 2)
{
    console.log("More than two");
}
else
{
    console.log("Two or fewer");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'More than two\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'More than two\n'

**Action-to-result echo** [JS.C05.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **greater than** [JS.C05.M04.WORD.01]: Bigger than, written with > in this example.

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

- [JS.C05.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C05.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C05.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C05.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C05.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C05.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C05.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C05.M05 — Read the condition carefully

3–5 minutes; not a limit, not shown as a timer

**Goal:** A valid comparison may ask a different question from the one we wanted. Read the value being compared.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C05.M05.001]: Why did it choose that message?

**Bwoo** [JS.C05.M05.002]: A valid comparison may ask a different question from the one we wanted.

**Bwoo** [JS.C05.M05.003]: Read the value being compared.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C05.M05.004]: Run, then change the compared text from dog to cat and run again.

**Bwoo** [JS.C05.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C05.M05.006]: What should I look for?

**Bwoo** [JS.C05.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose a different animal and update the intended check.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C05.M05.008]: Choose a different animal and update the intended check.

**Bloo** [JS.C05.M05.009]: This was a valid program.

**Bwoo** [JS.C05.M05.010]: We changed its question to match our intention.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose a different animal and update the intended check.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "dog")
{
    console.log("Meow!");
}
else
{
    console.log("Hello, pet!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, pet!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, pet!\n'

**Action-to-result echo** [JS.C05.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **branch** [JS.C05.M05.WORD.01]: One possible path through a choice.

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

- [JS.C05.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C05.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C05.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C05.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C05.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C05.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C05.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [JS.C05.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [JS.C05.CLOSE.02]: Can we look again another time?

**Bwoo** [JS.C05.CLOSE.03]: Yes. You can replay this chapter when you want.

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
