# Desktop review checklist (owner-run)

For the owner's own pass over the desktop app before release. None of these
checks has been done yet; each needs a real browser on a real desktop, which
the automated suite can't provide. They close the open parts of TERM-07
(zoom), TERM-08 (screen reader) and RUN-06 (responsiveness), and give the
first evidence for Windows and macOS. Record results as in section 7.
Allow about an hour and a half for all of it.

## 1. Start the app locally

Needs Node.js (tested with 24.20.0; older versions not checked) and a clone of the
repository on branch `feature/beginner-companion-v1`.

```sh
git switch feature/beginner-companion-v1
node scripts/serve.mjs
```

Open **http://127.0.0.1:4173/** (the server prints the same address). Since
R5 this is the homepage; **Open workspace** (or
http://127.0.0.1:4173/#/workspace) opens the editor. Use
the newest Chrome and Firefox; add Edge on Windows. Close other heavy
programs first. The first Python run downloads about 14 MB from this local
server, the first C# run about 40 MB.

## 2. Real browser zoom (TERM-07)

Window about 1280×800. Do this in Chrome and in Firefox.

1. Press Ctrl and + (⌘ and + on macOS) until the zoom shows **200%**.
2. Editor view: the logo, Workspace, Lessons, Help, the language control, Settings, Profile, the toolbar,
   Explain, Run, the editor, the Output drawer (open it) and Program input
   (choose Python) can
   all be reached and read. The page scrolls only up and down.
3. Lessons: open "Variables" and "How a program is laid out". Labels switch
   to stacked cards or a numbered list; arrows still point at their code;
   selecting a label highlights its code and theory.
4. Settings and Profile: every control is reachable and readable.
5. Zoom to **400%** (Chrome goes up to 500%): one column, nothing cut off,
   no sideways scrolling except inside code.
6. Reset with Ctrl and 0.

Expected: everything above works. A cut-off control, overlapping text or
sideways page scrolling is a defect.

## 3. Screen reader (TERM-08)

One of: NVDA with Firefox or Chrome on Windows; VoiceOver with Safari or
Chrome on macOS; Orca with Firefox on Linux. About 20 minutes.

1. Load the app. Move by landmarks and headings. Expected: a "Main"
   navigation; three regions (Your code, Meaning, Output); "Your code" as
   the first heading.
2. Tab to the editor. Expected: "Code editor" and its keys (Tab inserts
   spaces; Escape, then Tab, leaves; Control plus Enter explains), read once.
3. Type `int age = 45;` and pause. Expected: one short announcement of the
   line's meaning, not one per key.
4. Press Ctrl+Enter. Expected: "Detailed explanation ready: N constructs."
   Change the code. Expected: "Code changed — this walkthrough describes the
   earlier code."
5. Choose JavaScript, type `for (let i = 0; i < 200; i++) console.log(i);`
   and Run. Expected: only the finished status is read, not 200 lines. Tab
   to "Program output" and read a few lines with the arrow keys.
6. Lessons, any figure: Tab through its labels. Expected: each reads its
   number, code and label; Space reports it pressed; the theory follows in
   the same order.
7. Choose Python, type `input()`, leave Program input empty and Run.
   Expected: the error and the hint about end of input are read.
8. Settings: change the theme and text size by keyboard. Profile: save the
   code, then rename and delete it (the browser's own dialogs).

A step that isn't spoken, is spoken repeatedly or is confusing is a defect.

## 4. Representative journeys (each browser)

1. **Explain:** pick C++ and type a few lines; the Meaning panel follows the
   caret. Ctrl+Enter gives the walkthrough; "Back to editing" keeps the code,
   caret and scroll position. Switch to Python: the code stays, explained as
   Python.
2. **Lessons:** in each language open two lessons, select labels by mouse
   and keyboard, then Try it: cancel keeps your code; accept loads the
   lesson's program in the same language.
3. **Settings:** theme Dark, Light and System (change the operating
   system's theme while on System); text size, line spacing, wrapping and
   line numbers keep the code and reading position; reload keeps them.
4. **Saved work:** Save in the editor toolbar (name it), then Profile →
   open, rename, delete; File → Download code gives a
   file named `iseecode-YYYY-MM-DD` plus the language's extension,
   containing exactly the code.
5. **Run and input:** JavaScript, Python and C# lesson programs print what
   the lesson says. Python: type two lines in Program input, run
   `print(input())` twice; edit the input and see the "changed" mark. C#:
   `Console.WriteLine(Console.ReadLine());` with and without input. Run an
   endless loop, `while (true) {}`, and press Stop. C++: there is no Run
   button, and the toolbar says C++ execution is not available yet.
6. **Pages:** About, Privacy and Terms (drafts) open from the end of
   Settings and of Help; Back
   and Forward return to the code unchanged.

## 5. Responsiveness during C# limits (RUN-06)

Firefox and Chrome, other programs closed.

1. Open the app, choose C#, open the browser's developer console on the
   app's own page (not the sandbox frame) and paste:
   ```js
   (() => { let last = performance.now(), worst = 0; const t = setInterval(() => { const n = performance.now(); worst = Math.max(worst, n - last); last = n; }, 50); window.stopPauseCheck = () => { clearInterval(t); console.log("Longest pause:", Math.round(worst), "ms"); }; })();
   ```
2. Run each of these in turn, then `System.Console.WriteLine("ok");` after
   each one:
   - `while (true) { }`
   - `for (long i = 0; ; i++) System.Console.WriteLine(i);`
   - `var a = new long[200_000_000];`
   - `string s = "x"; while (true) s += s;`
3. While they run, type in the editor and scroll the page: it should keep
   responding.
4. In the console, run `stopPauseCheck()`. Expected: under 1000 ms (an idle
   test machine measured 68–115 ms). Record the number.

## 6. Other systems

Only Linux (WSL2) has been tested. On **Windows** and **macOS**, repeat
section 4 in Chrome, Firefox and Edge on Windows. Safari is outside the
desktop-first scope unless you decide otherwise (release plan section 5); if
you try it, note it as exploratory.

## 7. How to record results

For each check: date; operating system and version; browser and version;
screen reader and version (section 3); zoom level (section 2); the step
number; **pass**, **fail** or **not done**; for a failure, what you did,
what you expected, what happened, and a screenshot if useful. Send the list
as an issue or a note; failures become engineering items, and passes
become the evidence for ticking TERM-07, TERM-08 and RUN-06.
