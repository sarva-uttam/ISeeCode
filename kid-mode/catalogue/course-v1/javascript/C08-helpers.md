# JS.C08 — Make a helper

Language: JavaScript. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Define, call, pass a value and return a result in separate steps.
- **repositoryTopics**: functions
- **prerequisites**: JS chapters 1–7; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [JS.C08.OPEN.01]: Let’s try JavaScript together.

**Bloo** [JS.C08.OPEN.02]: Why is our greeting quiet?

**Bwoo** [JS.C08.OPEN.03]: Define, call, pass a value and return a result in separate steps.

**Bloo** [JS.C08.OPEN.04]: Can we look at a little example?

**Bwoo** [JS.C08.OPEN.05]: Yes. We can pause whenever you want.

## JS.C08.M01 — Write a helper

3–5 minutes; not a limit, not shown as a timer

**Goal:** A function definition says what a helper will do. Defining this helper does not call it.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C08.M01.001]: Why is our greeting quiet?

**Bwoo** [JS.C08.M01.002]: A function definition says what a helper will do.

**Bwoo** [JS.C08.M01.003]: Defining this helper does not call it.

**Bwoo** [JS.C08.M01.004]: function begins this definition. The braces group its body.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C08.M01.005]: Predict the empty output, then run the definition-only program.

**Bwoo** [JS.C08.M01.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C08.M01.007]: What should I look for?

**Bwoo** [JS.C08.M01.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the message inside the helper. It still needs a call.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C08.M01.009]: Change the message inside the helper. It still needs a call.

**Bloo** [JS.C08.M01.010]: The helper was defined.

**Bwoo** [JS.C08.M01.011]: Its body did not run yet.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the message inside the helper. It still needs a call.", "tapCannotBypass": true}

### Exact complete source

```javascript
function greet()
{
    console.log("Hi!");
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout ''

**Action-to-result echo** [JS.C08.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **function** [JS.C08.M01.WORD.01]: A named piece of code we can use.

### Teacher accuracy and recovery

- This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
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

- [JS.C08.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C08.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C08.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C08.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C08.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C08.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C08.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C08.M02 — Use the helper

3–5 minutes; not a limit, not shown as a timer

**Goal:** A call asks the helper to run. Two calls run its body twice.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C08.M02.001]: How do we ask it to greet us?

**Bwoo** [JS.C08.M02.002]: A call asks the helper to run.

**Bwoo** [JS.C08.M02.003]: Two calls run its body twice.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C08.M02.004]: Predict the number of greetings, then run.

**Bwoo** [JS.C08.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C08.M02.006]: What should I look for?

**Bwoo** [JS.C08.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Remove one call. Keep the definition.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C08.M02.008]: Remove one call. Keep the definition.

**Bloo** [JS.C08.M02.009]: The definition described the work.

**Bwoo** [JS.C08.M02.010]: Each call asked for that work.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Remove one call. Keep the definition.", "tapCannotBypass": true}

### Exact complete source

```javascript
function greet()
{
    console.log("Hi!");
}

greet();
greet();
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hi!\nHi!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hi!\nHi!\n'

**Action-to-result echo** [JS.C08.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **call** [JS.C08.M02.WORD.01]: Code that asks a function to run.

### Teacher accuracy and recovery

- This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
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

- [JS.C08.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C08.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C08.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C08.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C08.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C08.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C08.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C08.M03 — Give the helper a message

3–5 minutes; not a limit, not shown as a timer

**Goal:** The parameter is a name inside the helper. Each call supplies the value it will use.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C08.M03.001]: Can the same helper greet different people?

**Bwoo** [JS.C08.M03.002]: The parameter is a name inside the helper.

**Bwoo** [JS.C08.M03.003]: Each call supplies the value it will use.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C08.M03.004]: Match Bloo to the first call and Bwoo to the second, then run.

**Bwoo** [JS.C08.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C08.M03.006]: What should I look for?

**Bwoo** [JS.C08.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change one supplied name. Keep the helper definition.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C08.M03.008]: Change one supplied name. Keep the helper definition.

**Bloo** [JS.C08.M03.009]: The same body used different supplied values.

**Bwoo** [JS.C08.M03.010]: Each call gave one value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change one supplied name. Keep the helper definition.", "tapCannotBypass": true}

### Exact complete source

```javascript
function greet(message)
{
    console.log(message);
}

greet("Bloo");
greet("Bwoo");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Bloo\nBwoo\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Bloo\nBwoo\n'

**Action-to-result echo** [JS.C08.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **parameter** [JS.C08.M03.WORD.01]: A name in a function definition for an incoming value.
- **argument** [JS.C08.M03.WORD.02]: A value or expression supplied in a call.

### Teacher accuracy and recovery

- This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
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

- [JS.C08.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C08.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C08.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C08.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C08.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C08.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C08.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C08.M04 — Give a result back

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. return gives a result back to the caller. A separate output instruction shows that result here.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C08.M04.001]: Does returning a number show it?

**Bwoo** [JS.C08.M04.002]: No.

**Bwoo** [JS.C08.M04.003]: return gives a result back to the caller.

**Bwoo** [JS.C08.M04.004]: A separate output instruction shows that result here.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C08.M04.005]: Predict the returned number and the displayed line, then run.

**Bwoo** [JS.C08.M04.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C08.M04.007]: What should I look for?

**Bwoo** [JS.C08.M04.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change two plus one to two plus two inside the helper.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C08.M04.009]: Change two plus one to two plus two inside the helper.

**Bloo** [JS.C08.M04.010]: The helper returned a value.

**Bwoo** [JS.C08.M04.011]: The caller chose to display it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change two plus one to two plus two inside the helper.", "tapCannotBypass": true}

### Exact complete source

```javascript
function three()
{
    return 2 + 1;
}

console.log(three());
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n'

**Action-to-result echo** [JS.C08.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **return** [JS.C08.M04.WORD.01]: A keyword that ends this call and gives back a result when one is specified.

### Teacher accuracy and recovery

- This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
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

- [JS.C08.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C08.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C08.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C08.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C08.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C08.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C08.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C08.M05 — A name inside a helper

3–5 minutes; not a limit, not shown as a timer

**Goal:** This local name belongs inside the helper. It is used there, not as a new global name.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C08.M05.001]: Can every part of the program use this name?

**Bwoo** [JS.C08.M05.002]: This local name belongs inside the helper.

**Bwoo** [JS.C08.M05.003]: It is used there, not as a new global name.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C08.M05.004]: Find the local name, then run the valid helper call.

**Bwoo** [JS.C08.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C08.M05.006]: What should I look for?

**Bwoo** [JS.C08.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Rename the local name in its definition and use, without changing the caller.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C08.M05.008]: Rename the local name in its definition and use, without changing the caller.

**Bloo** [JS.C08.M05.009]: The local name stayed inside its helper.

**Bwoo** [JS.C08.M05.010]: The output came from that helper.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Rename the local name in its definition and use, without changing the caller.", "tapCannotBypass": true}

### Exact complete source

```javascript
function greet()
{
    let message = "Hi!";
    console.log(message);
}

greet();
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hi!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hi!\n'

**Action-to-result echo** [JS.C08.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **local** [JS.C08.M05.WORD.01]: Belonging to a limited part of the program.

### Teacher accuracy and recovery

- This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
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

- [JS.C08.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C08.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C08.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C08.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C08.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C08.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C08.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [JS.C08.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [JS.C08.CLOSE.02]: Can we look again another time?

**Bwoo** [JS.C08.CLOSE.03]: Yes. You can replay this chapter when you want.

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
