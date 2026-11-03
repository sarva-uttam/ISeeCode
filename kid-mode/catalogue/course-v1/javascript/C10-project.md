# JS.C10 — Make a pet greeting

Language: JavaScript. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Combine familiar code into one personal small program.
- **repositoryTopics**: program-structure, variables, assignment, conditions, functions
- **prerequisites**: JS chapters 1–9; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [JS.C10.OPEN.01]: Let’s try JavaScript together.

**Bloo** [JS.C10.OPEN.02]: What shall our program do?

**Bwoo** [JS.C10.OPEN.03]: Combine familiar code into one personal small program.

**Bloo** [JS.C10.OPEN.04]: Can we look at a little example?

**Bwoo** [JS.C10.OPEN.05]: Yes. We can pause whenever you want.

## JS.C10.M01 — Choose a little goal

3–5 minutes; not a limit, not shown as a timer

**Goal:** Let us make a greeting for a pet. First choose a message you want it to show.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C10.M01.001]: What shall our program do?

**Bwoo** [JS.C10.M01.002]: Let us make a greeting for a pet.

**Bwoo** [JS.C10.M01.003]: First choose a message you want it to show.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C10.M01.004]: Say or select a short greeting goal, then inspect the starter.

**Bwoo** [JS.C10.M01.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C10.M01.006]: What should I look for?

**Bwoo** [JS.C10.M01.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose a fictional pet. You do not need to enter personal information.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C10.M01.008]: Choose a fictional pet. You do not need to enter personal information.

**Bloo** [JS.C10.M01.009]: We chose an intended result.

**Bwoo** [JS.C10.M01.010]: Now we can check code against it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose a fictional pet. You do not need to enter personal information.", "tapCannotBypass": true}

### Exact complete source

```javascript
console.log("Hello, pet!");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, pet!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, pet!\n'

**Action-to-result echo** [JS.C10.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **goal** [JS.C10.M01.WORD.01]: What we want this program to do.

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

- [JS.C10.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C10.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C10.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C10.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C10.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C10.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C10.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C10.M02 — Give the pet a name

3–5 minutes; not a limit, not shown as a timer

**Goal:** Use a variable for the pet text. Show its value so we can check it before adding a choice.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C10.M02.001]: Where can we keep our pet choice?

**Bwoo** [JS.C10.M02.002]: Use a variable for the pet text.

**Bwoo** [JS.C10.M02.003]: Show its value so we can check it before adding a choice.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C10.M02.004]: Edit the pet value, predict, then run.

**Bwoo** [JS.C10.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C10.M02.006]: What should I look for?

**Bwoo** [JS.C10.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Any short animal name is accepted. Keep a text value.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C10.M02.008]: Any short animal name is accepted. Keep a text value.

**Bloo** [JS.C10.M02.009]: We stored a choice using a name.

**Bwoo** [JS.C10.M02.010]: Output helped us inspect it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Any short animal name is accepted. Keep a text value.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
console.log(pet);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [JS.C10.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **variable** [JS.C10.M02.WORD.01]: A name used to reach a value in this program.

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

- [JS.C10.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C10.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C10.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C10.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C10.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C10.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C10.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C10.M03 — Choose a greeting

3–5 minutes; not a limit, not shown as a timer

**Goal:** Use a comparison and two branches. Read which value makes the first branch run.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C10.M03.001]: Can cat and dog get different greetings?

**Bwoo** [JS.C10.M03.002]: Use a comparison and two branches.

**Bwoo** [JS.C10.M03.003]: Read which value makes the first branch run.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C10.M03.004]: Predict the greeting for the selected pet, then run.

**Bwoo** [JS.C10.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C10.M03.006]: What should I look for?

**Bwoo** [JS.C10.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the pet. A non-cat value uses the other branch in this example.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C10.M03.008]: Change the pet. A non-cat value uses the other branch in this example.

**Bloo** [JS.C10.M03.009]: The pet value shaped the check.

**Bwoo** [JS.C10.M03.010]: The check selected the greeting.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the pet. A non-cat value uses the other branch in this example.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "cat")
{
    console.log("Hello, cat!");
}
else
{
    console.log("Hello, friend!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, cat!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, cat!\n'

**Action-to-result echo** [JS.C10.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **condition** [JS.C10.M03.WORD.01]: A check used to decide what happens.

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

- [JS.C10.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C10.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C10.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C10.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C10.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C10.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C10.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C10.M04 — Check our intention

3–5 minutes; not a limit, not shown as a timer

**Goal:** Keep the code and compare its check with our goal. One changed value can explain a surprising branch.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C10.M04.001]: What if the greeting surprises us?

**Bwoo** [JS.C10.M04.002]: Keep the code and compare its check with our goal.

**Bwoo** [JS.C10.M04.003]: One changed value can explain a surprising branch.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C10.M04.004]: Run the valid example, then repair the compared animal to match the stated cat goal.

**Bwoo** [JS.C10.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C10.M04.006]: What should I look for?

**Bwoo** [JS.C10.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "A different goal can justify keeping the original comparison. Explain the intended result.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C10.M04.008]: A different goal can justify keeping the original comparison. Explain the intended result.

**Bloo** [JS.C10.M04.009]: The program ran.

**Bwoo** [JS.C10.M04.010]: We checked whether its behaviour matched our goal.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "A different goal can justify keeping the original comparison. Explain the intended result.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "dog")
{
    console.log("Hello, cat!");
}
else
{
    console.log("Hello, friend!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, friend!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, friend!\n'

**Action-to-result echo** [JS.C10.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **debugging** [JS.C10.M04.WORD.01]: Finding and fixing a problem in code.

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

- [JS.C10.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C10.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C10.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C10.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C10.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C10.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C10.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C10.M05 — Make it yours

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. Keep the structure and change the pet text and greeting messages. Predict before trying.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C10.M05.001]: Can I choose both messages?

**Bwoo** [JS.C10.M05.002]: Yes.

**Bwoo** [JS.C10.M05.003]: Keep the structure and change the pet text and greeting messages.

**Bwoo** [JS.C10.M05.004]: Predict before trying.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C10.M05.005]: Edit, predict, run and inspect your own small program.

**Bwoo** [JS.C10.M05.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C10.M05.007]: What should I look for?

**Bwoo** [JS.C10.M05.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Any short text choices are fine. Exact sample words are not required.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C10.M05.009]: Any short text choices are fine. Exact sample words are not required.

**Bloo** [JS.C10.M05.010]: You changed code and inspected its result.

**Bwoo** [JS.C10.M05.011]: Your code and output can be shown together.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Any short text choices are fine. Exact sample words are not required.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = "cat";
if (pet === "cat")
{
    console.log("Hello, cat!");
}
else
{
    console.log("Hello, friend!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, cat!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, cat!\n'

**Action-to-result echo** [JS.C10.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **review** [JS.C10.M05.WORD.01]: Looking again at what we made and what happened.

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

- [JS.C10.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C10.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C10.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C10.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C10.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C10.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C10.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [JS.C10.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [JS.C10.CLOSE.02]: Can we look again another time?

**Bwoo** [JS.C10.CLOSE.03]: Yes. You can replay this chapter when you want.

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
