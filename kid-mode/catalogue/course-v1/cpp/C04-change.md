# CPP.C04 — Change a value

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Follow a name before and after assignment.
- **repositoryTopics**: assignment
- **prerequisites**: CPP chapters 1–3; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C04.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C04.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C04.OPEN.03]: Can pet refer to dog now?

**Bwoo** [CPP.C04.OPEN.04]: Follow a name before and after assignment.

**Bloo** [CPP.C04.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C04.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C04.M01 — A different pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. The later assignment changes the value we use through pet. It does not change the word cat everywhere.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C04.M01.001]: Can pet refer to dog now?

**Bwoo** [CPP.C04.M01.002]: Yes.

**Bwoo** [CPP.C04.M01.003]: The later assignment changes the value we use through pet.

**Bwoo** [CPP.C04.M01.004]: It does not change the word cat everywhere.

**Bloo** [CPP.C04.M01.005]: Why does the name have a kind?

**Bwoo** [CPP.C04.M01.006]: int declares a whole-number variable here. std::string declares text.

**Bwoo** [CPP.C04.M01.007]: The equals sign gives its first value. A later assignment can change that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C04.M01.008]: Predict the final message, then inspect.

**Bwoo** [CPP.C04.M01.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C04.M01.010]: What should I look for?

**Bwoo** [CPP.C04.M01.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Replace dog with another animal and inspect again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C04.M01.012]: Replace dog with another animal and inspect again.

**Bloo** [CPP.C04.M01.013]: The later assignment changed pet.

**Bwoo** [CPP.C04.M01.014]: We predicted its later value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Replace dog with another animal and inspect again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    pet = "dog";
    std::cout << pet << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'dog\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'dog\n'

**Action-to-result echo** [CPP.C04.M01.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **assignment** [CPP.C04.M01.WORD.01]: Giving a variable a value.

### Teacher accuracy and recovery

- std::string holds text and int holds a small whole number here. #include <string> supplies the string declarations. Declared types constrain the values we assign.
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

- [CPP.C04.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C04.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C04.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C04.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C04.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C04.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C04.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C04.M02 — Before and after

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. The first output happens before the change. A later assignment does not rewrite an earlier result.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C04.M02.001]: Will the first message change too?

**Bwoo** [CPP.C04.M02.002]: No.

**Bwoo** [CPP.C04.M02.003]: The first output happens before the change.

**Bwoo** [CPP.C04.M02.004]: A later assignment does not rewrite an earlier result.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C04.M02.005]: Predict both outputs, then inspect.

**Bwoo** [CPP.C04.M02.006]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C04.M02.007]: What should I look for?

**Bwoo** [CPP.C04.M02.008]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose two values and inspect which one each output used.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C04.M02.009]: Choose two values and inspect which one each output used.

**Bloo** [CPP.C04.M02.010]: The first output used the first value.

**Bwoo** [CPP.C04.M02.011]: The later output used the changed value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose two values and inspect which one each output used.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    std::cout << pet << "\n";
    pet = "dog";
    std::cout << pet << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\ndog\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\ndog\n'

**Action-to-result echo** [CPP.C04.M02.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **current value** [CPP.C04.M02.WORD.01]: The value reached at this point in the run.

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

- [CPP.C04.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C04.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C04.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C04.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C04.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C04.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C04.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C04.M03 — One more apple

3–5 minutes; not a limit, not shown as a timer

**Goal:** Read the old number, add one, then assign the result. The old value helps make the new one.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C04.M03.001]: How can two become three?

**Bwoo** [CPP.C04.M03.002]: Read the old number, add one, then assign the result.

**Bwoo** [CPP.C04.M03.003]: The old value helps make the new one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C04.M03.004]: Predict the new count, then inspect.

**Bwoo** [CPP.C04.M03.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C04.M03.006]: What should I look for?

**Bwoo** [CPP.C04.M03.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Start at three instead of two. Keep adding one.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C04.M03.008]: Start at three instead of two. Keep adding one.

**Bloo** [CPP.C04.M03.009]: We read the old count first.

**Bwoo** [CPP.C04.M03.010]: The result became the new count.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Start at three instead of two. Keep adding one.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    int count = 2;
    count = count + 1;
    std::cout << count << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n'

**Action-to-result echo** [CPP.C04.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **operator** [CPP.C04.M03.WORD.01]: A mark that performs an operation, such as plus.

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

- [CPP.C04.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C04.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C04.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C04.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C04.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C04.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C04.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C04.M04 — Two different names

3–5 minutes; not a limit, not shown as a timer

**Goal:** These are two separate small number variables. Changing apples does not assign a new number to pears.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C04.M04.001]: Does changing apples change pears?

**Bwoo** [CPP.C04.M04.002]: These are two separate small number variables.

**Bwoo** [CPP.C04.M04.003]: Changing apples does not assign a new number to pears.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C04.M04.004]: Predict both counts, then inspect.

**Bwoo** [CPP.C04.M04.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C04.M04.006]: What should I look for?

**Bwoo** [CPP.C04.M04.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change only pears and inspect which output changes.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C04.M04.008]: Change only pears and inspect which output changes.

**Bloo** [CPP.C04.M04.009]: Different names can track separate information.

**Bwoo** [CPP.C04.M04.010]: We changed only one here.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change only pears and inspect which output changes.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    int apples = 2;
    int pears = 1;
    apples = 3;
    std::cout << apples << "\n";
    std::cout << pears << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n1\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n1\n'

**Action-to-result echo** [CPP.C04.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **declaration** [CPP.C04.M04.WORD.01]: Introducing a variable in languages that use declarations.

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

- [CPP.C04.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C04.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C04.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C04.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C04.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C04.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C04.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C04.M05 — Find the changed name

3–5 minutes; not a limit, not shown as a timer

**Goal:** The changed value went to another name. Read the spelling at each assignment before changing anything.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C04.M05.001]: Why did our pet stay a cat?

**Bwoo** [CPP.C04.M05.002]: The changed value went to another name.

**Bwoo** [CPP.C04.M05.003]: Read the spelling at each assignment before changing anything.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C04.M05.004]: Inspect the valid example. Change the second assignment to pet, then inspect again.

**Bwoo** [CPP.C04.M05.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C04.M05.006]: What should I look for?

**Bwoo** [CPP.C04.M05.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Keep two names if that is your intention; explain which name each output reads.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C04.M05.008]: Keep two names if that is your intention; explain which name each output reads.

**Bloo** [CPP.C04.M05.009]: This code describes an unexpected result.

**Bwoo** [CPP.C04.M05.010]: Reading the names explains why.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Keep two names if that is your intention; explain which name each output reads.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    std::string pets = "dog";
    std::cout << pet << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [CPP.C04.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **bug** [CPP.C04.M05.WORD.01]: A problem in code that makes it behave differently from what we intend.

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

- [CPP.C04.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C04.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C04.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C04.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C04.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C04.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C04.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C04.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C04.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C04.CLOSE.03]: Yes. You can replay this chapter when you want.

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
