# PY.C06 — Do a small thing again

Language: Python. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending.

## Teacher chapter card

- **bigIdea**: Recognise each repeated action separately.
- **repositoryTopics**: loops
- **prerequisites**: PY chapters 1–5; revisit earlier examples if the new code feels unfamiliar.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Python reads this file from the top. Indented lines belong to the instruction above them.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [PY.C06.OPEN.01]: Let’s try Python together.

**Bloo** [PY.C06.OPEN.02]: Must I write the same message three times?

**Bwoo** [PY.C06.OPEN.03]: Recognise each repeated action separately.

**Bloo** [PY.C06.OPEN.04]: Can we look at a little example?

**Bwoo** [PY.C06.OPEN.05]: Yes. We can pause whenever you want.

## PY.C06.M01 — Three little hops

3–5 minutes; not a limit, not shown as a timer

**Goal:** A loop can repeat the same instruction. This loop is set up to show Hop three times.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C06.M01.001]: Must I write the same message three times?

**Bwoo** [PY.C06.M01.002]: A loop can repeat the same instruction.

**Bwoo** [PY.C06.M01.003]: This loop is set up to show Hop three times.

**Bloo** [PY.C06.M01.004]: What does range give us?

**Bwoo** [PY.C06.M01.005]: With three here, it gives zero, one and two. The indented message runs once for each number.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C06.M01.006]: Predict the number of lines, then run.

**Bwoo** [PY.C06.M01.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C06.M01.008]: What should I look for?

**Bwoo** [PY.C06.M01.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the repeat count to two. Count the actual output lines.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C06.M01.010]: Change the repeat count to two. Count the actual output lines.

**Bloo** [PY.C06.M01.011]: One body ran several times.

**Bwoo** [PY.C06.M01.012]: Each run produced one message.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the repeat count to two. Count the actual output lines.", "tapCannotBypass": true}

### Exact complete source

```python
for i in range(3):
    print("Hop!")
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hop!\nHop!\nHop!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hop!\nHop!\nHop!\n'

**Action-to-result echo** [PY.C06.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **loop** [PY.C06.M01.WORD.01]: Code that repeats a group of instructions.

### Teacher accuracy and recovery

- range(3) supplies 0, 1 and 2. Indentation groups the loop body. The count does not mean the last index is 3.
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

- [PY.C06.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C06.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C06.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C06.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C06.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C06.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C06.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C06.M02 — Choose how many

3–5 minutes; not a limit, not shown as a timer

**Goal:** The repeat count controls how often this body runs. Change only that count first.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C06.M02.001]: What if we want only two?

**Bwoo** [PY.C06.M02.002]: The repeat count controls how often this body runs.

**Bwoo** [PY.C06.M02.003]: Change only that count first.

**Bloo** [PY.C06.M02.004]: What does range give us?

**Bwoo** [PY.C06.M02.005]: With three here, it gives zero, one and two. The indented message runs once for each number.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C06.M02.006]: Change three to two in the loop limit, predict, then run.

**Bwoo** [PY.C06.M02.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C06.M02.008]: What should I look for?

**Bwoo** [PY.C06.M02.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try one or zero. Zero repeats produce no Hop lines.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C06.M02.010]: Try one or zero. Zero repeats produce no Hop lines.

**Bloo** [PY.C06.M02.011]: Changing the count changed the repetitions.

**Bwoo** [PY.C06.M02.012]: Zero repeats can be intentional.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try one or zero. Zero repeats produce no Hop lines.", "tapCannotBypass": true}

### Exact complete source

```python
for i in range(2):
    print("Hop!")
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'Hop!\nHop!\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'Hop!\nHop!\n'

**Action-to-result echo** [PY.C06.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **iteration** [PY.C06.M02.WORD.01]: One pass through a loop body.

### Teacher accuracy and recovery

- range(3) supplies 0, 1 and 2. Indentation groups the loop body. The count does not mean the last index is 3.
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

- [PY.C06.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C06.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C06.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C06.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C06.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C06.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C06.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C06.M03 — Meet the counting number

3–5 minutes; not a limit, not shown as a timer

**Goal:** This loop counts from zero. With a limit of three, it uses zero, one and two.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C06.M03.001]: Why does it start with zero?

**Bwoo** [PY.C06.M03.002]: This loop counts from zero.

**Bwoo** [PY.C06.M03.003]: With a limit of three, it uses zero, one and two.

**Bloo** [PY.C06.M03.004]: What does range give us?

**Bwoo** [PY.C06.M03.005]: With three here, it gives zero, one and two. The indented message runs once for each number.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C06.M03.006]: Predict all three numbers, then run.

**Bwoo** [PY.C06.M03.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C06.M03.008]: What should I look for?

**Bwoo** [PY.C06.M03.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the limit to two. Look for zero and one, not two.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C06.M03.010]: Change the limit to two. Look for zero and one, not two.

**Bloo** [PY.C06.M03.011]: The starting number was zero.

**Bwoo** [PY.C06.M03.012]: The stopping limit was not included.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the limit to two. Look for zero and one, not two.", "tapCannotBypass": true}

### Exact complete source

```python
for i in range(3):
    print(i)
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '0\n1\n2\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '0\n1\n2\n'

**Action-to-result echo** [PY.C06.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **index** [PY.C06.M03.WORD.01]: A position number; many sequence positions start at zero.

### Teacher accuracy and recovery

- range(3) supplies 0, 1 and 2. Indentation groups the loop body. The count does not mean the last index is 3.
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

- [PY.C06.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C06.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C06.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C06.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C06.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C06.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C06.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C06.M04 — A message for each pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** This loop visits each item in a small collection. The pet name reaches one item at a time.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C06.M04.001]: Can a loop visit different animals?

**Bwoo** [PY.C06.M04.002]: This loop visits each item in a small collection.

**Bwoo** [PY.C06.M04.003]: The pet name reaches one item at a time.

**Bloo** [PY.C06.M04.004]: What are the square brackets for?

**Bwoo** [PY.C06.M04.005]: Here they make a list. Later brackets choose an item by its position.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C06.M04.006]: Predict the two animal lines, then run.

**Bwoo** [PY.C06.M04.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C06.M04.008]: What should I look for?

**Bwoo** [PY.C06.M04.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Swap the two items. Predict their new visiting order.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C06.M04.010]: Swap the two items. Predict their new visiting order.

**Bloo** [PY.C06.M04.011]: The loop visited the items in order.

**Bwoo** [PY.C06.M04.012]: Each visit showed one value.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Swap the two items. Predict their new visiting order.", "tapCannotBypass": true}

### Exact complete source

```python
pets = ["cat", "dog"]
for pet in pets:
    print(pet)
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\ndog\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout 'cat\ndog\n'

**Action-to-result echo** [PY.C06.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **item** [PY.C06.M04.WORD.01]: One value in a collection.

### Teacher accuracy and recovery

- Use list as the real collection term. append adds one item, len counts items; these are different operations.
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

- [PY.C06.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C06.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C06.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C06.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C06.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C06.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C06.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## PY.C06.M05 — Check before repeating

3–5 minutes; not a limit, not shown as a timer

**Goal:** A while loop checks before each turn. This body increases the count so the check eventually becomes false.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [PY.C06.M05.001]: How does this loop know when to stop?

**Bwoo** [PY.C06.M05.002]: A while loop checks before each turn.

**Bwoo** [PY.C06.M05.003]: This body increases the count so the check eventually becomes false.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [PY.C06.M05.004]: Trace zero and one, then run the bounded example.

**Bwoo** [PY.C06.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [PY.C06.M05.006]: What should I look for?

**Bwoo** [PY.C06.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the limit from two to three; keep the update. Do not remove it.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [PY.C06.M05.008]: Change the limit from two to three; keep the update. Do not remove it.

**Bloo** [PY.C06.M05.009]: The check happened before each turn.

**Bwoo** [PY.C06.M05.010]: The update let the loop finish.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the limit from two to three; keep the update. Do not remove it.", "tapCannotBypass": true}

### Exact complete source

```python
count = 0
while count < 2:
    print(count)
    count = count + 1
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** '0\n1\n'

**Verification:** passed: Native teacher verification; this is not app/browser evidence. Actual stdout '0\n1\n'

**Action-to-result echo** [PY.C06.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **while** [PY.C06.M05.WORD.01]: A keyword for repeating while a condition stays true.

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

- [PY.C06.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [PY.C06.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [PY.C06.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [PY.C06.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [PY.C06.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [PY.C06.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [PY.C06.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [PY.C06.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [PY.C06.CLOSE.02]: Can we look again another time?

**Bwoo** [PY.C06.CLOSE.03]: Yes. You can replay this chapter when you want.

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
