# K3 lesson: review screenshots and recording

These are real screenshots of the app (1 November 2026), captured by
`scripts/kiddy-lesson-screens.mjs`.

- **Python output is real.** It comes from the app's own Pyodide.
- **The failure shown is real.** Screenshot 17 shows a really blocked runtime
  download: the runtime file was refused with HTTP 404.
- **Nothing is mocked.**
- **Settings:** Light theme at 1400 × 900 unless the file name says
  otherwise, with motion reduced.

What is built, and what isn't, is described in
[../../K3-DEV-PREVIEW.md](../../K3-DEV-PREVIEW.md). These files are evidence
for the owner's review, not approval.

## Recording

`recording/k3-say-hello-lesson-real-speed.webm` is 71 s long, 1280 × 800 and
silent. It shows one lesson from start to finish, in this order:

1. the offer;
2. the introduction;
3. the demonstration (writing, Explain, a real Run);
4. the learner's own message, with a missing quote and the real SyntaxError
   it causes;
5. Help, then the fix;
6. the prediction, with a real run;
7. Explain not changing Output;
8. an animal sound;
9. the finish.

**Speed.** The recording is not sped up. Its reading pauses are scripted at
1.8 s per caption group, far shorter than a child needs.

**Encoding.** It was re-encoded with VP9 at the same size and speed to keep
it small (`FFMPEG=…`, see the script).

**Sound.** It is a silent screen recording. The lesson has no audio yet.

## Screenshots

| File | Shows |
|---|---|
| `01` | Kid mode's offer: Start the lesson, Keep coding, and the separate workspace tutorial link |
| `02`, `03` | The lesson starts in its own "Say hello" tab. The controls are taught before they are used |
| `04` | `print` spotlit in the code and in Live meaning, with the "Look at:" cue and the draft explanation |
| `05` | Watch me press Explain: the Kiddy Walkthrough, with Output empty |
| `06` | Watch me press Run: real output `Hello!` |
| `07` | The learner's turn |
| `08` | A missing closing quote: the lesson's recovery and Python's real SyntaxError |
| `09` | The learner's own message, run for real |
| `10`, `11` | The prediction is asked before the run (I have my idea records nothing), then checked against the real output |
| `12` | Help's third rung: Show me, with its undoable effect explained |
| `13`, `14` | Independent messages (one line, then two lines), run for real |
| `15`, `16` | The finish choices, then Keep coding: the document stays and the status line says so |
| `17` | A really blocked Python download: a system problem, "not your mistake" |
| `18`, `19` | Paused. Then another tab is opened: the lesson waits, with "Go to the lesson's tab" |
| `20`, `26` | Dark: the spotlight, and a real run |
| `21`, `22` | High contrast, Light and Dark |
| `23` | Forced colours (emulated): the cue and the outlined part. The editor's coloured overlay is hidden in this mode, as in Normal |
| `24a`–`24c` | 390 px: the offer, the strip, and the code below it |
| `25` | Enlarged text (32 px root): the strip wraps |
