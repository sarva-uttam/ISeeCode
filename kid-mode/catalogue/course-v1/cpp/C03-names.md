# CPP.C03 — Give a value a name

Language: C++. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Use a name to refer to a value.
- **repositoryTopics**: variables, parts-of-code
- **prerequisites**: CPP chapters 1–2; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–explain–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: The include makes library declarations available. The program starts in main, not at the first line of the file. main returns 0 to report successful completion; it does not print 0.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CPP.C03.OPEN.01]: Let’s try C++ together.

**Bwoo** [CPP.C03.OPEN.02]: We can inspect C++ here. This page cannot run it yet.

**Bloo** [CPP.C03.OPEN.03]: Can we keep the word cat for later?

**Bwoo** [CPP.C03.OPEN.04]: Use a name to refer to a value.

**Bloo** [CPP.C03.OPEN.05]: Can we look at a little example?

**Bwoo** [CPP.C03.OPEN.06]: Yes. We can pause whenever you want.

## CPP.C03.M01 — A name for our pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** We can give the value a name. This example uses pet to reach the text cat.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C03.M01.001]: Can we keep the word cat for later?

**Bwoo** [CPP.C03.M01.002]: We can give the value a name.

**Bwoo** [CPP.C03.M01.003]: This example uses pet to reach the text cat.

**Bloo** [CPP.C03.M01.004]: Why does the name have a kind?

**Bwoo** [CPP.C03.M01.005]: int declares a whole-number variable here. std::string declares text.

**Bwoo** [CPP.C03.M01.006]: The equals sign gives its first value. A later assignment can change that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C03.M01.007]: Predict what displaying pet will show, then inspect.

**Bwoo** [CPP.C03.M01.008]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C03.M01.009]: What should I look for?

**Bwoo** [CPP.C03.M01.010]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change cat to another animal. Keep the name pet.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C03.M01.011]: Change cat to another animal. Keep the name pet.

**Bloo** [CPP.C03.M01.012]: pet refers to a value.

**Bwoo** [CPP.C03.M01.013]: Showing pet shows that value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Change cat to another animal. Keep the name pet.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    std::cout << pet << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [CPP.C03.M01.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **variable** [CPP.C03.M01.WORD.01]: A name used to reach a value in this program.
- **value** [CPP.C03.M01.WORD.02]: A piece of information a program uses.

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

- [CPP.C03.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C03.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C03.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C03.M01.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C03.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C03.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C03.M01.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C03.M02 — Use the same name

3–5 minutes; not a limit, not shown as a timer

**Goal:** No. Use pet without quotes when you want its value. Use the same spelling each time.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C03.M02.001]: Do I type the animal again?

**Bwoo** [CPP.C03.M02.002]: No.

**Bwoo** [CPP.C03.M02.003]: Use pet without quotes when you want its value.

**Bwoo** [CPP.C03.M02.004]: Use the same spelling each time.

**Bloo** [CPP.C03.M02.005]: Why does the name have a kind?

**Bwoo** [CPP.C03.M02.006]: int declares a whole-number variable here. std::string declares text.

**Bwoo** [CPP.C03.M02.007]: The equals sign gives its first value. A later assignment can change that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C03.M02.008]: Find where pet is introduced and where its value is read. Use Explain.

**Bwoo** [CPP.C03.M02.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C03.M02.010]: What should I look for?

**Bwoo** [CPP.C03.M02.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Rename pet to animal in both places, then inspect.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C03.M02.012]: Rename pet to animal in both places, then inspect.

**Bloo** [CPP.C03.M02.013]: One spelling connects these uses.

**Bwoo** [CPP.C03.M02.014]: The output instruction reads the named value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Rename pet to animal in both places, then inspect.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    std::cout << pet << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\n'

**Action-to-result echo** [CPP.C03.M02.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **identifier** [CPP.C03.M02.WORD.01]: A name written in code.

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

- [CPP.C03.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C03.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C03.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C03.M02.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C03.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C03.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C03.M02.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C03.M03 — Name or written word?

3–5 minutes; not a limit, not shown as a timer

**Goal:** Quotes make the written text pet. Without quotes, pet asks for the value reached by that name.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C03.M03.001]: Why does this one show pet?

**Bwoo** [CPP.C03.M03.002]: Quotes make the written text pet.

**Bwoo** [CPP.C03.M03.003]: Without quotes, pet asks for the value reached by that name.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C03.M03.004]: Predict the two different output lines, then inspect.

**Bwoo** [CPP.C03.M03.005]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C03.M03.006]: What should I look for?

**Bwoo** [CPP.C03.M03.007]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose a new value and compare the two outputs again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C03.M03.008]: Choose a new value and compare the two outputs again.

**Bloo** [CPP.C03.M03.009]: Quoted text stays written text.

**Bwoo** [CPP.C03.M03.010]: An unquoted name is used to reach its value.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose a new value and compare the two outputs again.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    std::string pet = "cat";
    std::cout << pet << "\n";
    std::cout << "pet" << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\npet\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\npet\n'

**Action-to-result echo** [CPP.C03.M03.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **literal** [CPP.C03.M03.WORD.01]: A value written directly in code.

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

- [CPP.C03.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C03.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C03.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C03.M03.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C03.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C03.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C03.M03.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C03.M04 — A small number

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. This example gives count the whole number three. It displays the number without quotes.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C03.M04.001]: Can a name refer to a number?

**Bwoo** [CPP.C03.M04.002]: Yes.

**Bwoo** [CPP.C03.M04.003]: This example gives count the whole number three.

**Bwoo** [CPP.C03.M04.004]: It displays the number without quotes.

**Bloo** [CPP.C03.M04.005]: Why does the name have a kind?

**Bwoo** [CPP.C03.M04.006]: int declares a whole-number variable here. std::string declares text.

**Bwoo** [CPP.C03.M04.007]: The equals sign gives its first value. A later assignment can change that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C03.M04.008]: Predict count, then inspect.

**Bwoo** [CPP.C03.M04.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C03.M04.010]: What should I look for?

**Bwoo** [CPP.C03.M04.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Choose another whole number from zero to five.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C03.M04.012]: Choose another whole number from zero to five.

**Bloo** [CPP.C03.M04.013]: A value can be text or a number.

**Bwoo** [CPP.C03.M04.014]: This count is a number.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Choose another whole number from zero to five.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>

int main()
{
    int count = 3;
    std::cout << count << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n'

**Action-to-result echo** [CPP.C03.M04.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **whole number** [CPP.C03.M04.WORD.01]: A number such as zero, one or two, without a fraction.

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

- [CPP.C03.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C03.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C03.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C03.M04.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C03.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C03.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C03.M04.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## CPP.C03.M05 — Text is not a number

3–5 minutes; not a limit, not shown as a timer

**Goal:** One is the number three. The other is the text character three. They can look the same when shown.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CPP.C03.M05.001]: Are these two threes the same kind?

**Bwoo** [CPP.C03.M05.002]: One is the number three.

**Bwoo** [CPP.C03.M05.003]: The other is the text character three.

**Bwoo** [CPP.C03.M05.004]: They can look the same when shown.

**Bloo** [CPP.C03.M05.005]: Why does the name have a kind?

**Bwoo** [CPP.C03.M05.006]: int declares a whole-number variable here. std::string declares text.

**Bwoo** [CPP.C03.M05.007]: The equals sign gives its first value. A later assignment can change that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: explain.

**Bwoo** [CPP.C03.M05.008]: Find the quotes and the number. Inspect, then point to which value is text.

**Bwoo** [CPP.C03.M05.009]: Predict what this code would do. Use Explain; this page cannot run C++ yet.

**Bloo** [CPP.C03.M05.010]: What should I look for?

**Bwoo** [CPP.C03.M05.011]: Compare your prediction with this source. We are explaining what it would show, not watching it run.

**Required action and alternatives:** {"type": "explain", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try the number four and the text four. Output alone does not prove their kinds.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CPP.C03.M05.012]: Try the number four and the text four. Output alone does not prove their kinds.

**Bloo** [CPP.C03.M05.013]: Two outputs can look alike.

**Bwoo** [CPP.C03.M05.014]: Their values can have different kinds.

**Required action and alternatives:** {"type": "explain", "acceptedAlternatives": "Try the number four and the text four. Output alone does not prove their kinds.", "tapCannotBypass": true}

### Exact complete source

```cpp
#include <iostream>
#include <string>

int main()
{
    int count = 3;
    std::string word = "3";
    std::cout << count << "\n";
    std::cout << word << "\n";
    return 0;
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '3\n3\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '3\n3\n'

**Action-to-result echo** [CPP.C03.M05.ECHO]: This prediction describes the highlighted instruction. It is not a recorded run.

### Word cards

- **type** [CPP.C03.M05.WORD.01]: The kind of a value.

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

- [CPP.C03.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CPP.C03.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CPP.C03.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CPP.C03.M05.HELP.04] Bwoo: Let’s compare the predicted behaviour with what you wanted. (trigger: validUnexpected)
- [CPP.C03.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CPP.C03.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CPP.C03.M05.HELP.07] Interface: We can stop looking at this example and return later. (trigger: stopped)

## Closing conversation

**Bwoo** [CPP.C03.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CPP.C03.CLOSE.02]: Can we look again another time?

**Bwoo** [CPP.C03.CLOSE.03]: Yes. You can replay this chapter when you want.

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
