# CPP.C07 — Keep a small collection

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Use positions to read and change several values.
- **repositoryTopics**: variables, loops
- **prerequisites**: CPP chapters 1–6; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C07.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C07.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C07.OPEN.03]: Can one collection keep both animals?

**Bwoo** [CPP.C07.OPEN.04]: Use positions to read and change several values.

**Bloo** [CPP.C07.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C07.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C07.M01 — Two pets together

3–5 minutes; not a limit, not shown as a timer

**Goal:** This collection keeps cat and dog in order. We can reach its first item by position zero.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C07.M01.001]: Can one collection keep both animals?

**Bwoo** [CPP.C07.M01.002]: This collection keeps cat and dog in order.

**Bwoo** [CPP.C07.M01.003]: We can reach its first item by position zero.

**Bloo** [CPP.C07.M01.004]: What is this vector?

**Bwoo** [CPP.C07.M01.005]: It is a growable sequence. This one keeps text values.

**Bwoo** [CPP.C07.M01.006]: The angle brackets say the item kind. The include makes the library names available.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C07.M01.007]: Predict the item at zero, then inspect.

**Bwoo** [CPP.C07.M01.008]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C07.M01.009]: What should I look for?

**Bwoo** [CPP.C07.M01.010]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the first animal and inspect position zero again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C07.M01.011]: Change the first animal and inspect position zero again.

**Bloo** [CPP.C07.M01.012]: One collection kept two values.

**Bwoo** [CPP.C07.M01.013]: Position zero reached the first one.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change the first animal and inspect position zero again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>
#include <vector>

int main()
{
    std::vector<std::string> pets = {"cat", "dog"};
    std::cout << pets[0] << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [CPP.C07.M01.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **collection** [CPP.C07.M01.WORD.01]: Several values kept together in an organised way.

### Teacher accuracy and recovery

- Use std::vector<std::string>, a growable sequence of text. Explain #include <vector>, the item-type notation and push_back as setup in separate replayable beats. size gives the count.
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

- [CPP.C07.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C07.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C07.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C07.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C07.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C07.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C07.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C07.M02 — Find the next item

3–5 minutes; not a limit, not shown as a timer

**Goal:** In this sequence, positions start at zero. The second item is at position one.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C07.M02.001]: Is the second position two?

**Bwoo** [CPP.C07.M02.002]: In this sequence, positions start at zero.

**Bwoo** [CPP.C07.M02.003]: The second item is at position one.

**Bloo** [CPP.C07.M02.004]: What is this vector?

**Bwoo** [CPP.C07.M02.005]: It is a growable sequence. This one keeps text values.

**Bwoo** [CPP.C07.M02.006]: The angle brackets say the item kind. The include makes the library names available.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C07.M02.007]: Predict position one, then inspect.

**Bwoo** [CPP.C07.M02.008]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C07.M02.009]: What should I look for?

**Bwoo** [CPP.C07.M02.010]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Swap the items and predict positions zero and one.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C07.M02.011]: Swap the items and predict positions zero and one.

**Bloo** [CPP.C07.M02.012]: Position one reached the second item.

**Bwoo** [CPP.C07.M02.013]: Position numbers start at zero here.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Swap the items and predict positions zero and one.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>
#include <vector>

int main()
{
    std::vector<std::string> pets = {"cat", "dog"};
    std::cout << pets[1] << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'dog\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'dog\n'

**Action-to-result echo** [CPP.C07.M02.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **position** [CPP.C07.M02.WORD.01]: A numbered place in this sequence.

### Teacher accuracy and recovery

- Use std::vector<std::string>, a growable sequence of text. Explain #include <vector>, the item-type notation and push_back as setup in separate replayable beats. size gives the count.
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

- [CPP.C07.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C07.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C07.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C07.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C07.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C07.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C07.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C07.M03 — Change one item

3–5 minutes; not a limit, not shown as a timer

**Goal:** Assign a new value at position zero. This changes that item in this collection.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C07.M03.001]: Can cat become fox without changing dog?

**Bwoo** [CPP.C07.M03.002]: Assign a new value at position zero.

**Bwoo** [CPP.C07.M03.003]: This changes that item in this collection.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C07.M03.004]: Predict both items after the assignment, then inspect.

**Bwoo** [CPP.C07.M03.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C07.M03.006]: What should I look for?

**Bwoo** [CPP.C07.M03.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change position one instead. Keep both positions in range.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C07.M03.008]: Change position one instead. Keep both positions in range.

**Bloo** [CPP.C07.M03.009]: One position got a new value.

**Bwoo** [CPP.C07.M03.010]: The other item stayed the same.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change position one instead. Keep both positions in range.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>
#include <vector>

int main()
{
    std::vector<std::string> pets = {"cat", "dog"};
    pets[0] = "fox";
    std::cout << pets[0] << "\n";
    std::cout << pets[1] << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'fox\ndog\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'fox\ndog\n'

**Action-to-result echo** [CPP.C07.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **element** [CPP.C07.M03.WORD.01]: Another word for an item in a collection.

### Teacher accuracy and recovery

- Use std::vector<std::string>, a growable sequence of text. Explain #include <vector>, the item-type notation and push_back as setup in separate replayable beats. size gives the count.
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

- [CPP.C07.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C07.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C07.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C07.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C07.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C07.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C07.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C07.M04 — Add one more

3–5 minutes; not a limit, not shown as a timer

**Goal:** This growable collection has an operation that adds an item at the end. Existing items keep their order.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C07.M04.001]: Can the collection grow?

**Bwoo** [CPP.C07.M04.002]: This growable collection has an operation that adds an item at the end.

**Bwoo** [CPP.C07.M04.003]: Existing items keep their order.

**Bloo** [CPP.C07.M04.004]: What is this vector?

**Bwoo** [CPP.C07.M04.005]: It is a growable sequence. This one keeps text values.

**Bwoo** [CPP.C07.M04.006]: The angle brackets say the item kind. The include makes the library names available.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C07.M04.007]: Predict the new last animal, then inspect.

**Bwoo** [CPP.C07.M04.008]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C07.M04.009]: What should I look for?

**Bwoo** [CPP.C07.M04.010]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Add a different animal at the end and show its position.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C07.M04.011]: Add a different animal at the end and show its position.

**Bloo** [CPP.C07.M04.012]: An item was added at the end.

**Bwoo** [CPP.C07.M04.013]: Earlier items kept their positions.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Add a different animal at the end and show its position.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>
#include <vector>

int main()
{
    std::vector<std::string> pets = {"cat", "dog"};
    pets.push_back("fox");
    std::cout << pets[2] << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'fox\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'fox\n'

**Action-to-result echo** [CPP.C07.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **method** [CPP.C07.M04.WORD.01]: A function used through an object or value in this example.

### Teacher accuracy and recovery

- Use std::vector<std::string>, a growable sequence of text. Explain #include <vector>, the item-type notation and push_back as setup in separate replayable beats. size gives the count.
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

- [CPP.C07.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C07.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C07.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C07.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C07.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C07.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C07.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C07.M05 — How many items?

3–5 minutes; not a limit, not shown as a timer

**Goal:** Not directly. A two-item sequence has positions zero and one. Use the collection size operation to count items.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C07.M05.001]: Does the last position tell us the count?

**Bwoo** [CPP.C07.M05.002]: Not directly.

**Bwoo** [CPP.C07.M05.003]: A two-item sequence has positions zero and one.

**Bwoo** [CPP.C07.M05.004]: Use the collection size operation to count items.

**Bloo** [CPP.C07.M05.005]: What is this vector?

**Bwoo** [CPP.C07.M05.006]: It is a growable sequence. This one keeps text values.

**Bwoo** [CPP.C07.M05.007]: The angle brackets say the item kind. The include makes the library names available.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C07.M05.008]: Predict the count, then inspect.

**Bwoo** [CPP.C07.M05.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C07.M05.010]: What should I look for?

**Bwoo** [CPP.C07.M05.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Add one item and check the size again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C07.M05.012]: Add one item and check the size again.

**Bloo** [CPP.C07.M05.013]: The count tells how many items.

**Bwoo** [CPP.C07.M05.014]: It is different from the last position.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Add one item and check the size again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>
#include <vector>

int main()
{
    std::vector<std::string> pets = {"cat", "dog"};
    std::cout << pets.size() << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '2\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '2\n'

**Action-to-result echo** [CPP.C07.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **length** [CPP.C07.M05.WORD.01]: The number of items in this collection.

### Teacher accuracy and recovery

- Use std::vector<std::string>, a growable sequence of text. Explain #include <vector>, the item-type notation and push_back as setup in separate replayable beats. size gives the count.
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

- [CPP.C07.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C07.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C07.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C07.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C07.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C07.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C07.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C07.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C07.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C07.CLOSE.03]: Yes. You can replay this chapter when you want.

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
