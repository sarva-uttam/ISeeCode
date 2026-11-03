# CPP.C01 — Let’s make a message

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Show a message with one real instruction.
- **repositoryTopics**: code-structure, parts-of-code
- **prerequisites**: No coding prerequisite; grown-up reading or typing help is welcome.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C01.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C01.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C01.OPEN.03]: What can we make the computer do?

**Bwoo** [CPP.C01.OPEN.04]: Show a message with one real instruction.

**Bloo** [CPP.C01.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C01.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C01.M01 — What is this language?

3–5 minutes; not a limit, not shown as a timer

**Goal:** We can write an instruction that shows a message. That is a small program.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C01.M01.001]: What can we make the computer do?

**Bwoo** [CPP.C01.M01.002]: We can write an instruction that shows a message.

**Bwoo** [CPP.C01.M01.003]: That is a small program.

**Bloo** [CPP.C01.M01.004]: Can we press Run for C++?

**Bwoo** [CPP.C01.M01.005]: Not on this page yet. We can predict and inspect the code with Explain.

**Bwoo** [CPP.C01.M01.006]: std::cout sends output. The arrows send it the message.

**Bwoo** [CPP.C01.M01.007]: The quoted backslash-n asks for a new line. main is where this program starts.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: chat.

**Bwoo** [CPP.C01.M01.008]: Look at the language name. Say or point to the message you want to show.

**Bwoo** [CPP.C01.M01.009]: You can point, say it aloud, or ask a grown-up to help.

**Bloo** [CPP.C01.M01.010]: What should I look for?

**Bwoo** [CPP.C01.M01.011]: We chose a message to aim for. We have not run any code yet.

**Required action and alternatives:** {"type": "prediction", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep the example and tell a grown-up what you hope to see.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C01.M01.012]: Keep the example and tell a grown-up what you hope to see.

**Bloo** [CPP.C01.M01.013]: A program follows instructions.

**Bwoo** [CPP.C01.M01.014]: We can inspect the result.

**Required action and alternatives:** {"type": "prediction", "acceptedAlternatives": "Keep the example and tell a grown-up what you hope to see.", "tapCannotBypass": false}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    std::cout << "Hello!" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello!\n'

**Action-to-result echo** [CPP.C01.M01.ECHO]: We chose a message to aim for. We have not run any code yet.

### Word cards

- **code** [CPP.C01.M01.WORD.01]: Instructions written for a computer.

### Teacher accuracy and recovery

- std::cout names the standard output stream, not a function. << sends a value to it. The quoted \n adds a new line. Keep #include <iostream> and main visible with setup explanations; never imply this is a print() call.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- Let’s compare the predicted behaviour with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- We can stop looking at this example and return later.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CPP.C01.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C01.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C01.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C01.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C01.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C01.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C01.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C01.M02 — Find our writing place

3–5 minutes; not a limit, not shown as a timer

**Goal:** We write them in the code editor. The cursor marks where typing will go.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: editor.

**Bloo** [CPP.C01.M02.001]: Where do our instructions go?

**Bwoo** [CPP.C01.M02.002]: We write them in the code editor.

**Bwoo** [CPP.C01.M02.003]: The cursor marks where typing will go.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: editor.

**Bwoo** [CPP.C01.M02.004]: Focus the real editor. Find the cursor without changing another document.

**Bwoo** [CPP.C01.M02.005]: You can point, say it aloud, or ask a grown-up to help.

**Bloo** [CPP.C01.M02.006]: What should I look for?

**Bwoo** [CPP.C01.M02.007]: The editor has focus. That tells us where typing would go, not whether the code is correct.

**Required action and alternatives:** {"type": "focus-editor", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Focus the editor using touch or keyboard. No typing test is required.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C01.M02.008]: Focus the editor using touch or keyboard. No typing test is required.

**Bloo** [CPP.C01.M02.009]: The editor holds our code.

**Bwoo** [CPP.C01.M02.010]: The cursor marks the typing place.

**Required action and alternatives:** {"type": "focus-editor", "acceptedAlternatives": "Focus the editor using touch or keyboard. No typing test is required.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    std::cout << "Hello!" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello!\n'

**Action-to-result echo** [CPP.C01.M02.ECHO]: The editor has focus. That tells us where typing would go, not whether the code is correct.

### Word cards

- **editor** [CPP.C01.M02.WORD.01]: The place where we write code.
- **cursor** [CPP.C01.M02.WORD.02]: The marker for the typing position.

### Teacher accuracy and recovery

- std::cout names the standard output stream, not a function. << sends a value to it. The quoted \n adds a new line. Keep #include <iostream> and main visible with setup explanations; never imply this is a print() call.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- Let’s compare the predicted behaviour with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- We can stop looking at this example and return later.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CPP.C01.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C01.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C01.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C01.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C01.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C01.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C01.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C01.M03 — Show our first message

3–5 minutes; not a limit, not shown as a timer

**Goal:** This output instruction describes the message to show. We will predict it and inspect the source with Explain.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C01.M03.001]: How does our message reach the screen?

**Bwoo** [CPP.C01.M03.002]: This output instruction describes the message to show.

**Bwoo** [CPP.C01.M03.003]: We will predict it and inspect the source with Explain.

**Bloo** [CPP.C01.M03.004]: Can we press Run for C++?

**Bwoo** [CPP.C01.M03.005]: Not on this page yet. We can predict and inspect the code with Explain.

**Bwoo** [CPP.C01.M03.006]: std::cout sends output. The arrows send it the message.

**Bwoo** [CPP.C01.M03.007]: The quoted backslash-n asks for a new line. main is where this program starts.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C01.M03.008]: Predict the message, then use the real Explain control.

**Bwoo** [CPP.C01.M03.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C01.M03.010]: What should I look for?

**Bwoo** [CPP.C01.M03.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Inspect the same message again if you want. Look for the same result.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C01.M03.012]: Inspect the same message again if you want. Look for the same result.

**Bloo** [CPP.C01.M03.013]: We asked for a message.

**Bwoo** [CPP.C01.M03.014]: The explanation describes what happened.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Inspect the same message again if you want. Look for the same result.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    std::cout << "Hello!" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello!\n'

**Action-to-result echo** [CPP.C01.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **std::cout** [CPP.C01.M03.WORD.OUTPUT]: The standard output stream used by this example.
- **quotes** [CPP.C01.M03.WORD.02]: Marks surrounding text in this example.
- **string** [CPP.C01.M03.WORD.03]: A value made of text.
- **output** [CPP.C01.M03.WORD.04]: The place that displays what this program writes.

### Teacher accuracy and recovery

- std::cout names the standard output stream, not a function. << sends a value to it. The quoted \n adds a new line. Keep #include <iostream> and main visible with setup explanations; never imply this is a print() call.
- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- Let’s compare the predicted behaviour with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- We can stop looking at this example and return later.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CPP.C01.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C01.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C01.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C01.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C01.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C01.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C01.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C01.M04 — Find a missing mark

3–5 minutes; not a limit, not shown as a timer

**Goal:** The message needs its closing quote. We will try a separate broken example and repair one mark.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C01.M04.001]: What if a quote mark is missing?

**Bwoo** [CPP.C01.M04.002]: The message needs its closing quote.

**Bwoo** [CPP.C01.M04.003]: We will try a separate broken example and repair one mark.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C01.M04.004]: Try the separate broken practice example, inspect the source problem, insert the missing quote, then use Explain to inspect the repaired source.

**Bwoo** [CPP.C01.M04.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C01.M04.006]: What should I look for?

**Bwoo** [CPP.C01.M04.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Use the repaired example. Keep the actual error available in Technical details.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C01.M04.008]: Use the repaired example. Keep the actual error available in Technical details.

**Bloo** [CPP.C01.M04.009]: A missing mark stopped this example.

**Bwoo** [CPP.C01.M04.010]: Adding it let the message appear.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Use the repaired example. Keep the actual error available in Technical details.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    std::cout << "Hello!" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello!\n'

**Action-to-result echo** [CPP.C01.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Deliberate one-mark repair

```cpp
#include <iostream>

int main()
{
    std::cout << "Hello! << "\n";
    return 0;
}
```

Insert a straight double quote immediately after Hello! and before the existing closing punctuation.

Our message needs a quote mark at each end. Let’s look for the missing one.

Keep actual diagnostics under Technical details. Source checks must support the diagnosis.

### Word cards

- **error** [CPP.C01.M04.WORD.01]: A problem reported while preparing or running code.
- **debugging** [CPP.C01.M04.WORD.02]: Finding and fixing a problem in code.

### Teacher accuracy and recovery

- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- Let’s compare the predicted behaviour with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- We can stop looking at this example and return later.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CPP.C01.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C01.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C01.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C01.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C01.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C01.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C01.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)
- [CPP.C01.M04.REPAIR.01] Bwoo: Our message needs a quote mark at each end. Let’s look for the missing one. (trigger: confirmed-missing-quote)

## CPP.C01.M05 — Choose your own message

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. Change the text between the quotes. Keep the instruction and its marks.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C01.M05.001]: Can the message be mine?

**Bwoo** [CPP.C01.M05.002]: Yes.

**Bwoo** [CPP.C01.M05.003]: Change the text between the quotes.

**Bwoo** [CPP.C01.M05.004]: Keep the instruction and its marks.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C01.M05.005]: Choose a message, predict it, then edit and inspect.

**Bwoo** [CPP.C01.M05.006]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C01.M05.007]: What should I look for?

**Bwoo** [CPP.C01.M05.008]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Use any short message. Empty text is valid too; inspect the blank line rather than rejecting it.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C01.M05.009]: Use any short message. Empty text is valid too; inspect the blank line rather than rejecting it.

**Bloo** [CPP.C01.M05.010]: The words changed.

**Bwoo** [CPP.C01.M05.011]: The message in Output changed too.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Use any short message. Empty text is valid too; inspect the blank line rather than rejecting it.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    std::cout << "Moo!" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Moo!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Moo!\n'

**Action-to-result echo** [CPP.C01.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **Run** [CPP.C01.M05.WORD.01]: The control that starts actual execution.

### Teacher accuracy and recovery

- Look at the highlighted source and the goal.
- Compare the current code with the worked example.
- Offer a separate example copy; ask before any replacement.
- Let’s compare the predicted behaviour with what you wanted.
- This lesson cannot explain this change yet. We can keep your code and look together.
- The coding tool could not finish. This is not a mistake in your code.
- We can stop looking at this example and return later.
- Recognition: Supported edits must be explicitly recognised; compare current source and actual result. Never execute expressions inside a recogniser.
- Scope: Simple task variation described above; arbitrary programs require a fallback, not guessed understanding.
- Evidence limits: private prediction, understanding, whether an adult typed, attention.

**Exact help/feedback recording records:**

- [CPP.C01.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C01.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C01.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C01.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C01.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C01.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C01.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C01.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C01.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C01.CLOSE.03]: Yes. You can replay this chapter when you want.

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
