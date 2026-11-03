# JS.C11 — Give one pet named details

Language: JavaScript. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks.

## Teacher chapter card

- **bigIdea**: Read and change properties on a simple object.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [JS.C11.OPEN.01]: Let’s try JavaScript together.

**Bloo** [JS.C11.OPEN.02]: Can we keep its name and sound together?

**Bwoo** [JS.C11.OPEN.03]: Read and change properties on a simple object.

**Bloo** [JS.C11.OPEN.04]: Can we look at a little example?

**Bwoo** [JS.C11.OPEN.05]: Yes. We can pause whenever you want.

## JS.C11.M01 — Two details for one pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** An object can have named properties. Here name and sound describe one small pet record.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C11.M01.001]: Can we keep its name and sound together?

**Bwoo** [JS.C11.M01.002]: An object can have named properties.

**Bwoo** [JS.C11.M01.003]: Here name and sound describe one small pet record.

**Bloo** [JS.C11.M01.004]: What do the colon and comma do?

**Bwoo** [JS.C11.M01.005]: The colon pairs a property name with its value. The comma separates this property from the next.

**Bwoo** [JS.C11.M01.006]: The braces group this object value. These braces are not a statement block here.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C11.M01.007]: Predict pet.name and run.

**Bwoo** [JS.C11.M01.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C11.M01.009]: What should I look for?

**Bwoo** [JS.C11.M01.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose another animal name, keeping the property name.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C11.M01.011]: Choose another animal name, keeping the property name.

**Bloo** [JS.C11.M01.012]: One object kept named details.

**Bwoo** [JS.C11.M01.013]: We read the name property.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Choose another animal name, keeping the property name.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = { name: "cat", sound: "Meow" };
console.log(pet.name);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [JS.C11.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **object** [JS.C11.M01.WORD.01]: A value with named properties in this example.
- **property** [JS.C11.M01.WORD.02]: A named part of this object.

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

- [JS.C11.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C11.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C11.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C11.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C11.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C11.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C11.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C11.M02 — Choose a named detail

3–5 minutes; not a limit, not shown as a timer

**Goal:** The dot reaches a named property. pet.sound reads the sound value, not the property name as text.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C11.M02.001]: How do we ask for the sound?

**Bwoo** [JS.C11.M02.002]: The dot reaches a named property.

**Bwoo** [JS.C11.M02.003]: pet.sound reads the sound value, not the property name as text.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C11.M02.004]: Predict sound, then run.

**Bwoo** [JS.C11.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C11.M02.006]: What should I look for?

**Bwoo** [JS.C11.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the sound text. Do not use pet.Sound unless that property actually exists.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C11.M02.008]: Change the sound text. Do not use pet.Sound unless that property actually exists.

**Bloo** [JS.C11.M02.009]: The dot reached a named property.

**Bwoo** [JS.C11.M02.010]: The property supplied its value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the sound text. Do not use pet.Sound unless that property actually exists.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = { name: "cat", sound: "Meow" };
console.log(pet.sound);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Meow\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Meow\n'

**Action-to-result echo** [JS.C11.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **property access** [JS.C11.M02.WORD.01]: Reading a named part of an object.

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

- [JS.C11.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C11.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C11.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C11.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C11.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C11.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C11.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C11.M03 — Change one detail

3–5 minutes; not a limit, not shown as a timer

**Goal:** This assignment changes only the sound property. The name property stays as it was.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C11.M03.001]: Will changing sound change name too?

**Bwoo** [JS.C11.M03.002]: This assignment changes only the sound property.

**Bwoo** [JS.C11.M03.003]: The name property stays as it was.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C11.M03.004]: Predict both properties and run.

**Bwoo** [JS.C11.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C11.M03.006]: What should I look for?

**Bwoo** [JS.C11.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change name alone instead and inspect the unchanged sound.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C11.M03.008]: Change name alone instead and inspect the unchanged sound.

**Bloo** [JS.C11.M03.009]: One property changed.

**Bwoo** [JS.C11.M03.010]: The other property kept its value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change name alone instead and inspect the unchanged sound.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = { name: "cat", sound: "Meow" };
pet.sound = "Purr";
console.log(pet.name);
console.log(pet.sound);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\nPurr\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\nPurr\n'

**Action-to-result echo** [JS.C11.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **property assignment** [JS.C11.M03.WORD.01]: Giving one property a new value.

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

- [JS.C11.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C11.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C11.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C11.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C11.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C11.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C11.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C11.M04 — Two names for one record

3–5 minutes; not a limit, not shown as a timer

**Goal:** The assignment gives other the same object reference. It does not make a separate copy of the object.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C11.M04.001]: Why can both names see the change?

**Bwoo** [JS.C11.M04.002]: The assignment gives other the same object reference.

**Bwoo** [JS.C11.M04.003]: It does not make a separate copy of the object.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C11.M04.004]: Predict the original pet name after the change and run.

**Bwoo** [JS.C11.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C11.M04.006]: What should I look for?

**Bwoo** [JS.C11.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Use a different name value; keep the same object reference.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C11.M04.008]: Use a different name value; keep the same object reference.

**Bloo** [JS.C11.M04.009]: The second variable shared the object.

**Bwoo** [JS.C11.M04.010]: It did not copy the whole record.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Use a different name value; keep the same object reference.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = { name: "cat" };
let other = pet;
other.name = "fox";
console.log(pet.name);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'fox\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'fox\n'

**Action-to-result echo** [JS.C11.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **reference** [JS.C11.M04.WORD.01]: A value referring to an object; assignment here shares the object.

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

- [JS.C11.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C11.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C11.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C11.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C11.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C11.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C11.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C11.M05 — Make a tiny pet card

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. Set a name and sound, then show them in order. This runner writes output; it does not create a website card.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C11.M05.001]: Can I choose the two details?

**Bwoo** [JS.C11.M05.002]: Yes.

**Bwoo** [JS.C11.M05.003]: Set a name and sound, then show them in order.

**Bwoo** [JS.C11.M05.004]: This runner writes output; it does not create a website card.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [JS.C11.M05.005]: Choose both text values, predict the lines and run.

**Bwoo** [JS.C11.M05.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [JS.C11.M05.007]: What should I look for?

**Bwoo** [JS.C11.M05.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Any two short strings are accepted. No DOM or HTML is required.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C11.M05.009]: Any two short strings are accepted. No DOM or HTML is required.

**Bloo** [JS.C11.M05.010]: We chose the property values.

**Bwoo** [JS.C11.M05.011]: The two output calls showed them in order.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Any two short strings are accepted. No DOM or HTML is required.", "tapCannotBypass": true}

### Exact complete source

```javascript
let pet = { name: "dog", sound: "Woof" };
console.log(pet.name);
console.log(pet.sound);
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'dog\nWoof\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'dog\nWoof\n'

**Action-to-result echo** [JS.C11.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **object literal** [JS.C11.M05.WORD.01]: An object written directly using braces and property values.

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

- [JS.C11.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C11.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C11.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C11.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C11.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C11.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C11.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [JS.C11.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [JS.C11.CLOSE.02]: Can we look again another time?

**Bwoo** [JS.C11.CLOSE.03]: Yes. You can replay this chapter when you want.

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
