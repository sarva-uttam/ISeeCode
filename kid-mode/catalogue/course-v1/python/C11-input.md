# PY.C11 — Let the program read your answer

Language: Python. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks.

## Teacher chapter card

- **bigIdea**: Read pre-supplied text without pretending the page is a live conversation.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Python reads this file from the top. Indented lines belong to the instruction above them.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [PY.C11.OPEN.01]: Let’s try Python together.

**Bloo** [PY.C11.OPEN.02]: Does the program wait for me to type here?

**Bwoo** [PY.C11.OPEN.03]: Read pre-supplied text without pretending the page is a live conversation.

**Bloo** [PY.C11.OPEN.04]: Can we look at a little example?

**Bwoo** [PY.C11.OPEN.05]: Yes. We can pause whenever you want.

## PY.C11.M01 — Where does my answer go?

3–5 minutes; not a limit, not shown as a timer

**Goal:** For this runner, type your answer in Program input before Run. The program reads it when it reaches input.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C11.M01.001]: Does the program wait for me to type here?

**Bwoo** [PY.C11.M01.002]: For this runner, type your answer in Program input before Run.

**Bwoo** [PY.C11.M01.003]: The program reads it when it reaches input.

**Bloo** [PY.C11.M01.004]: Where does the answer go after input reads it?

**Bwoo** [PY.C11.M01.005]: The assignment gives name the text that input returns. Then print shows that value.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C11.M01.006]: Find Program input, enter Bloo on one line, predict and run.

**Bwoo** [PY.C11.M01.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C11.M01.008]: What should I look for?

**Bwoo** [PY.C11.M01.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try a fictional name instead. Do not require personal information.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C11.M01.010]: Try a fictional name instead. Do not require personal information.

**Bloo** [PY.C11.M01.011]: We prepared text before starting.

**Bwoo** [PY.C11.M01.012]: The read operation took its next line.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try a fictional name instead. Do not require personal information.", "tapCannotBypass": true}

### Exact complete source

```python
name = input()
print(name)
```

**Program input:** 'Bloo\n'

**Expected stdout — prediction, not a fabricated child result:** 'Bloo\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Bloo\n'

**Action-to-result echo** [PY.C11.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input** [PY.C11.M01.WORD.01]: Text a program reads.
- **standard input** [PY.C11.M01.WORD.02]: The prepared stream of text this program reads.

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

- [PY.C11.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C11.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C11.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C11.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C11.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C11.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C11.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C11.M02 — A question in Output

3–5 minutes; not a limit, not shown as a timer

**Goal:** The words given to input are a prompt. They appear in Output before the value is read.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C11.M02.001]: Where will the question appear?

**Bwoo** [PY.C11.M02.002]: The words given to input are a prompt.

**Bwoo** [PY.C11.M02.003]: They appear in Output before the value is read.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C11.M02.004]: Enter Bloo before Run. Predict the question and answer line.

**Bwoo** [PY.C11.M02.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C11.M02.006]: What should I look for?

**Bwoo** [PY.C11.M02.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change only the prompt. Keep a supplied answer.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C11.M02.008]: Change only the prompt. Keep a supplied answer.

**Bloo** [PY.C11.M02.009]: The prompt was output.

**Bwoo** [PY.C11.M02.010]: The answer came from prepared input.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change only the prompt. Keep a supplied answer.", "tapCannotBypass": true}

### Exact complete source

```python
name = input("Name? ")
print(name)
```

**Program input:** 'Bloo\n'

**Expected stdout — prediction, not a fabricated child result:** 'Name? Bloo\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Name? Bloo\n'

**Action-to-result echo** [PY.C11.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **prompt** [PY.C11.M02.WORD.01]: A message asking for information.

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

- [PY.C11.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C11.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C11.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C11.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C11.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C11.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C11.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C11.M03 — Two answers in order

3–5 minutes; not a limit, not shown as a timer

**Goal:** Each input call reads the next input line. Prepare two lines in the same order.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C11.M03.001]: Which answer will it read first?

**Bwoo** [PY.C11.M03.002]: Each input call reads the next input line.

**Bwoo** [PY.C11.M03.003]: Prepare two lines in the same order.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C11.M03.004]: Supply cat then Meow on separate lines and run.

**Bwoo** [PY.C11.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C11.M03.006]: What should I look for?

**Bwoo** [PY.C11.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Use another animal and sound, still on two lines.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C11.M03.008]: Use another animal and sound, still on two lines.

**Bloo** [PY.C11.M03.009]: Two calls read two lines in order.

**Bwoo** [PY.C11.M03.010]: We supplied both before starting.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Use another animal and sound, still on two lines.", "tapCannotBypass": true}

### Exact complete source

```python
pet = input()
sound = input()
print(pet)
print(sound)
```

**Program input:** 'cat\nMeow\n'

**Expected stdout — prediction, not a fabricated child result:** 'cat\nMeow\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\nMeow\n'

**Action-to-result echo** [PY.C11.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input line** [PY.C11.M03.WORD.01]: One line in the prepared input stream.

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

- [PY.C11.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C11.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C11.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C11.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C11.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C11.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C11.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C11.M04 — An empty line or no line?

3–5 minutes; not a limit, not shown as a timer

**Goal:** An empty line is text with no characters. No available line is different and can raise EOFError.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C11.M04.001]: Why did this run stop?

**Bwoo** [PY.C11.M04.002]: An empty line is text with no characters.

**Bwoo** [PY.C11.M04.003]: No available line is different and can raise EOFError.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C11.M04.004]: Run once with one blank input line. Then deliberately clear input in a separate practice run and inspect the real error.

**Bwoo** [PY.C11.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C11.M04.006]: What should I look for?

**Bwoo** [PY.C11.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Restore one line before retrying. No silent default answer is inserted.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C11.M04.008]: Restore one line before retrying. No silent default answer is inserted.

**Bloo** [PY.C11.M04.009]: An empty line still counts as a line.

**Bwoo** [PY.C11.M04.010]: No line left is different.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Restore one line before retrying. No silent default answer is inserted.", "tapCannotBypass": true}

### Exact complete source

```python
name = input()
print(name)
```

**Program input:** '\n'

**Expected stdout — prediction, not a fabricated child result:** '\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '\n'

**Action-to-result echo** [PY.C11.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **EOFError** [PY.C11.M04.WORD.01]: The Python error raised here when input has no next line.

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

- [PY.C11.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C11.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C11.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C11.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C11.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C11.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C11.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C11.M05 — Your answer, your message

3–5 minutes; not a limit, not shown as a timer

**Goal:** Yes. Choose a word in Program input. This program reads that word and shows it.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C11.M05.001]: Can I choose what it reads?

**Bwoo** [PY.C11.M05.002]: Yes.

**Bwoo** [PY.C11.M05.003]: Choose a word in Program input.

**Bwoo** [PY.C11.M05.004]: This program reads that word and shows it.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C11.M05.005]: Choose a word, predict all output lines and run.

**Bwoo** [PY.C11.M05.006]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C11.M05.007]: What should I look for?

**Bwoo** [PY.C11.M05.008]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Any short line is valid, including an empty one if intentional.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C11.M05.009]: Any short line is valid, including an empty one if intentional.

**Bloo** [PY.C11.M05.010]: We chose the input.

**Bwoo** [PY.C11.M05.011]: The program read it and showed it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Any short line is valid, including an empty one if intentional.", "tapCannotBypass": true}

### Exact complete source

```python
word = input()
print("You chose:")
print(word)
```

**Program input:** 'fox\n'

**Expected stdout — prediction, not a fabricated child result:** 'You chose:\nfox\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'You chose:\nfox\n'

**Action-to-result echo** [PY.C11.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **input** [PY.C11.M05.WORD.01]: Text a program reads.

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

- [PY.C11.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C11.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C11.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C11.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C11.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C11.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C11.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [PY.C11.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [PY.C11.CLOSE.02]: Can we look again another time?

**Bwoo** [PY.C11.CLOSE.03]: Yes. You can replay this chapter when you want.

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
