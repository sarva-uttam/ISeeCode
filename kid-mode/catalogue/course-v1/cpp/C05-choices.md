# CPP.C05 — Let the program choose

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Use a true-or-false check to choose a path.
- **repositoryTopics**: conditions
- **prerequisites**: CPP chapters 1–4; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C05.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C05.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C05.OPEN.03]: How can the program check our pet?

**Bwoo** [CPP.C05.OPEN.04]: Use a true-or-false check to choose a path.

**Bloo** [CPP.C05.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C05.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C05.M01 — Are these values the same?

3–5 minutes; not a limit, not shown as a timer

**Goal:** This comparison checks whether pet has the text cat. Its answer is true or false.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C05.M01.001]: How can the program check our pet?

**Bwoo** [CPP.C05.M01.002]: This comparison checks whether pet has the text cat.

**Bwoo** [CPP.C05.M01.003]: Its answer is true or false.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C05.M01.004]: Predict the check, then inspect.

**Bwoo** [CPP.C05.M01.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C05.M01.006]: What should I look for?

**Bwoo** [CPP.C05.M01.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change cat to dog in one place only. Predict the check again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C05.M01.008]: Change cat to dog in one place only. Predict the check again.

**Bloo** [CPP.C05.M01.009]: A comparison asks a question.

**Bwoo** [CPP.C05.M01.010]: Its answer is a true-or-false value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change cat to dog in one place only. Predict the check again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    if (pet == "cat")
    {
        std::cout << "true" << "\n";
    }
    else
    {
        std::cout << "false" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'true\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'true\n'

**Action-to-result echo** [CPP.C05.M01.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **comparison** [CPP.C05.M01.WORD.01]: Code that checks how values relate.
- **Boolean** [CPP.C05.M01.WORD.02]: A true-or-false value.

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

- [CPP.C05.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C05.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C05.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C05.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C05.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C05.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C05.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C05.M02 — A message only sometimes

3–5 minutes; not a limit, not shown as a timer

**Goal:** The if instruction runs its grouped message only when this check is true.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C05.M02.001]: Can a message wait for a check?

**Bwoo** [CPP.C05.M02.002]: The if instruction runs its grouped message only when this check is true.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C05.M02.003]: Predict whether Meow appears, then inspect.

**Bwoo** [CPP.C05.M02.004]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C05.M02.005]: What should I look for?

**Bwoo** [CPP.C05.M02.006]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change pet to dog. No message from this if is a valid result.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C05.M02.007]: Change pet to dog. No message from this if is a valid result.

**Bloo** [CPP.C05.M02.008]: The check controls this group.

**Bwoo** [CPP.C05.M02.009]: A false check skips it.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change pet to dog. No message from this if is a valid result.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    if (pet == "cat")
    {
        std::cout << "Meow!" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Meow!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Meow!\n'

**Action-to-result echo** [CPP.C05.M02.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **condition** [CPP.C05.M02.WORD.01]: A check used to decide what happens.
- **if** [CPP.C05.M02.WORD.02]: A keyword that introduces a conditional choice.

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

- [CPP.C05.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C05.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C05.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C05.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C05.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C05.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C05.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C05.M03 — A second path

3–5 minutes; not a limit, not shown as a timer

**Goal:** The else group gives the other path. In this example, one of the two messages runs.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C05.M03.001]: What happens when the check is false?

**Bwoo** [CPP.C05.M03.002]: The else group gives the other path.

**Bwoo** [CPP.C05.M03.003]: In this example, one of the two messages runs.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C05.M03.004]: Predict which message appears, then inspect.

**Bwoo** [CPP.C05.M03.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C05.M03.006]: What should I look for?

**Bwoo** [CPP.C05.M03.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose cat or dog and predict the matching branch.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C05.M03.008]: Choose cat or dog and predict the matching branch.

**Bloo** [CPP.C05.M03.009]: One check chose between two groups.

**Bwoo** [CPP.C05.M03.010]: Only the chosen message would appear.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose cat or dog and predict the matching branch.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    if (pet == "cat")
    {
        std::cout << "Meow!" << "\n";
    }
    else
    {
        std::cout << "Hello, pet!" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Meow!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Meow!\n'

**Action-to-result echo** [CPP.C05.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **else** [CPP.C05.M03.WORD.01]: A keyword introducing the alternative branch.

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

- [CPP.C05.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C05.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C05.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C05.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C05.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C05.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C05.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C05.M04 — Enough apples?

3–5 minutes; not a limit, not shown as a timer

**Goal:** The greater-than sign asks whether apples is bigger than two. It is not an assignment.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C05.M04.001]: Can we check a number too?

**Bwoo** [CPP.C05.M04.002]: The greater-than sign asks whether apples is bigger than two.

**Bwoo** [CPP.C05.M04.003]: It is not an assignment.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C05.M04.004]: Predict the branch for three apples, then inspect.

**Bwoo** [CPP.C05.M04.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C05.M04.006]: What should I look for?

**Bwoo** [CPP.C05.M04.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try one, two and three separately. Equality with two is not greater than two.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C05.M04.008]: Try one, two and three separately. Equality with two is not greater than two.

**Bloo** [CPP.C05.M04.009]: The number changed the comparison.

**Bwoo** [CPP.C05.M04.010]: The comparison chose the message.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Try one, two and three separately. Equality with two is not greater than two.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    int apples = 3;
    if (apples > 2)
    {
        std::cout << "More than two" << "\n";
    }
    else
    {
        std::cout << "Two or fewer" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'More than two\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'More than two\n'

**Action-to-result echo** [CPP.C05.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **greater than** [CPP.C05.M04.WORD.01]: Bigger than, written with > in this example.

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

- [CPP.C05.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C05.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C05.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C05.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C05.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C05.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C05.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C05.M05 — Read the condition carefully

3–5 minutes; not a limit, not shown as a timer

**Goal:** A valid comparison may ask a different question from the one we wanted. Read the value being compared.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C05.M05.001]: Why did it choose that message?

**Bwoo** [CPP.C05.M05.002]: A valid comparison may ask a different question from the one we wanted.

**Bwoo** [CPP.C05.M05.003]: Read the value being compared.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C05.M05.004]: Inspect, then change the compared text from dog to cat and inspect again.

**Bwoo** [CPP.C05.M05.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C05.M05.006]: What should I look for?

**Bwoo** [CPP.C05.M05.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose a different animal and update the intended check.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C05.M05.008]: Choose a different animal and update the intended check.

**Bloo** [CPP.C05.M05.009]: This was a valid program.

**Bwoo** [CPP.C05.M05.010]: We changed its question to match our intention.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose a different animal and update the intended check.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    if (pet == "dog")
    {
        std::cout << "Meow!" << "\n";
    }
    else
    {
        std::cout << "Hello, pet!" << "\n";
    }
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hello, pet!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hello, pet!\n'

**Action-to-result echo** [CPP.C05.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **branch** [CPP.C05.M05.WORD.01]: One possible path through a choice.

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

- [CPP.C05.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C05.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C05.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C05.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C05.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C05.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C05.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C05.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C05.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C05.CLOSE.03]: Yes. You can replay this chapter when you want.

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
