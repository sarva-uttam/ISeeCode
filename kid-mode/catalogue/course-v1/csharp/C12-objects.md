# CS.C12 — Make two little pets

Language: C#. Revision 1.
Status: authoring draft; not wired into lesson engine; owner, family and app-runtime review pending; extension readiness check: child can trace names, choices, collections and helper calls with support; do not auto-unlock by age or clicks.

## Teacher chapter card

- **bigIdea**: Distinguish a class description from its separate objects.
- **repositoryTopics**: extension
- **prerequisites**: All core chapters; the readiness check below is required before presenting new notation.
- **microLessonCount**: 5
- **adultPlanningEstimate**: Five small visits, roughly 15–25 minutes total; split across days if useful. Not an attention-span claim or a timer.
- **interaction**: predict–run–check
- **teacherCheck**: Ask the child to point to the changed source and describe or predict its result. Assistance is allowed. Completion and successful output alone do not establish understanding.
- **setup**: Our examples use top-level C# instructions. using System; lets us write Console without its full System.Console name. A visible Main method is not required in this form.
- **availability**: content only; not a new runtime capability

## Opening conversation

**Bwoo** [CS.C12.OPEN.01]: Let’s try C# together.

**Bloo** [CS.C12.OPEN.02]: Is this already our pet?

**Bwoo** [CS.C12.OPEN.03]: Distinguish a class description from its separate objects.

**Bloo** [CS.C12.OPEN.04]: Can we look at a little example?

**Bwoo** [CS.C12.OPEN.05]: Yes. We can pause whenever you want.

## CS.C12.M01 — Describe a pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** A class describes a kind of object. This definition gives Pet a Name field, but creates no pet yet.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C12.M01.001]: Is this already our pet?

**Bwoo** [CS.C12.M01.002]: A class describes a kind of object.

**Bwoo** [CS.C12.M01.003]: This definition gives Pet a Name field, but creates no pet yet.

**Bloo** [CS.C12.M01.004]: What does public mean on this field?

**Bwoo** [CS.C12.M01.005]: It allows the calling code outside this class to reach the field. It does not put anything on the internet.

**Bwoo** [CS.C12.M01.006]: The braces group the class description. string says the field holds text.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C12.M01.007]: Find class, Pet and the field. Predict no output and run.

**Bwoo** [CS.C12.M01.008]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C12.M01.009]: What should I look for?

**Bwoo** [CS.C12.M01.010]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the starting field text. Still no object is created.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C12.M01.011]: Change the starting field text. Still no object is created.

**Bloo** [CS.C12.M01.012]: A class described an object type.

**Bwoo** [CS.C12.M01.013]: It did not create an instance.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the starting field text. Still no object is created.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
class Pet
{
    public string Name = "cat";
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** ''

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C12.M01.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **class** [CS.C12.M01.WORD.01]: A definition of an object type.
- **field** [CS.C12.M01.WORD.02]: A named piece of data belonging to an instance here.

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

- [CS.C12.M01.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C12.M01.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C12.M01.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C12.M01.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C12.M01.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C12.M01.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C12.M01.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C12.M02 — Create one pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** new Pet() creates one object. The variable pet refers to that object.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C12.M02.001]: How do we get a pet object?

**Bwoo** [CS.C12.M02.002]: new Pet() creates one object.

**Bwoo** [CS.C12.M02.003]: The variable pet refers to that object.

**Bloo** [CS.C12.M02.004]: What does the dot reach now?

**Bwoo** [CS.C12.M02.005]: pet.Name reaches the Name field on this pet object. The dot does not create another pet.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C12.M02.006]: Predict the field, then run.

**Bwoo** [CS.C12.M02.007]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C12.M02.008]: What should I look for?

**Bwoo** [CS.C12.M02.009]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change the field value in the class and run again.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C12.M02.010]: Change the field value in the class and run again.

**Bloo** [CS.C12.M02.011]: new created an object.

**Bwoo** [CS.C12.M02.012]: We read one field from it.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change the field value in the class and run again.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
Pet pet = new Pet();
Console.WriteLine(pet.Name);
class Pet
{
    public string Name = "cat";
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C12.M02.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **object** [CS.C12.M02.WORD.01]: An instance created from a type in this example.
- **new** [CS.C12.M02.WORD.02]: The keyword used here to create an object.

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

- [CS.C12.M02.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C12.M02.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C12.M02.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C12.M02.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C12.M02.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C12.M02.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C12.M02.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C12.M03 — Two separate pets

3–5 minutes; not a limit, not shown as a timer

**Goal:** These two new calls create separate objects. Changing the first Name field does not change the second one.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C12.M03.001]: Will changing one change both?

**Bwoo** [CS.C12.M03.002]: These two new calls create separate objects.

**Bwoo** [CS.C12.M03.003]: Changing the first Name field does not change the second one.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C12.M03.004]: Predict both names, then run.

**Bwoo** [CS.C12.M03.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C12.M03.006]: What should I look for?

**Bwoo** [CS.C12.M03.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change second.Name instead. Keep two separate new calls.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C12.M03.008]: Change second.Name instead. Keep two separate new calls.

**Bloo** [CS.C12.M03.009]: Two new calls made separate objects.

**Bwoo** [CS.C12.M03.010]: One field change affected only one object.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change second.Name instead. Keep two separate new calls.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
Pet first = new Pet();
Pet second = new Pet();
first.Name = "fox";
Console.WriteLine(first.Name);
Console.WriteLine(second.Name);
class Pet
{
    public string Name = "cat";
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'fox\ncat\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C12.M03.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **instance** [CS.C12.M03.WORD.01]: An individual object created from a type.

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

- [CS.C12.M03.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C12.M03.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C12.M03.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C12.M03.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C12.M03.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C12.M03.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C12.M03.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C12.M04 — Two names, one object

3–5 minutes; not a limit, not shown as a timer

**Goal:** Here second receives the same object reference as first. We did not create another object.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C12.M04.001]: Why did the other name see fox?

**Bwoo** [CS.C12.M04.002]: Here second receives the same object reference as first.

**Bwoo** [CS.C12.M04.003]: We did not create another object.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C12.M04.004]: Compare this assignment with new Pet(), then run.

**Bwoo** [CS.C12.M04.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C12.M04.006]: What should I look for?

**Bwoo** [CS.C12.M04.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Try a different field value. Do not describe reference assignment as copying the whole pet.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C12.M04.008]: Try a different field value. Do not describe reference assignment as copying the whole pet.

**Bloo** [CS.C12.M04.009]: Two variables referred to one object.

**Bwoo** [CS.C12.M04.010]: Both could reach its changed field.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Try a different field value. Do not describe reference assignment as copying the whole pet.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
Pet first = new Pet();
Pet second = first;
first.Name = "fox";
Console.WriteLine(second.Name);
class Pet
{
    public string Name = "cat";
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'fox\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C12.M04.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **reference** [CS.C12.M04.WORD.01]: A value that refers to an object, not a separate copy of that object.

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

- [CS.C12.M04.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C12.M04.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C12.M04.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C12.M04.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C12.M04.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C12.M04.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C12.M04.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## CS.C12.M05 — A greeting on the pet

3–5 minutes; not a limit, not shown as a timer

**Goal:** This instance method reads the Name field of the object it is called on. The class description contains the method.

### Look and wonder

**Visual / focus:** Highlight the relevant real source or show its exact text in Chat; no decorative moving scene. Target: chat.

**Bloo** [CS.C12.M05.001]: Can the object have an action too?

**Bwoo** [CS.C12.M05.002]: This instance method reads the Name field of the object it is called on.

**Bwoo** [CS.C12.M05.003]: The class description contains the method.

**Required action and alternatives:** {"type": "advance-message", "completion": "Deliberate tap or keyboard activation reveals one message; no comprehension inference.", "acceptedAlternatives": "Tap on non-interactive conversation surface, or focused accessible Next control; scrolling and selection never advance."}

### Try and check

**Visual / focus:** Show only the relevant real tool pointer. After execution, focus actual Output. Target: run.

**Bwoo** [CS.C12.M05.004]: Predict the greeting and call the actual method through Run.

**Bwoo** [CS.C12.M05.005]: Before you press Run, say or think about what you expect. Then look at the actual Output.

**Bloo** [CS.C12.M05.006]: What should I look for?

**Bwoo** [CS.C12.M05.007]: Compare the actual Output with the instruction you tried. If they differ, we can look at the code together.

**Required action and alternatives:** {"type": "run", "sourceRevisionRequired": true, "completion": "For run: actual settled run for this document/source/input revision; do not accept a stale result. For Explain: actual explanation request for this source plus explicit prediction check. Prediction does not establish comprehension.", "tapCannotBypass": true, "acceptedAlternatives": "Change pet.Name before calling Greet. Explain public as access allowed from this calling code, not a networking feature.", "unsupportedValidCode": "Keep the code and offer general help; do not call it wrong or mark the target skill complete automatically."}

### Make a small change and look again

**Visual / focus:** Highlight only the intended change; characters remain still while the child works. Target: editor.

**Bwoo** [CS.C12.M05.008]: Change pet.Name before calling Greet. Explain public as access allowed from this calling code, not a networking feature.

**Bloo** [CS.C12.M05.009]: We called a method on an object.

**Bwoo** [CS.C12.M05.010]: It used that object’s field.

**Required action and alternatives:** {"type": "run", "acceptedAlternatives": "Change pet.Name before calling Greet. Explain public as access allowed from this calling code, not a networking feature.", "tapCannotBypass": true}

### Exact complete source

```csharp
using System;
Pet pet = new Pet();
pet.Greet();
class Pet
{
    public string Name = "cat";
    public void Greet()
    {
        Console.WriteLine(Name);
    }
}
```

**Program input:** ''

**Expected stdout — prediction, not a fabricated child result:** 'cat\n'

**Verification:** not-executed: No .NET SDK/compiler in this environment; exact C# runtime verification is a release gate, not a claimed pass.

**Action-to-result echo** [CS.C12.M05.ECHO]: Your current result came from this version of your code. Look at the highlighted instruction and compare.

### Word cards

- **instance method** [CS.C12.M05.WORD.01]: A method called on an object and able to use its instance data.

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

- [CS.C12.M05.HELP.01] Bwoo: Look at the highlighted source and the goal. (trigger: help1)
- [CS.C12.M05.HELP.02] Bwoo: Compare the current code with the worked example. (trigger: help2)
- [CS.C12.M05.HELP.03] Bwoo: Offer a separate example copy; ask before any replacement. (trigger: example-offer)
- [CS.C12.M05.HELP.04] Bwoo: The program ran. Let’s compare the instruction with what you wanted. (trigger: validUnexpected)
- [CS.C12.M05.HELP.05] Bwoo: This lesson cannot explain this change yet. We can keep your code and look together. (trigger: unmapped)
- [CS.C12.M05.HELP.06] Interface: The coding tool could not finish. This is not a mistake in your code. (trigger: system)
- [CS.C12.M05.HELP.07] Interface: You stopped the program. You can try again when you are ready. (trigger: stopped)

## Closing conversation

**Bwoo** [CS.C12.CLOSE.01]: Keep your code and its result together. You can show them to a grown-up.

**Bloo** [CS.C12.CLOSE.02]: Can we look again another time?

**Bwoo** [CS.C12.CLOSE.03]: Yes. You can replay this chapter when you want.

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
