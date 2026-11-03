# JS.C12 — A click can call a function

Language: JavaScript. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks; BLOCKED for current runner: external DOM lab required; do not list as playable.

## Teacher chapter card

- **bigIdea**: Future DOM-lab chapter: distinguish event wiring from console-only execution.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: read–predict–discuss only until an external page lab exists
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: This runner follows top-level instructions in order. It has console output, but no website buttons, document, prompt or timers.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [JS.C12.OPEN.01]: Let’s try JavaScript together.

**Bloo** [JS.C12.OPEN.02]: Can this runner make a real page button?

**Bwoo** [JS.C12.OPEN.03]: Future DOM-lab chapter: distinguish event wiring from console-only execution.

**Bloo** [JS.C12.OPEN.04]: Can we look at a little example?

**Bwoo** [JS.C12.OPEN.05]: Yes. We can pause whenever you want.

## JS.C12.M01 — A button on a page

3–5 minutes; not a limit, not shown as a timer

**Goal:** Not today. This chapter needs a separate page environment. We can read the example, but must not pretend it ran here.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C12.M01.001]: Can this runner make a real page button?

**Bwoo** [JS.C12.M01.002]: Not today.

**Bwoo** [JS.C12.M01.003]: This chapter needs a separate page environment.

**Bwoo** [JS.C12.M01.004]: We can read the example, but must not pretend it ran here.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [JS.C12.M01.005]: Inspect the button markup in an external page example.

**Bwoo** [JS.C12.M01.006]: This step belongs to a future page lab. We cannot test the click inside this runner.

**Bloo** [JS.C12.M01.007]: What should I look for?

**Bwoo** [JS.C12.M01.008]: We inspected a page example. No click result was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Do not paste HTML into the JavaScript-only runner.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C12.M01.009]: Do not paste HTML into the JavaScript-only runner.

**Bloo** [JS.C12.M01.010]: The example described a page button.

**Bwoo** [JS.C12.M01.011]: This runner does not provide that page.

**Required action and alternatives:** {"type": "external-dom", "acceptedAlternatives": "Do not paste HTML into the JavaScript-only runner.", "tapCannotBypass": false}

### Exact complete source

```javascript
<button id="star">Star</button>
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.

**Action-to-result echo** [JS.C12.M01.ECHO]: We inspected a page example. No click result was observed in this runner.

### Word cards

- **element** [JS.C12.M01.WORD.01]: A part of a webpage, such as this button.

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

- [JS.C12.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C12.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C12.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C12.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C12.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C12.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C12.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C12.M02 — Find the page button

3–5 minutes; not a limit, not shown as a timer

**Goal:** In a page environment, document.getElementById finds the element by its id. document is not supplied in this runner.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C12.M02.001]: How would page code reach the button?

**Bwoo** [JS.C12.M02.002]: In a page environment, document.getElementById finds the element by its id.

**Bwoo** [JS.C12.M02.003]: document is not supplied in this runner.

**Bloo** [JS.C12.M02.004]: Can I test document here?

**Bwoo** [JS.C12.M02.005]: No. Our runner has no document. Keep this chapter for the separate page lab.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [JS.C12.M02.006]: Match star in the markup to the lookup text.

**Bwoo** [JS.C12.M02.007]: This step belongs to a future page lab. We cannot test the click inside this runner.

**Bloo** [JS.C12.M02.008]: What should I look for?

**Bwoo** [JS.C12.M02.009]: We inspected a page example. No click result was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep the exact id matched. External DOM lab is a release prerequisite.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C12.M02.010]: Keep the exact id matched. External DOM lab is a release prerequisite.

**Bloo** [JS.C12.M02.011]: Page code can find an element by id.

**Bwoo** [JS.C12.M02.012]: This needs a DOM-capable environment.

**Required action and alternatives:** {"type": "external-dom", "acceptedAlternatives": "Keep the exact id matched. External DOM lab is a release prerequisite.", "tapCannotBypass": false}

### Exact complete source

```javascript
const star = document.getElementById("star");
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.

**Action-to-result echo** [JS.C12.M02.ECHO]: We inspected a page example. No click result was observed in this runner.

### Word cards

- **DOM** [JS.C12.M02.WORD.01]: The browser representation of a webpage that page scripts can use.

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

- [JS.C12.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C12.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C12.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C12.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C12.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C12.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C12.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C12.M03 — Wait for a click

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. A listener registers code to call later when the event happens.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C12.M03.001]: Does adding a listener click the button?

**Bwoo** [JS.C12.M03.002]: No.

**Bwoo** [JS.C12.M03.003]: A listener registers code to call later when the event happens.

**Bloo** [JS.C12.M03.004]: Why is a function inside these brackets?

**Bwoo** [JS.C12.M03.005]: We are supplying a function for the page to call later. Writing it here does not call it now.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [JS.C12.M03.006]: Predict that registration alone prints nothing; inspect the callback.

**Bwoo** [JS.C12.M03.007]: This step belongs to a future page lab. We cannot test the click inside this runner.

**Bloo** [JS.C12.M03.008]: What should I look for?

**Bwoo** [JS.C12.M03.009]: We inspected a page example. No click result was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "No event should be claimed observed inside the current runner.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C12.M03.010]: No event should be claimed observed inside the current runner.

**Bloo** [JS.C12.M03.011]: Registration prepares a response.

**Bwoo** [JS.C12.M03.012]: It does not create a click.

**Required action and alternatives:** {"type": "external-dom", "acceptedAlternatives": "No event should be claimed observed inside the current runner.", "tapCannotBypass": false}

### Exact complete source

```javascript
star.addEventListener("click", function () {
    console.log("Star!");
});
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.

**Action-to-result echo** [JS.C12.M03.ECHO]: We inspected a page example. No click result was observed in this runner.

### Word cards

- **event listener** [JS.C12.M03.WORD.01]: A function registered to respond to an event.
- **callback** [JS.C12.M03.WORD.02]: A function supplied for other code to call later.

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

- [JS.C12.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C12.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C12.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C12.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C12.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C12.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C12.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C12.M04 — One click, one message

3–5 minutes; not a limit, not shown as a timer

**Goal:** In the external page lab, clicking calls the registered function. One registered listener handles each click.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C12.M04.001]: When would Star appear?

**Bwoo** [JS.C12.M04.002]: In the external page lab, clicking calls the registered function.

**Bwoo** [JS.C12.M04.003]: One registered listener handles each click.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [JS.C12.M04.004]: External-lab task only: click once and inspect the browser console.

**Bwoo** [JS.C12.M04.005]: This step belongs to a future page lab. We cannot test the click inside this runner.

**Bloo** [JS.C12.M04.006]: What should I look for?

**Bwoo** [JS.C12.M04.007]: We inspected a page example. No click result was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Actual click/output capture remains unverified until that lab exists.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C12.M04.008]: Actual click/output capture remains unverified until that lab exists.

**Bloo** [JS.C12.M04.009]: A real page click would call the listener.

**Bwoo** [JS.C12.M04.010]: No click was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "acceptedAlternatives": "Actual click/output capture remains unverified until that lab exists.", "tapCannotBypass": false}

### Exact complete source

```javascript
<!doctype html>
<button id="star">Star</button>
<script>
const star = document.getElementById("star");
star.addEventListener("click", function () {
    console.log("Star!");
});
</script>
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.

**Action-to-result echo** [JS.C12.M04.ECHO]: We inspected a page example. No click result was observed in this runner.

### Word cards

- **event** [JS.C12.M04.WORD.01]: Something such as a click that page code can respond to.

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

- [JS.C12.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C12.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C12.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C12.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C12.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C12.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C12.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## JS.C12.M05 — A future click project

3–5 minutes; not a limit, not shown as a timer

**Goal:** In that page lab, yes. Change the text inside the callback, not the event name.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [JS.C12.M05.001]: Can I change the click message?

**Bwoo** [JS.C12.M05.002]: In that page lab, yes.

**Bwoo** [JS.C12.M05.003]: Change the text inside the callback, not the event name.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [JS.C12.M05.004]: External-lab task only: choose a message, click and check.

**Bwoo** [JS.C12.M05.005]: This step belongs to a future page lab. We cannot test the click inside this runner.

**Bloo** [JS.C12.M05.006]: What should I look for?

**Bwoo** [JS.C12.M05.007]: We inspected a page example. No click result was observed in this runner.

**Required action and alternatives:** {"type": "external-dom", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Do not publish this chapter as available in the present console-only runner.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [JS.C12.M05.008]: Do not publish this chapter as available in the present console-only runner.

**Bloo** [JS.C12.M05.009]: The callback contains the message.

**Bwoo** [JS.C12.M05.010]: Testing it requires the future page lab.

**Required action and alternatives:** {"type": "external-dom", "acceptedAlternatives": "Do not publish this chapter as available in the present console-only runner.", "tapCannotBypass": false}

### Exact complete source

```javascript
<!doctype html>
<button id="star">Star</button>
<script>
const star = document.getElementById("star");
star.addEventListener("click", function () {
    console.log("Hello, star!");
});
</script>
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: External DOM lab unavailable; these HTML/page scripts are explicitly not runnable in current ISeeCode.

**Action-to-result echo** [JS.C12.M05.ECHO]: We inspected a page example. No click result was observed in this runner.

### Word cards

- **event handler** [JS.C12.M05.WORD.01]: The function responding to this event.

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

- [JS.C12.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [JS.C12.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [JS.C12.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [JS.C12.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [JS.C12.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [JS.C12.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [JS.C12.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [JS.C12.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [JS.C12.CLOSE.02]: Can we look again another time?

**Bwoo** [JS.C12.CLOSE.03]: Yes. You can replay this chapter when you want.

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
