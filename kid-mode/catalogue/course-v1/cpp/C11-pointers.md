# CPP.C11 — A careful look at an address

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks.

## Teacher chapter card

- **bigIdea**: Explain an address, pointer and dereference without allocation or pointer arithmetic.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C11.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C11.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C11.OPEN.03]: What does this arrow point to?

**Bwoo** [CPP.C11.OPEN.04]: Explain an address, pointer and dereference without allocation or pointer arithmetic.

**Bloo** [CPP.C11.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C11.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C11.M01 — A place for a number

3–5 minutes; not a limit, not shown as a timer

**Goal:** A pointer can hold an address. This example starts with an ordinary number variable. We will draw the address link, not print its changing address.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C11.M01.001]: What does this arrow point to?

**Bwoo** [CPP.C11.M01.002]: A pointer can hold an address.

**Bwoo** [CPP.C11.M01.003]: This example starts with an ordinary number variable.

**Bwoo** [CPP.C11.M01.004]: We will draw the address link, not print its changing address.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C11.M01.005]: Predict the displayed value and inspect apples with Explain.

**Bwoo** [CPP.C11.M01.006]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C11.M01.007]: What should I look for?

**Bwoo** [CPP.C11.M01.008]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose another small number. No browser Run is available.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C11.M01.009]: Choose another small number. No browser Run is available.

**Bloo** [CPP.C11.M01.010]: The variable named an int.

**Bwoo** [CPP.C11.M01.011]: We inspected its value before its address.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose another small number. No browser Run is available.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
int main()
{
    int apples = 2;
    std::cout << apples << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '2\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '2\n'

**Action-to-result echo** [CPP.C11.M01.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **address** [CPP.C11.M01.WORD.01]: A location used to reach an object in memory.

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

- [CPP.C11.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C11.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C11.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C11.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C11.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C11.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C11.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C11.M02 — Keep its address

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. &apples gets the address of apples. int* declares a pointer to an int.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C11.M02.001]: Is a pointer the number itself?

**Bwoo** [CPP.C11.M02.002]: No.

**Bwoo** [CPP.C11.M02.003]: &apples gets the address of apples.

**Bwoo** [CPP.C11.M02.004]: int* declares a pointer to an int.

**Bloo** [CPP.C11.M02.005]: Why are the stars in two places?

**Bwoo** [CPP.C11.M02.006]: In int*, the star is part of declaring the pointer type. Later, *place follows a valid pointer.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C11.M02.007]: Point from place to apples in the explanation; inspect the declaration.

**Bwoo** [CPP.C11.M02.008]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C11.M02.009]: What should I look for?

**Bwoo** [CPP.C11.M02.010]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Rename place consistently. Do not require an exact numeric address.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C11.M02.011]: Rename place consistently. Do not require an exact numeric address.

**Bloo** [CPP.C11.M02.012]: The pointer held an address.

**Bwoo** [CPP.C11.M02.013]: The target was the int named apples.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Rename place consistently. Do not require an exact numeric address.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
int main()
{
    int apples = 2;
    int* place = &apples;
    std::cout << apples << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '2\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '2\n'

**Action-to-result echo** [CPP.C11.M02.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **pointer** [CPP.C11.M02.WORD.01]: A value holding an address or a null pointer value.
- **address-of** [CPP.C11.M02.WORD.02]: The & operation used here to get an object address.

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

- [CPP.C11.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C11.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C11.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C11.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C11.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C11.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C11.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C11.M03 — Read through the pointer

3–5 minutes; not a limit, not shown as a timer

**Goal:** *place follows this valid pointer to the int. This use of star is dereference, not multiplication.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C11.M03.001]: How do we reach the number?

**Bwoo** [CPP.C11.M03.002]: *place follows this valid pointer to the int.

**Bwoo** [CPP.C11.M03.003]: This use of star is dereference, not multiplication.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C11.M03.004]: Predict the value reached through place, then inspect the complete source.

**Bwoo** [CPP.C11.M03.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C11.M03.006]: What should I look for?

**Bwoo** [CPP.C11.M03.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change apples to three. Explain the star role in this location.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C11.M03.008]: Change apples to three. Explain the star role in this location.

**Bloo** [CPP.C11.M03.009]: The star followed a valid pointer.

**Bwoo** [CPP.C11.M03.010]: It reached the target value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change apples to three. Explain the star role in this location.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
int main()
{
    int apples = 2;
    int* place = &apples;
    std::cout << *place << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '2\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '2\n'

**Action-to-result echo** [CPP.C11.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **dereference** [CPP.C11.M03.WORD.01]: Following a valid pointer to reach its target object.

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

- [CPP.C11.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C11.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C11.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C11.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C11.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C11.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C11.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C11.M04 — Change through the link

3–5 minutes; not a limit, not shown as a timer

**Goal:** Assigning to *place changes the int that this pointer reaches. apples still names that same int.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C11.M04.001]: Can following it change apples?

**Bwoo** [CPP.C11.M04.002]: Assigning to *place changes the int that this pointer reaches.

**Bwoo** [CPP.C11.M04.003]: apples still names that same int.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C11.M04.004]: Predict apples after the indirect assignment. Use Explain, not a pretend inspect.

**Bwoo** [CPP.C11.M04.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C11.M04.006]: What should I look for?

**Bwoo** [CPP.C11.M04.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the assigned number and trace again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C11.M04.008]: Change the assigned number and trace again.

**Bloo** [CPP.C11.M04.009]: The assignment reached the int through its pointer.

**Bwoo** [CPP.C11.M04.010]: The named int would change.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change the assigned number and trace again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
int main()
{
    int apples = 2;
    int* place = &apples;
    *place = 3;
    std::cout << apples << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n'

**Action-to-result echo** [CPP.C11.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **indirect assignment** [CPP.C11.M04.WORD.01]: Assigning to the object reached through a pointer.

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

- [CPP.C11.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C11.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C11.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C11.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C11.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C11.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C11.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C11.M05 — A pointer with no target

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. nullptr means there is no target here. This example checks first and does not dereference it.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C11.M05.001]: Can we follow every pointer?

**Bwoo** [CPP.C11.M05.002]: No.

**Bwoo** [CPP.C11.M05.003]: nullptr means there is no target here.

**Bwoo** [CPP.C11.M05.004]: This example checks first and does not dereference it.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C11.M05.005]: Find the check and explain why no *place read is attempted.

**Bwoo** [CPP.C11.M05.006]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C11.M05.007]: What should I look for?

**Bwoo** [CPP.C11.M05.008]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep this example non-dereferencing. Do not ask a child to provoke undefined behaviour.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C11.M05.009]: Keep this example non-dereferencing. Do not ask a child to provoke undefined behaviour.

**Bloo** [CPP.C11.M05.010]: This pointer had no target.

**Bwoo** [CPP.C11.M05.011]: The check avoided following it.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Keep this example non-dereferencing. Do not ask a child to provoke undefined behaviour.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
int main()
{
    int* place = nullptr;
    if (place == nullptr)
    {
        std::cout << "No target" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'No target\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'No target\n'

**Action-to-result echo** [CPP.C11.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **nullptr** [CPP.C11.M05.WORD.01]: The C++ null pointer literal, representing no target here.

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

- [CPP.C11.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C11.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C11.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C11.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C11.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C11.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C11.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C11.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C11.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C11.CLOSE.03]: Yes. You can replay this chapter when you want.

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
