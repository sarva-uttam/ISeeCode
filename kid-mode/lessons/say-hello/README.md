# Pilot lesson: "Let's make Python say hello!" (Python)

Status: **built as a development preview for owner review** (2 November
2026, the Chat workspace checkpoint, [../../K3-CHAT-WORKSPACE.md](../../K3-CHAT-WORKSPACE.md)).
Captions only: nothing is recorded. Not accepted and not tried with
families. It replaces the K2 draft's sequence (schema
`iseecode.kiddy-lesson/1`, in Git history); the K2 code snapshots and
mistake analysis are kept.

| Part | Where |
|---|---|
| This summary | this file |
| Every step: teaching question, attention state, focus target, tutorial, instruction, expected action, completion, recovery, and every code snapshot with its verified result | [STEPS.md](STEPS.md) (generated) |
| The dialogue on its own | [SCRIPT.md](SCRIPT.md) (generated) |
| The recording inventory | [RECORDINGS.md](RECORDINGS.md) (generated) |
| The single source of all of the above, and of the app's copy (`ui/js/kiddy/content.js`) | [lesson.en.json](lesson.en.json) |
| The contextual tutorials it uses | [../../tutorials/TUTORIALS.md](../../tutorials/TUTORIALS.md) |
| The cast | [../../characters/cast.json](../../characters/cast.json) |

Edit only the JSON sources, then run `node scripts/kiddy-content.mjs`.
`Tests/unit/kiddy-content.test.mjs` fails if anything generated is out of
date or a content rule is broken.

## What the child does

Mr. Bwoo (teacher) and Ms. Bloo (curious learner) talk in Chat, one
message per tap on the conversation. The child works in the real editor
and presses the real Run; a tap never skips those.

1. **What is it? Why?** Bloo: "Python? Is that a snake?" Bwoo explains that
   Python is a language for giving the computer instructions, which it
   follows exactly.
2. **Where?** The editor is introduced with a tip pointing at it.
3. **How?** The child types `print("Hello!")`, or presses **Write it for me**
   (one undoable edit). Bwoo explains `print`, the message in quotes and the
   round brackets, each spotlit in the child's own code. Bloo asks whether
   print needs paper.
4. **When?** The child guesses the result, then Run is introduced with a tip
   on the real button. The lesson waits for a real successful run and
   quotes the real output.
5. **What if I change it?** The child changes the message (Bloo suggests
   "Bwoo likes bananas!", but any new message counts) and runs it.
6. **Can I try it myself?** The child makes Python say something of their
   own, with Help on request.
7. Bwoo: "You wrote an instruction, ran it, and saw your message in
   Output." The last tap ends the lesson; the code and Output stay.

Nothing in it claims mastery, gives scores or praises a button press.

## Counts

55 lines and 661 words in all; the main path is 33 lines and 292 words. The
rest are help, recovery and system lines that appear only on their
condition.

## What it recognises

From the existing analysis only (token types, parts, states;
`ui/js/kiddy/lessonShape.js`): a missing closing quote, a missing closing
round bracket, a message without quotes, curly quotes typed by a device
(only outside strings: curly marks or apostrophes inside a valid message
are message text), print without brackets and `Print` with a capital.
Valid code beyond the lesson runs normally and is described as being from
a later lesson. Anything else gets an honest "I can't tell exactly", with
Python's own message in Output. A runtime that can't load, a stopped run
or an internal failure is never presented as the child's mistake.
