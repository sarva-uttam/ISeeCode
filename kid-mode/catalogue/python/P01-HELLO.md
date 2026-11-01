# P01 — Let’s make a message

Revision: 1. Draft for owner/editorial review. No recording or application integration.
Language: Python. Repository topic: code-structure.
Next: P02, Change your message (outline only).

## One thing to learn

A tiny Python instruction can show a message in Output. The child predicts the message, uses the real Run control and compares the actual result with the prediction.

We introduce print and the places needed to use it. Changing the message is P02; do not bolt variables, strings, multiple lines or functions onto this first encounter.

## Before starting

No coding knowledge assumed. A grown-up may read or help type. The child may answer aloud, point or think; no written prose response is required.

Ask to start before creating a lesson document. Preserve unrelated documents. If no document can be opened, explain this rather than replacing code. A running unrelated program uses the app's existing confirmation path.

Exact source for demonstration:
```python
print("Hello!")
```

Expected stdout after a successful real run is Hello! followed by a newline. This is an expectation until the runtime actually returns it.

Words introduced: Python (a programming language), code (instructions written for a computer), editor (where we write code), Output (where this program shows a message), Run (asks Python to follow the code).

Round brackets and quote marks are pointed out by shape; their formal names can be read again. Do not require memorising punctuation names.

## Presentation and media

Bwoo: supplied charcoal suit/open collar, same face as owner reference.
Bloo: supplied glasses/fringe/navy jacket/quilted inner layer.
Both waist-up at opposite edges of Chat. Use available stills or appropriate existing gestures only. Do not promise missing speech or pointing clips.

Conversation: Chat bright; rest moderately dim.
Tool introduction: Chat plus actual target bright.
Action: relevant editor/control bright, characters still.
Characters disappear once the lesson ends or exits.
All messages below are exact proposed captions. IDs are recording keys; no audio exists.

## Step 0 — Invitation, before characters appear

P01.UI.001 — interface:
“Let’s make a message.”
P01.UI.002 — interface:
“We’ll use a little Python code.”
P01.UI.003 — start:
“Let’s begin”
P01.UI.004 — decline:
“Not now”

No character is visible until start succeeds. Decline returns to ordinary Kiddy workspace. Starting does not run anything.

## Step 1 — Meet the idea

Focus: Chat. Bwoo relaxed; Bloo attentive. Each turn waits for learner continuation.

P01.001 — Bloo:
“What is Python?”

P01.002 — Bwoo:
“Python is a language for writing instructions for a computer.”

P01.003 — Bloo:
“What can we ask it to do?”

P01.004 — Bwoo:
“We can ask it to show a message. Let’s make it show Hello!”

Continuation label: “Show me”
Action evidence: none; advancing is not a comprehension check.

## Step 2 — Find the place to write

Focus: Chat and real editor. Contextual tutorial ID: editor-first-use. Do not start a full workspace tour.

P01.005 — Bloo:
“Where do we write it?”

P01.006 — Bwoo:
“In this box. It’s called the code editor.”

P01.007 — Bwoo:
“Code is the instructions we write for the computer.”

P01.TOOL.001 — anchored editor caption:
“We write our code here.”

P01.008 — Bwoo:
“I’ll show you one small instruction.”

Action label: “Show the code”
One explicit demonstration action inserts the exact example into the lesson's own document through an undo-preserving editor operation. Replaying these lines never inserts again. If child code is already present, offer to show the example separately or ask before replacing it; never silently overwrite.

The editor initially contains no executable placeholder text. Do not display “Write your code here.” as an actual Python instruction.

## Step 3 — Look at the message instruction

Focus: Chat and the exact source line. Do not pretend the highlight is an execution trace.

P01.009 — Bloo:
“What does print do?”

P01.010 — Bwoo:
“It tells Python to show something in Output.”

P01.011 — Bwoo:
“Output is the place where our program shows its message.”

P01.012 — Bloo:
“What message did we choose?”

P01.013 — Bwoo:
“Hello! See it between these quote marks?”

Highlight only the message and surrounding straight quotes. Show a magnified text copy in Chat if necessary; do not change the actual editor font settings globally.

P01.014 — Bwoo:
“These round brackets hold what we give to print.”

Highlight the matching pair, without claiming parentheses always serve this one role in Python.

Optional help action: “Show the marks”
P01.HELP.001 — Bwoo:
“These are the quote marks: \" \". Our message goes between them.”
P01.HELP.002 — Bwoo:
“These are the round brackets: ( ). One opens. One closes.”

Continuation: “What happens next?”
No requirement to click punctuation or name it correctly. This is a first encounter.

## Step 4 — Make a prediction

Focus: Chat; code visible. Do not run automatically.

P01.015 — Bwoo:
“What do you think will appear when we run this code?”

P01.016 — Bloo:
“I think it will show Hello!”

P01.017 — Bwoo:
“What do you think? You can say it, or think about it.”

Controls: “I’m ready” and “Look again”.
No answer is scored. Look again returns to the line explanation without changing code or executing it. Bloo's prediction is part of a modelled demonstration, not a substitute for later independent predictions.

## Step 5 — Use Run

Focus: Chat and actual Run control. Tutorial ID: run-first-use. Keep Pause and Exit reachable.

P01.018 — Bloo:
“How do we make it happen?”

P01.019 — Bwoo:
“Tap Run. It asks Python to follow our code.”

P01.TOOL.002 — anchored Run caption:
“Tap Run to try this code.”

Expected action: the child activates the real Run control, by keyboard or touch. A Continue button must not fake this event.

Wait for a run of the current lesson document and current source revision. Do not accept an old successful result from another document.

When loading is necessary:
P01.STATUS.001 — interface:
“Python is getting ready. You can wait or leave the lesson.”

No lesson time limit. Leave does not discard the child's code. Runtime readiness is not child performance.

While the program runs:
P01.STATUS.002 — interface:
“Python is following the code.”

Do not cover the product Stop control. Stop should remain a genuine cancellation, not automatically be counted as success.

## Step 6 — Look at the actual result

Enter only after this source revision's run finishes. Focus: Chat and real Output. Tutorial ID: output-first-use.

For exact demonstration output:
P01.020 — Bloo:
“I can see Hello!”

P01.021 — Bwoo:
“Yes. Our code asked Python to show it here.”

P01.TOOL.003 — anchored Output caption:
“This is Output. Look here for the message.”

P01.022 — Bwoo:
“Look back at the words in the quote marks. Now look at Output.”

P01.023 — Bloo:
“The message is the same!”

Do not display these exact-match lines if the child changed the source or output differs. Use the alternative pathway below.

If the child changed the message to another recognised one-string print call and it ran successfully:
P01.ALT.001 — Bwoo:
“You chose your own message. Look at the words in your code, then look at Output.”
P01.ALT.002 — Bloo:
“What do you notice?”

Do not interpolate untrusted output into HTML or spoken prompts. The existing output renderer remains authoritative.

Continuation: “Let me try”

## Step 7 — The child's small turn

Focus: editor and Chat. Characters settle. The demonstration already introduced the tool, so no repeated first-use popover.

P01.024 — Bwoo:
“Now you can try. Run this message once more, or ask a grown-up to help you type it.”

P01.025 — Bwoo:
“Before you tap Run, think about what you will see.”

Expected action: an actual fresh run. Allow assisted typing. No demand to retype code that is already correct; useful effort here is prediction and seeing the code/result link.

If a child changes the message, accept the recognised alternative as valid and offer P02 afterward. Do not require Hello! as the only answer.

Optional help:
P01.HELP.003 — Bwoo:
“Find Run above your code.”
P01.HELP.004 — Bwoo:
“After you run it, look in Output.”

A run shows behaviour; it does not prove the child predicted it correctly. The summary must retain that distinction.

## Step 8 — Close the lesson

P01.026 — Bwoo:
“You used code to show a message.”

P01.027 — Bloo:
“Next, can we choose different words?”

P01.028 — Bwoo:
“Yes. We can try that in the next little lesson.”

Controls: “Finish” and “Look again”.
Finish ends active lesson state, removes characters and dimming, and retains the lesson document and output.
Do not advertise P02 as playable before it is implemented. During a P01-only preview, next lesson is an editorial note, not a working navigation promise; replace the last two lines with:

P01.CLOSE.001 — Bloo:
“Can I choose different words too?”
P01.CLOSE.002 — Bwoo:
“Yes. The words between the quotes can be changed.”

This optional closing introduces a possibility, not another required task.

## Help and recovery

Use these only when a reliable source check and actual runtime outcome support them. Preserve the real error. Recognition scope is one print call containing one ordinary quoted message; valid outside-scope code is not called wrong.

Missing closing quote:
P01.ERROR.001 — Bwoo:
“Our message needs a quote mark at each end. Let’s look for the missing one.”

Missing closing round bracket:
P01.ERROR.002 — Bwoo:
“The opening round bracket needs a closing one. Look at the end of the line.”

Unquoted Hello with Python NameError:
P01.ERROR.003 — Bwoo:
“Python reads Hello as a name here. To show it as a message, put quote marks around it.”

Curly quote syntax error:
P01.ERROR.004 — Bwoo:
“These curly quote marks do not work here. Use straight quote marks like these: \".”

Empty code:
P01.HELP.005 — Bwoo:
“There is no instruction here yet. Would you like to see our example?”
Action: “Show example”; never forced.

Valid code with no displayed message:
P01.HELP.006 — Bwoo:
“This code did not show a message. Would you like to look at our print example?”
Do not assume silence is a syntax error.

Unrecognised source:
P01.HELP.007 — Bwoo:
“This lesson looks at one print instruction. You can keep your code, or look at our example.”
Never run a “fix” without consent.

Stopped run:
P01.STATUS.003 — interface:
“You stopped the program. You can run it again when you’re ready.”

Runtime/system problem:
P01.SYSTEM.001 — interface:
“Python could not get ready. This is not a mistake in your code.”
Actions depend on the actual failure: retry when supported, or exit. A program error after readiness must not be relabelled a download failure.

No impatient reminders. No automatic escalating hints. Help is available without a failed attempt.

## Pause, replay and exit text

P01.UI.005: “Pause”
P01.UI.006: “Keep going”
P01.UI.007: “Read again”
P01.UI.008: “Leave lesson”
P01.UI.009: “Your code will stay here.”

Pause halts lesson progression and optional media, removes dimming, and leaves the source intact. Read again repeats captions and pointers without writing code, running, clearing output or moving documents. Exit always cleans up the lesson presentation. Mode/route changes also clean up.

## What we can and cannot recognise

Can observe: current document/source revision; actual run/stop/result; exact supported source shape; stdout and actual runtime error; explicit help/replay/exit actions.

Cannot observe: a private prediction, understanding, whether an adult typed, attention or emotional state. Do not infer these from timing or clicks.

An internal completion record means the presentation finished. It is not a mastery score. Do not persist child progress or add analytics as part of content integration.

## Editorial and verification record

Exact message inventory in this file is the proposed recording list: P01.* IDs, speaker and wording. Do not record before script review. Integration should move these records to a single structured source and generate this readable document and recording list; do not maintain divergent copies.

Native check: print("Hello!") should produce "Hello!\n"; alternate print("Moo!") should produce "Moo!\n". Verification results are recorded by the accompanying content checkpoint, not assumed here.

Review questions:
- Does the first source line need a separate grown-up-assisted typing beat?
- Can the child point out the message without naming punctuation?
- Is the character presentation leaving sufficient space for the current line?
- Does the child have enough quiet time before Run?
- Does the closing reflect what happened without claiming understanding?

Next authoring work: P02 changes one message and contrasts prediction/output; P03 introduces two lines and their order. Do not combine them to hurry through the catalogue.
