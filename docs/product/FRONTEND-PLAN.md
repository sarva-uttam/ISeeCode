# Frontend plan (canonical roadmap)

This is the single frontend roadmap. On 20 October 2026 the owner reviewed
FRONTEND-FINAL-A with six visual references and set a new direction in seven
checkpoints, **R1–R7**. That direction **supersedes the earlier
FRONTEND-FINAL-B / FRONTEND-FINAL-C split**: the B and C items are not
abandoned but are redistributed into R2–R7 (table below). Each checkpoint
stops for owner review of the real interface before the next one starts.
Implementation completing a checkpoint is not owner visual approval.

**Owner approval (29 October 2026).** The owner approved R1–R7, including
the reviewed visual changes, which completes the R1–R7 design review. The
record and what it does and doesn't cover are in
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md#owner-approval-of-r1r7-29-october-2026).
Merging and deployment are not authorised. Section headings below keep
their earlier status wording so existing links still work.

**Later work recorded elsewhere.** The owner's settings, learning-control
and localisation inventory (SET-01–SET-30, human-language catalogues,
catalogue completion, suggested order) is in
[CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md](CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md).
It is a planning package, not an approval: read it before any settings or
localisation checkpoint, and implement only the checkpoint authorised.

## Owner references

| Image | What it shows | How it is used |
| --- | --- | --- |
| 1 | Desired workspace (mockup) | Visual direction: deep navy, layered dark-blue panels, restrained blue borders, cyan/teal accents, compact navigation, distinct Live meaning and Walkthrough views. **Not** adopted: predicted output, evaluated values, "Variables so far" and execution tracing (they would need real analysis or execution evidence), and the duplicate language selector (one language control only). |
| 2 | Current workspace (FRONTEND-FINAL-A) | Keep the working functionality; fix the boxed logo, bulky language control, inconsistent prose typography, weak hierarchy, disconnected token chips and unproductive empty space. |
| 3 | Current lesson | R2: long sidebar labels, dense opening prose, weak concept/example/theory separation, prominent containers, long or crossing connectors. |
| 4 | Desired lesson shell (mockup) | R2: course heading, short numbered lesson names, breadcrumbs, position, Back to workspace, previous/next. Not the white rectangle or fixed-height empty content. Progress, Mark complete and reading time only with defined behaviour and real data. |
| 5 | Current token chips | Replaced as the primary teaching format by aligned token → term presentation (live panel in R1; lesson figures in R2). |
| 6 | Help centre (mockup) | R3: topic sidebar, heading, functional local search, starting steps, Explain versus Run, question accordions, label definitions, shortcuts, policy links, return to workspace. |

## R1 — Visual foundation and global shell (accepted by the owner)

**Colour system** (`ui/css/tokens.css`). Dark is the navy direction of
image 1: page `#0a1120`, panels `#0f1a2b`, raised surfaces `#152338`, code
`#0c1626`, borders `#1e2e47`, control borders `#5b759b`, teal accent
`#3ccbbd` (actions, current line, selection, focus). Light is designed, not
inverted: pale blue-grey page `#eef2f8`, white panels, deep teal `#0b6e66`.
Every text, badge, role, focus and control-border pair is checked by
`Tests/unit/core.test.mjs` (4.5:1 text, 3:1 controls and focus) in both
themes. Code-role and state colours are unchanged in meaning.

**Typography.** The serif-looking text in the owner's Windows screenshots was
not the prose font (Segoe UI, sans-serif) but inline code and token chips:
`--mono` resolved to Cascadia Code or Consolas (both have slab serifs) and
was set at weight 600–700 inside sans-serif sentences. Fix: self-hosted
**Inter** (interface and explanations) and **JetBrains Mono** (code; no slab
serifs), SIL OFL 1.1, in `assets/fonts/` with licences and checksums
(`assets/fonts/README.md`); system fallbacks remain for other scripts.
Inline code is weight 500. The editor's text size and line spacing settings
are unchanged; both editor layers use the same font, ligatures are off, and
the editor re-measures its rows when the fonts finish loading. No font is
requested from another site.

**Header.** Logo (a link to the workspace) · Workspace · Lessons · Help ·
flexible space · language control · Settings (icon) · Profile (round icon,
far right). The current page has a teal bar under it and a bolder, brighter
label. The language control shows the selected language with its swatch
("C++"); its accessible name is "Language C++"; the menu, keyboard model and
language-change/freshness rules are unchanged. Clicking a navigation item
shows that view (the earlier "click again to return" toggle is gone, since
Workspace is now explicit). The "More" disclosure is removed: About, Privacy
and Terms are linked at the end of Help and of Settings, and their routes
are unchanged. Navigation never reloads the page, so drafts and editor
state are kept.

**Logo.** Two transparent versions of the supplied raster, trimmed and
scaled without distortion (`assets/README.md`): the light one with the
original colours, the dark one with a white "I" and "Code" and the blue
lifted from `#145BF6` to `#4A8BFF` (a proposal for owner review). The
backing rectangle is gone. A 64px raster icon from the eye symbol replaces
the empty `logo.svg` favicon. A vector original is still needed.

**Workspace.** About 65/35 editor/explanation from 1024px, as before (both
panels stay readable at 1280×720; measured in the responsive tests).
- *Editor panel:* a visible "Your code" heading with the toolbar beside it
  (File, Save, Examples; Explain and Run). The C++ note ("C++ execution is
  not available yet", unchanged as R1 required) wraps onto two short lines
  rather than pushing the toolbar onto a second row. The current line has a
  teal bar in the gutter and a bold number as well as its band; the token at
  the caret has a teal underline. The focus ring is drawn on the editor's
  own frame (2px), not as a second box.
- *Explanation panel:* heading "Understand your code", then two tabs,
  **Live meaning** and **Walkthrough** (WAI-ARIA tabs; arrow keys, Home,
  End). Switching only changes the view: it never analyses or runs
  anything. Before the first Explain, Walkthrough says "No walkthrough yet"
  and offers **Explain code**. A walkthrough is kept when switching to Live
  meaning; edits made meanwhile mark it out of date (banner, dashed edge,
  disabled line links) when it is shown again. "Back to editing" remains
  for windows narrower than 1024px, where the walkthrough replaces the
  editor; Escape inside the walkthrough still returns to the editor.
- *Live meaning:* tags for the line and the construct ("Line 5",
  "Variable declaration") and the state badge; the code; the meaning as the
  most prominent text; then **Parts of this line** as aligned rows (token in
  its role colour, then its name). The selected row has a tint, border and
  bar; its description follows the list. Long tokens put the name below
  instead of being broken up.
- *Walkthrough:* the same content, with quieter section headings and
  lighter cards; the step at the caret uses the current-line colour and a
  teal edge. The out-of-date banner is compact and the walkthrough keeps
  scrolled or focused items clear of it (`scroll-padding-top`).
- Output drawer, Program input, Save, Profile, empty states, run states and
  Stop are unchanged in behaviour (FRONTEND-FINAL-A) and restyled through
  the shared tokens. Actual output stays separate from explanations.

**Not in R1:** document tabs, homepage, Help search and layout, lesson
layout and teaching figures, lesson mini-editors. Lessons, Help, Profile,
Settings and the policy pages only pick up the new tokens, fonts and header.

## R2 — Lesson shell and teaching figures (reviewed; R3 authorised)

Implemented in `eeb5327`. After reviewing it the owner authorised R3
("authorised for R3 to continue"). R1 was accepted by the owner ("R1 checks out") and R2 authorised. The two R1 questions for the owner (the C++ "not available
yet" wording and the dark logo's lighter blue) were not answered and are
unchanged.

**Lesson shell.**
- *Sidebar (240px, sticky on desktop):* "C++ lessons", "8 lessons", then
  the short numbered names (Code structure, Tokens and syntax, Variables,
  Assignment, Conditions, Loops, Functions, or Methods in C#, Program
  layout). Each button's accessible name starts with the short name and
  gives the full title ("Code structure: Lines, expressions, statements and
  blocks"); its tooltip is the full title. The current lesson has a filled
  number, a teal bar, a tint and bold text. "Back to workspace" is at the
  foot.
- *Reading area:* breadcrumb (Lessons / C++ / Variables) and "Lesson 3 of 8",
  then the full title as the page's `h1`. No outer card, and prose at a 46rem
  measure.
- *Content order:* the goal and prerequisite as a compact brief, only where
  the lesson states them ("Goal:", "Before you start:"); the rest of the
  introduction; each example with its meaning, its part-by-part theory and
  the sections that belong to it; further theory (visible); common mistakes
  as a callout; **Try it** with the complete program shown as code and the
  "Try it in the editor" button; previous/next ("Done · Back to workspace"
  after the last). Nothing was invented: no progress, Mark complete or
  reading time. Lesson text is unchanged apart from the label below.

**Teaching figures.** Aligned token → term layout for single-line syntax,
grouped brackets for expressions and statements, structured figures with
non-crossing, short connectors for blocks, and a list layout when the
aligned line doesn't fit. (R5.4 replaced the connectors; see below.)

**Correction.** `=` in a C++, C# or JavaScript declaration is now
"Introduces initializer", not "Initializer", in the live panel, the
walkthrough and the lessons
([CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md#9-r2-label-correction)).

**Not in R2:** lesson URLs (the lessons view still has one route,
`#/lessons`; per-lesson deep links could come with R5), Help, document
tabs, homepage, inline practice.

## R3 — Help centre (reviewed; R4 authorised)

Implemented in `8de9cbc`. After reviewing it the owner authorised R4
("Authorised for R4").

**What R3 asked for** (unchanged from the plan):

Topic sidebar (Getting started, Explain and Run, Program input, Explanation
labels, Keyboard shortcuts, Saving your work, Language support) with About,
Privacy and Terms as secondary links (Contact only once confirmed); heading;
local search over the real help text (keyboard operable, result context,
opens the answer, no-results and clear states, nothing sent anywhere);
topic answers; Back to workspace. Content must match the product, including
(from FRONTEND-FINAL-B):

- Explain describes recognised code; it does not run it or prove it correct.
- Run executes supported programs and shows actual output, with
  language-specific limits: JavaScript in a restricted browser-local runtime
  (QuickJS, not full browser or Node.js); Python browser-local with
  pre-supplied input; C# compiled and run in the browser (not on a server)
  with pre-supplied input; C++ execution unavailable (explanations and
  lessons available).
- Labels: Explained (recognised and explained); Still being written
  (incomplete form); Check this (a concern to review, not necessarily
  invalid code); Not covered yet (outside coverage, not a verdict).
- Troubleshooting: blank output, compile versus runtime errors, input and
  end of input, limits and Stop, stale explanations and results,
  unavailable language features, local storage failures, missing saved
  work. Save is browser-local, not a backup; Download is an independent
  file. Only implemented shortcuts are listed.

**What was built.**
- *Layout:* the R2 pattern. A 240px topic sidebar ("Help topics", sticky on
  desktop; wrapping buttons above the page below 900px) with the seven
  topics, each with an icon, then About ISeeCode, Privacy and Terms of use
  as secondary links. No Contact link. The page heading is "How can we
  help?" with "Back to workspace" beside it.
- *One topic at a time*, like lessons: choosing a topic shows it, marks it
  current (`aria-current`, bar, tint, bold) and focuses its heading. The
  topic is kept when leaving Help and coming back. Help keeps its single
  route (`#/help`).
- *Getting started* is the overview from the mockup: three start steps,
  "Explain and Run do different things" (Explain for all four languages;
  Run for JavaScript, Python and C#; "C++ execution is not available yet"),
  common questions, the four labels and three editor shortcuts, each
  linking to its full topic. The common questions are copies of the topics'
  own questions made when the page starts, so each answer is written once.
- *Topics* hold the existing Help text, regrouped, plus new questions for
  the troubleshooting list: blank output; compile versus runtime errors;
  limits and Stop; out-of-date walkthroughs and output; the four input
  questions; what "Not covered yet" and "Check this" mean; Download as the
  copy outside the browser; storage failures; missing saved work; features
  that don't work when run. Every message quoted is the app's own wording.
  Language support has a summary table and the generated coverage lists.
- *Search* runs in the page over the help text itself (sections, questions
  and the coverage lists), as you type: every word must match; title
  matches rank first. Results show the topic, title and a snippet with the
  words marked; a result opens its topic, expands the question, scrolls to
  it and focuses it, and the results stay with that one marked. Down/Up
  arrows move between the box and the results, Enter opens the best match,
  Escape or Clear empties the search. "Type at least 2 letters", a
  no-results message with suggestions, and a polite result count. Nothing is
  sent anywhere (tested: no requests while searching).
- *Label wording* follows the plan: "Check this" is now "a concern to check,
  not a verdict that the code is invalid".

**Not in R3:** per-topic URLs; search does not cover Lessons, About,
Privacy or Terms.

## R4 — Workspace document tabs (reviewed; R5 authorised)

The owner reviewed R4 and authorised R5 ("R5 authorised to proceed").

**What R4 asked for** (unchanged from the plan):

Independent source documents (not a linked project), each with a stable id
and name, language, code, caret/selection/scroll, live and detailed
explanation state, output and its freshness, and a defined saved/unsaved
relationship. Create, switch, rename, close, unsaved-change protection,
reload restoration, Save/Open behaviour, the language control applying to
the active document. Migrate the existing single draft without losing it.
Program input stays memory-only and is not restored. One run at a time
globally: switching documents cancels a run through the existing
cancellation contract, and a late result can't land in another document. No
"Saved" badge unless its meaning is defined and true. Storage changes
documented in LOCAL-DATA.md and Privacy.

**What was built** (details in [LOCAL-DATA.md](LOCAL-DATA.md#documents-r4)).
- *Tabs* between the toolbar and the code, as in the workspace mockup: each
  shows the document's name and language, with × to close and + for a new
  document. The active tab has a raised surface, a teal bar and bold text.
  The strip scrolls sideways and keeps the active tab in view. Up to 10
  documents; the limit is explained when reached.
- *Model.* `ui/js/core/documents.js`: id, name, language, code and caret per
  document, one active, always at least one ("Untitled n" names). The source
  store always holds the active document; switching stores it and loads the
  next one through the same pipeline as every other source change.
- *Kept per document while the page is open:* scroll, whether the
  walkthrough was showing, the walkthrough itself (fresh only if the code is
  unchanged since Explain), the last finished run's output with its
  freshness, and the program input. None of these is stored.
- *Create, switch, rename, close:* +, File → New document and Profile's New
  document; a click or Enter on a tab; File → Rename document or
  double-click; × , File → Close document or Delete on a tab. Closing asks
  first unless saved work holds exactly that code in that language; the last
  close leaves an empty "Untitled 1".
- *Language control* changes the active document only; each tab shows its
  language.
- *Save and Open:* Save keeps a copy in saved work and gives the document
  that name. Upload and Profile's Open open a new document (or fill an
  empty, untitled active one), so they no longer ask before replacing code;
  examples, lesson Try it and Clear still act on the active document and
  ask first.
- *Runs:* one at a time. Switching away from a running program cancels it
  with the runners' existing cancellation; its late result is dropped, and
  its document says the run was stopped by the switch.
- *Storage:* one new key, `iseecode.documents.v1`. The single draft
  (`iseecode.draft.v2`) is migrated into the first document and removed only
  after the stored documents are read back holding it; a draft written beside
  stored documents is recovered as "Recovered draft". Unreadable stored
  documents are copied aside first. An empty workspace stores nothing.
  Privacy, LOCAL-DATA.md, RUN-INPUT.md and Help are updated, including that
  an uploaded file's name is now stored as its document's name.
- *No "Saved" badge:* a tab shows no saved state. The only use of "in saved
  work" is the close question, where it is defined (exact code and language)
  and checked when asked.

**Not in R4:** reordering tabs by dragging; restoring walkthroughs or output
after a reload; sharing documents between browser tabs (the last save wins,
as the draft did).

## R5 — Homepage and entry (implemented; refined in R5.1, awaiting review)

**What R5 asked for** (unchanged from the plan):

A public homepage: what ISeeCode does and for whom, the write / understand /
run loop, current languages and capabilities, lessons and saved work, local
processing, a central **Open workspace** action, About/Privacy/Terms and
confirmed contact details. The logo then goes Home; Workspace stays the
direct editor route; existing workspace and lesson deep links keep working
and drafts are kept. Modes shown honestly: Normal (today's companion), Kid
Mode (planned), Pro Mode (proposed, not specified); no fake launch buttons,
prices, dates or claims. An optional short code-to-meaning transition with
no artificial delay, no fake compiling, no runtime download, reduced-motion
support and working keyboard and direct links.

**Owner's routing decision** (21 October 2026, asked before building):
Home is the root URL (`/`) and the workspace is `#/workspace`. Everyone
visiting the root sees Home, returning users included; nothing bypasses it
based on stored work. Root bookmarks therefore open Home instead of the
editor: an approved change. The logo goes Home; Workspace goes to
`#/workspace`. Explicit routes (Lessons, Help, Profile, Settings, About,
Privacy, Terms) are unchanged, and `#/`, which opened the editor before, is
kept as another name for `#/workspace`. Home is the main place for the
introduction, About, Privacy, Terms and Help; the policy pages keep their
own URLs. The workspace's secondary navigation is simplified: Settings no
longer repeats the policy links (they are on Home and in Help). No contact
details or contact form until the owner confirms them.

**What was built.**
- *Routing* (`ui/js/views/navigation.js`): Home at the root URL, every other
  view at `#/name`; unknown `#/…` routes go Home (before R5 they opened the
  editor); a plain anchor such as `#codeInput` is not a route. The same works
  under `/ISeeCode-VI/` (hash URLs need no server set-up). `ui/js/boot.js`
  marks a root-URL load so the first frame shows Home rather than the editor.
  Titles: "ISeeCode" for Home, "Workspace · ISeeCode" for the workspace.
  The skip link reads "Skip to the code editor" in the workspace and "Skip
  to main content" elsewhere, and moves focus without changing the URL.
- *Home* (`index.html`, `ui/js/views/homeView.js`, `ui/css/home.css`): a
  heading and short introduction with **Open workspace** (primary) and
  Browse lessons; the write / understand / run loop; the four languages
  with Explain, Run (C++: not available yet) and lesson counts, generated
  from the language registry and lessons; lessons and saved work; processing
  on this device (with the honest caveat that the host serves the files and
  runtimes); the modes (Normal available now, Kid Mode planned, Pro Mode
  proposed, with no buttons, dates or prices); links to Help, About, Privacy
  and Terms.
- *The example* beside the introduction is one Python line (`age = 45`)
  explained at load by the same analyzer and catalogue as the workspace;
  a test checks it matches what the workspace shows for that line. It was
  chosen to avoid the C++ "Introduces initializer" wording, which is still an
  open owner decision.
- *Continue coding* appears only when there is work to go back to: open
  documents with code (each a link that opens that document, like choosing
  its tab) and the number of saved-work items (linking to Profile). Empty
  documents don't count. Opening the workspace inserts or clears nothing.
- *State:* Home is a view like Help, so going Home and back keeps documents,
  tabs, caret, scroll and program input (memory-only, as before). A running
  program keeps running while Home is shown, Home says "Program running" on
  its document, and the result is there on return. Choosing another document
  from Continue coding stops a running program, exactly as switching tabs does.
- *Transition:* the example's meaning and parts fade in once, on the first
  visit, within 0.9 s, only when motion is allowed. The text is in the page
  from the start; nothing waits for it, it loads nothing, and the main
  action is usable at once.

**Missing owner details (not invented):** contact details, the operator's
name and the hosting details, as already listed for Privacy and Terms.

**Not in R5:** per-lesson URLs; a Home item in the main navigation (the
logo is the way Home, as the brief describes); Kid or Pro Mode themselves.

## R5.1 — Homepage refinement (implemented; superseded by R5.2)

Superseded by the owner's R5.2 brief before review; kept as the record of
what `3ff006b` built.

The owner asked for R5's homepage to be welcoming, concise and deliberately
designed: fewer similar bordered cards, less repetition, a clearer
difference between primary and secondary content, a lighter hero, future
modes and the technical privacy text out of the main flow. Routing, Continue
coding, document restoration, program input and run behaviour are unchanged.

**Order:** hero (with Continue coding under the actions when there is
work), How it works, Languages, lessons and your work, a closed "What's
next" disclosure, a grouped footer. One column up to 1160px with aligned
edges; prose kept to about 36rem; more space between sections, less inside
them; separators instead of most borders.

- *Hero:* "Make sense of the code you write." (weight 600, responsive size,
  no eyebrow), the owner's supporting line, **Start coding** (solid) and
  **Explore lessons** (outline), then a shield icon with "Code and input
  are processed locally." and a Privacy link.
- *Example:* smaller, captioned "Python example", the line on a subtle code
  surface, the meaning, and each part with its name and its role from the
  catalogue (the walkthrough's parts table: Name, Assignment, Literal, with
  "Integer literal (a whole number, type int)"), plus "A literal is a value
  written directly in code." A test checks the parts against the
  walkthrough. Entrance unchanged (once, under 0.9 s, motion allowed only).
- *How it works:* an open strip of three steps, each a small pencil,
  lightbulb or play icon beside a heading and one line; one rule above, no
  boxes. The C++ limitation is stated only in the table.
- *Languages:* a table, Language | Explanations | Run | Lessons ("Live +
  detailed"; "Unavailable" or "In your browser"; lesson counts from the
  lesson data), language colour only on a small swatch; the owner's note
  and a link to Help's Language support. Lesson counts are not links: the
  Lessons view follows the workspace's selected language and has no
  per-language URL, so a per-language link would have to change the
  selected language.
- *Lessons and your work:* two open areas with a rule between them: "Learn
  one idea at a time" (Explore lessons) and "Pick up where you left off"
  (Saved work, How saving works), with "Saved in this browser. Download
  code to keep an independent copy."
- *Privacy and modes:* the privacy section is gone from the flow (the hero
  note, the footer and the Privacy page keep it). Normal / Kid / Pro cards
  became "What's next": Kid Mode planned, parent-supported learning; Pro
  Mode proposed, scope undecided; neither available nor dated.
- *Footer:* Learn (Workspace, Lessons, Help) and Information (About,
  Privacy, Terms). No contact, copyright or owner identity (none confirmed).
- *Visual:* home-only tokens soften the surface and separators
  (`color-mix` of the shared tokens), so both themes follow; same fonts,
  same navy identity, modest radii, no glow, no hover lift.

**Considered and left out:** a hero gradient (didn't improve the
composition); a copy button for the example (one short line, little use);
per-language lesson links (see above); a Home item in the main navigation
(the logo is Home, as before).

## R5.2 — "The Minimalist Notebook" homepage (implemented; palette and type superseded by R5.4)

The owner's R5.2 brief replaces the R5.1 design brief (and the earlier navy
homepage proposal) for Home only; the workspace's visual system is
unchanged. Routing, Continue coding, document restoration, memory-only
program input, run behaviour and "no runtime downloads on Home" are as in
R5.

- *Palette:* Home has its own light, warm palette in every theme (page
  `#F9F8F6`, text `#2D2D2D`, secondary `#4A4E55`/`#5F646C`, dividers
  `#E5E7EB`, a deep sage accent `#3F6146` with white text, 7:1). It is set
  on `<body>` while Home is shown, and from the first frame at the root URL
  (`data-start-view`, `boot.js`), so the header follows it. The saved theme
  on `<html>` is never changed: the workspace and the other pages keep it,
  from the frame Start coding is pressed. The brief's `#6B7280` would be
  4.55:1, so the secondary greys are slightly darker.
- *Type:* Source Serif 4 (self-hosted, Latin, variable; SIL OFL 1.1; see
  `assets/fonts/README.md`) for Home's `h1`/`h2` only, at weight 500; Inter
  for prose (line-height 1.6) and JetBrains Mono for code, as before. Two
  local fallbacks (Times New Roman/Liberation Serif/Tinos, and DejaVu
  Serif) are resized to Source Serif's measured width and line metrics, so
  the hero keeps its layout while the font loads (tested).
- *Header on Home:* the page's own surface with no rule under it, the
  light-background logo, Workspace · Lessons · Help, Settings and Profile;
  the language control is hidden on Home only (it stays in the workspace
  and the lessons). No Log in: there are no accounts.
- *Hero:* text at the left (about 45%), the example at the right (about
  55%) from 960px; "Make sense of the code you write.", the owner's
  13-word subhead, **Start coding** (solid sage) and **Browse lessons** (a
  text link), and a lock icon with "Code and input are processed locally."
  linking to Privacy. Continue coding stays compact under it when there is
  work.
- *Example:* one dark slate (`#282C34`) surface: "Python example", `age =
  45` with muted syntax colours (6.7:1 or more), the analyzer's own
  sentence ("Creates a variable called age and gives it 45."), the parts
  with their walkthrough names (Name, Assignment, Literal) as a description
  list, and "Literal: a value written directly in code." Static (the R5
  reveal is gone); the source is one selectable piece of text.
- *How it works:* an open three-step timeline (Write, Understand, Run) with
  pencil, lightbulb and play icons; the connector is CSS decoration.
  Stacked under 760px.
- *Languages:* plain labels Python · JavaScript · C# · C++ (not controls)
  and "Python, JavaScript and C# run locally. C++ explanations are
  available; execution is unavailable.", both generated from the language
  registry, then a Language support link to Help. The capability table is
  gone.
- *Lessons and saved work:* two open areas, "Learn one idea at a time."
  (Explore lessons →) and "Pick up where you left off." ("Open documents
  are restored in this browser. Save keeps a named copy.", View saved work
  →, "Download code to keep an independent copy.").
- *Removed from Home:* "What's next" and every mention of Kid and Pro
  Modes (the planning documents are unchanged), and "How saving works"
  (Help still has the topic).
- *Footer:* Learn and Information, as in R5.1, on the page colour under a
  hairline; no contact, copyright or owner identity (none confirmed).
- *Copy:* every paragraph on Home is 15 words or fewer (tested; Continue
  coding's document names are not counted).
- *Spacing:* about 56–96px between sections depending on width, less above
  the hero on short desktop windows; Start coding is in the first screen at
  1366×768 (tested).

**Considered and left out:** token labels placed under each character of
the line (they overlap at readable sizes and would break copying); an
interactive language row (it would need a destination per language and
source-replacement protection); dots between the language labels (screen
readers may read them).

## R5.3 — Interaction and content corrections (implemented, awaiting review)

From the owner's correction brief. It supersedes two earlier decisions:
future modes removed from Home (R5.2), and policy links kept in Help (R3).

- *Settings icon:* a new gear drawn about one centre (eight teeth between
  radii 7.25 and 9.5, a true 3-unit hole at the same centre), with the
  Profile icon's 1.6 stroke; same name, focus ring and 42px target. Tested
  for concentricity, stroke, aspect and transform.
- *Navigation fade:* the view shown after navigation fades in over 150 ms
  (opacity only; `base.css`). Not on first load, not for the header or page
  colour, and off when Motion resolves to Reduce (Settings or the system).
  Clicks, history, focus and scroll are unchanged; rapid changes are tested.
- *Choose your experience (Home):* Normal (Available) opens the workspace;
  Kid Mode (In development) and Pro Mode (Concept in development) open a
  short dialog with their status and a description from the plans
  (`kid-mode/README.md`; Pro Mode has none yet). Close or Escape returns
  focus to the button. No pages, dates, prices, waitlists or features.
- *Lesson topics:* the current lesson has a disclosure button beside it in
  the sidebar; its topics are the lesson's main headings (examples,
  further theory, common mistakes, Try it), as buttons that scroll to and
  focus the heading, the chosen one marked. Ids come from the lesson id and
  each part's place in the lesson data, not from heading text. Leaving
  Lessons closes the list and forgets the topic; the lesson reopens at the
  top in the same language. There are still no per-lesson URLs.
- *Help questions:* at most one answer open per group (search opens its
  answer and closes the other); the coverage lists are independent. Entries
  are divided by faint rules instead of boxes; questions at weight 500.
- *Policy navigation:* About, Privacy and Terms are linked from Home's
  footer only; Help's sidebar links are gone (the workspace, Lessons and
  Settings already had none). The pages and URLs are unchanged. Kept and
  reported, as context rather than navigation: Profile's storage note links
  to Privacy, and the policy pages cross-link in their text. No consent or
  data-collection flow exists.
- *Contact (Home footer):* GitHub, LinkedIn, Facebook, Pinterest, WhatsApp
  and Email, each a written name beside its symbol (Simple Icons, CC0; the
  envelope drawn here). External links open in a new tab so work stays
  open. WhatsApp: the owner supplied the number and asked for the symbol
  only, so the number is in the link (`wa.me`) but not written on the page.
  No widgets, scripts or requests to those sites. Nothing about the
  operator or jurisdiction is inferred from them.
- *Newsletter:* not added; the owner asked to skip the proposal for now.
- *Recorded for the next visual checkpoint:* Home's forced light palette
  beside a dark workspace is a mismatch a fade doesn't solve; the proposed
  "Paper and Ink" direction (warm paper light surfaces, soft charcoal dark,
  a shared muted blue; Times New Roman for headings and prose) was for
  preview only. The owner has since chosen "Sage & Forest" (R5.4).

## R5.4 — "Sage & Forest", arrow-free figures and a quick tour (implemented, awaiting review)

> The figure part of R5.4 is revised by
> [LESSON-VISUAL-DECOMPOSITION](#lesson-visual-decomposition--open-annotated-figures-implemented-awaiting-review):
> short local arrows are now allowed and tokens are no longer widened.

The owner chose the green concept. This checkpoint has three commits:
palette and typography, arrow-free teaching figures, and the tour.
Implementation is not owner visual approval.

**Palette** (`ui/css/tokens.css`). One theme for the whole application:
Light/Dark/System in Settings now governs Home as well (R5.2's forced
light Home and its own tokens are removed), so there is no Home/workspace
mismatch. The saved theme is applied by `boot.js` before the first paint
on every route (tested with the app script blocked).

| Token | Dark | Light |
| --- | --- | --- |
| Page | `#1D2621` | `#F1F5EF` |
| Panel | `#25312A` | `#FBFCF8` |
| Raised | `#2D3B32` | `#EDF2EA` |
| Text | `#E5ECE3` | `#233B30` |
| Accent | `#A5C9A2` (dark text on it) | `#3F7154` (white text on it) |
| Selection / selected | `#344B3C` | `#DCE8DC` |

The owner's starting values are used unchanged; the derived tokens
(secondary text, borders, focus, code surface) were chosen to pass the
contrast tests (`Tests/unit/core.test.mjs`: 4.5:1 text, 3:1 controls and
focus, in both themes). Code roles keep distinct hues (cyan types, violet
keywords, sand identifiers, coral operators, green literals), so only
literals are green; state colours (Explained, Still being written, Check
this, Not covered yet; Stop) keep their own hues. Thin borders, smaller
shadows, the same modest radii. The logo is unchanged, its blue "See"
included. Home's example stays a dark card (forest `#1F2A24`) in both themes.

**Typography.** Major headings (`h1`, `h2`) and explanatory prose (lessons,
Help, policy pages, explanations, Home's lead and steps, dialogs) are in
"Times New Roman", Times, "Liberation Serif", Tinos, serif, at regular
weight, a step larger than the sans-serif because Times sets small.
Navigation, controls, tables, status labels and compact panel headings stay
in Inter; code, the editor and output stay in JetBrains Mono (editor
metrics unchanged). Source Serif 4 (R5.2) is removed from the repository;
no serif file is downloaded.

**Arrow-free teaching figures.** Every lesson figure in all eight lessons
and four languages (123) uses terms under tokens, brackets under one-line
ranges and side rules (with lanes) beside multi-line structures; nothing is
drawn with arrows, and the old arrow, brace and leader-line routing code is
removed (no other consumer). A list replaces the marked-up code where it
doesn't fit. Tokens show their names as tips on hover and keyboard focus;
a selection shows its explanation under the figure, with "Part of" buttons
for the larger ranges. Details:
[STRUCTURE-LESSONS.md](STRUCTURE-LESSONS.md#figure-formats-lesson-visual-decomposition).

**Quick tour.** There was no onboarding before; this is a small
repository-native one (`ui/js/views/tour.js`, no dependency). **Quick tour**
in the top bar (workspace only) and **Take the quick tour** in Help's
Getting started replay it. On a first visit to the workspace a one-line
offer above the tabs says "New here? Take a quick tour of the workspace."
with Start tour and Not now; it never takes focus or starts by itself, and
answering it is the only thing stored (`iseecode.tour.v1`, listed in
Privacy and [LOCAL-DATA.md](LOCAL-DATA.md); blocked storage just shows the
offer again next time). Steps, each a short note beside its real control
(nothing dimmed, page usable): Language, Documents, Editor, Live meaning,
Explain, Run and Output (C++: "Running code", that execution isn't
available, pointing at the toolbar note), Program input (Python and C#
only), Save and Download, Lessons and Help. A control that isn't shown is
skipped; the steps follow a language change. Back, Next/Done, Close tour,
"Step n of m", Escape; focus goes to the step's heading at the start and
back to what started the tour (or Quick tour) at the end. It changes no
code, input, language, output or storage beyond the answer, runs nothing
and downloads nothing (tested). Leaving the workspace closes it. No
animation.

**Kept from R5.3:** the Settings icon, single-open questions, lesson topic
navigation and its reset, policy links on Home only, the contact links, the
honest mode dialogs. Newsletter collection is not part of this checkpoint.

## R5.5 — Colour-system correction (implemented, awaiting review)

The owner rejected the green-everywhere treatment of R5.4: keep the green
identity, but with neutral surfaces, tonal depth and complementary
accents. Layout, typography and behaviour are unchanged.

| Role | Light | Dark |
| --- | --- | --- |
| Page | `#F4F3EF` | `#191D21` |
| Panel | `#FCFCFA` | `#242A30` |
| Editor | `#F8FAF9` | `#151A1E` |
| Raised / hover | `#E9EDE9` | `#303840` |
| Primary text | `#29312E` | `#E8ECE9` |
| Secondary text | `#59636A` | `#B4BEC5` |
| Primary action (green) | `#37664B` | `#A6C7A0` |
| Link / focus (slate blue) | `#315F83` | `#9ABDD8` |
| Selected surface | `#E0EBDF` | `#30483A` |

The owner's values are used unchanged. Derived neutrals (borders
`#DCDEDB`/`#353E46`, control boundaries `#7D858B`/`#7A8691`, a second text
grey) were chosen for contrast: normal text at least 4.5:1, controls and
focus at least 3:1 (unit tests, both themes; new checks for links on every
surface and for distinct surface layers).

**Roles.** Green: primary actions (Start coding, Run, or Explain where it is
primary), the active navigation bar, document tab and lesson/Help topic,
restrained selection tints (segmented settings, selected lesson parts and
walkthrough components) and real success. Slate blue (new `--link`
token): ordinary links, text buttons, keyboard focus and the editor's
focus ring, the caret's token and current line marker, informational edges
(storage note, language suggestion, lesson brief, part details), the tour's
highlight. Neutral grey: secondary text, icons (Home steps, Help steps),
dividers, line tags, secondary-control hovers. Search matches use the
yellow "linked" highlight. Amber warnings (stale banner, Still being
written) and red errors keep their colours, with words or symbols. Code
roles and language swatches are unchanged (code delimiter, comment and range
greys lost their green cast).

**Surfaces.** Workspace: charcoal or paper page, lighter toolbar and
explanation panels, a distinctly darker editor (dark theme), the active
document tab raised on the raised surface with a stronger edge. Home: the
same theme family, the example on a neutral slate card (`#2A323A`, edged)
distinct from either page, blue links, green Start coding, and thin neutral
rules between sections. The tour offer is a quiet neutral panel; only Start
tour is green. The logo is unchanged.

## R5.6 — Hero illustration and interface refinement (implemented, awaiting review)

**Home illustration.** The owner's code → values → logic → understanding
artwork replaces the whole Python example card (panel, caption, code,
explanation and term rows). It sits directly in the hero beside "Make sense
of the code you write." with no card, border, shadow, filter or blend mode,
at its own aspect ratio. The original is kept unchanged at
`assets/source/home-understanding-original.png` (1536 × 1024, 1.3 MB); the
page uses `assets/home-understanding.webp` (1232 × 592, about 27 KB), cropped
only of empty background around the artwork and encoded once (WebP, quality
0.86). `width`/`height` attributes reserve its space (no layout shift), it is
not lazy-loaded (`fetchpriority="high"`), and it is decorative (`alt=""`)
because the headline and lead already say what it shows. The artwork's
background is opaque charcoal (#181C21): in the dark theme it is within two
levels of the page colour, so it sits on the page without a visible edge; in
the light theme it is an honest dark rectangle with rounded corners. **Asset
need:** a light-background or transparent version of the artwork is required
for the light theme to match; no cut-out was manufactured.

**Shared scale** (`tokens.css`): spacing steps `--space-1`…`--space-7`, page
title `--fs-page` (about 30px), section heading `--fs-section` (21.6px),
small text `--fs-small`, toolbar control height `--control-h` (40px) and
top-bar control height `--topbar-control-h` (42px).

**Defects fixed (measured at 1366 × 768 before the change):**

| Defect | Before | After |
| --- | --- | --- |
| Page titles disagreed | Profile and Settings 22.4px, Lessons 30px, Help 35.2px | All `--fs-page` (30px at desktop widths) |
| Section headings weaker than the labels under them | Settings sections and Profile's "Saved work": 16.8px regular serif, under-weighted beside 16px semibold field labels | `--fs-section` (21.6px) serif, with spacing above and below |
| Toolbar controls of three heights | File/Save/Examples 36px, Explain and Run 40px | All 40px |
| Top-bar controls of two heights | Quick tour and language 40px, Settings and Profile 42px | All 42px |
| Secondary button labels of two weights | Explain, Back to editor and other secondary buttons 400, toolbar buttons 500 | 500 |
| Home section headings of two sizes | "How it works", "Languages", "Choose your experience" 31.7px; "Learn one idea…", "Pick up…" 28px | One size |
| Home's "Explore lessons" and "View saved work" links set in bold serif | Inherited the prose serif | Sans-serif like "Browse lessons" |

**Settings presentation.** One reading-width column (42rem) of short
sections under plain serif headings divided by thin rules, no cards:
**Text size** first (Code text size, now with help text saying what it
changes, its range and default; Line spacing), then Appearance (Theme),
Editor (Indentation, wrap, line numbers, current line), Accessibility
(Motion) and Reset. Every control, name, stored value, the reset
confirmation and the storage-refusal message are unchanged. Reset is an
ordinary secondary button (it changes only settings, so it is no longer
coloured as an error). No future control was added; the later settings
inventory is recorded in
[CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md](CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md)
(planning only; each part needs its own checkpoint).

Kept: neutral surfaces, green for primary actions and selection, blue
links and focus, code and state colours, Times New Roman prose, sans-serif
controls, monospace code, and every R5.3–R5.5 behaviour. Privacy's list of
files the browser downloads now names the illustration.

## LESSON-VISUAL-DECOMPOSITION — Open, annotated figures (implemented, awaiting review)

**Owner revision.** The owner marked up a lesson figure and asked for the
heavy rounded containers to go and for syntax and terminology to be
visibly connected: labels directly beneath tokens, underlines, expression
brackets, side braces for multi-line statements and blocks, occasional
ovals and **short local arrows**. This **updates R5.4's blanket "no arrows"
rule**: short local arrows are allowed where useful; long connectors to
distant label cards remain unwanted. The red handwriting was placement
guidance only (its colour, scribbles and spacing are not reproduced).

**What changed** (details:
[STRUCTURE-LESSONS.md](STRUCTURE-LESSONS.md#figure-formats-lesson-visual-decomposition)):

- Same renderer and component (`lessonFigure.js`); no new library.
- Every one of the 510 annotations in the 123 figures has a stable `id`
  and explicit source offsets (`at`), checked against its text; nothing
  is located by text alone.
- The code sits on the reading surface (no box, shadow or outline), with a
  faint line-number gutter on multi-line figures; source spacing is never
  changed (R5.4's widened tokens are gone).
- Marks: underline (or gold oval for operators/punctuation) and term under
  the token; extra rows above or below with short vertical arrows when
  terms collide; teal brackets for one-line ranges; teal braces in lanes
  for multi-line ranges, with a teal shade on partly covered lines.
- Essential terms by default, **Show all terms (n more)** for the rest
  (`level: "more"` in the lesson data); every part stays in the parts list,
  the list arrangement and the code.
- Lesson syntax colours (types/keywords blue, names light blue, numbers
  restrained green, operators/punctuation neutral) and annotation colours
  (gold, teal, purple for a selected operator), separate light and dark
  values, each 4.5:1 or better on every surface they appear on; no red.
  The workspace editor's code colours are unchanged.
- Fallback to the open source-and-definition list when marks don't fit;
  layout redone on resize, font load, text-size change and the toggle.
- The owner's C++/C# example `int price = 4; int total = price * 3 + 10;`
  (over three lines) is relabelled exactly as asked: Type, Identifier,
  Introduces initializer, Multiplication, Addition, Integer literal,
  Terminator, the line-1 Declaration statement, the two-line Initializer
  expression and the second Declaration statement over lines 2–3.

Kept: tips on hover and focus, click/tap selection, the explanation under
the figure with Part of, Escape, exact copying, theory and parts lists,
lesson links and complete Try it programs. Execution is unchanged.

## WORKSPACE-HELP-REFINEMENT — Workspace, tutorial, lesson figures and Help (implemented, awaiting review)

From the owner's refinement brief (clearer interface for pupils: readable
explanations, accurate diagrams, simple instructions, fewer competing
controls). Not authorised and not started here: R6 inline execution,
accounts, C++ execution, merging or deployment.

**Document tabs.** The browser's rename prompt is gone. A tab menu (Rename,
Pin tab / Unpin tab, Close tab) opens from a right-click (at the pointer),
Shift+F10 or the context-menu key on a tab, or the active tab's **⋯**
button; arrow keys, Home, End, Escape (focus back to the tab or button),
Tab and outside clicks work as in the other menus. Rename is in place in
the tab (Enter keeps, Escape cancels, a blank name is refused with a note;
moving away keeps a usable name). Renaming or pinning another tab doesn't
switch to it, and the active document's code, language, input, cursor and
scroll are untouched. Pinned tabs come first, show a quiet pin (and
"pinned" in their name), have no × (Close tab in their menu asks the same
question as any close) and are stored as `pinned: true` only when pinned,
so older stored documents read unchanged
([LOCAL-DATA.md](LOCAL-DATA.md#documents-r4)). No item without behaviour.

**Examples.** The workspace's Examples menu, the empty editor's **Load an
example** and Live meaning's **Load starter example** are removed (lesson
**Try it in the editor** is unchanged). The empty editor shows the
placeholder "Write your code here." (the textarea's own placeholder; nothing
is inserted), and under the editor, while it is empty, "Need an example?
Choose one in Lessons." with a working Lessons link.

**Tutorial** (was "Quick tour") in the top bar, the first-visit offer and
Help. A spotlight dims the page round a clear frame on the control
described; the rest of the page is inert (no step asks for anything to be
used), Tab goes round the note's buttons, Escape exits and returns focus,
the frame follows scrolling and resizing, and its movement is off with
reduced motion. Steps are unchanged in kind (still never editing, running,
downloading or changing the language; C++ still told it can't run); the
editor step now points to Lessons for examples. The offer is still never
started automatically.

**Program input**: unchanged, pending the owner's decision on keeping it
visible or making it an "Add input" section.

**Lesson figures.** All 123 figures, with essential and all terms, were
checked by a sweep (geometry tests in `Tests/e2e/lesson-helpers.mjs`):
- Ovals are stadiums fitted to each character's measured ink: they hold it
  and stay at least 1px from the ink of a neighbouring character (the `0`
  in `10;`, the `a` in `(a`), moving into a space or growing to the line's
  height when they must; where that can't be done the figure takes the
  smaller layout or the list.
- Terms and arrows are neutral annotation text (dark charcoal on light,
  light grey on dark), separate from the syntax colours; structures are
  told apart by shape (underline, oval, bracket, brace).
- Solid IDE-style lesson syntax colours with keywords now distinct from
  types (magenta, blue); all at least 4.5:1 in both themes (unit-tested).
- Faded lesson prose (introductions, briefs, captions, terms in the parts
  list, Try it introduction) now uses the full text colour.
- Each marked-up figure is centred in the lesson's width, with the code
  left-aligned and room above and below for terms.
- Fix: with all terms shown, a figure that becomes a list keeps **Show
  fewer terms** (before, the toggle disappeared and the figure stayed a
  list).
Ranges, ids, terminology and the list fallback are unchanged.

**Help** is one page of tasks (Start writing code, Understand a line, Run a
program, Give a program input, Find an example in Lessons, Save and reopen
work, Understand an error, Stop a program, Check which languages can run,
Keyboard shortcuts), then **Technical details** (engines and limits, as
independent disclosures) and **Common questions** at the bottom (one answer
open at a time). Short bullet lists, one instruction per bullet, bold only
for names of things and actions, thin rules between sections, no em dashes.
One font family for headings, text and controls (Inter) and monospace only
for code and keys. Three small illustrations (Your code → Run → Output; A
lesson → Try it → Workspace; Save → Profile → Open) repeat their text and
are hidden from screen readers. The topics beside the page jump to each
section and mark the one being read; search covers sections, questions,
technical details and coverage lists. Help's own Back to workspace button
is gone (Workspace stays in the main navigation). Facts kept: JavaScript,
Python and C# run in the browser; C++ doesn't run; Program input is for
Python and C#; saved work is local and lost with site data; no account or
cloud backup; explanations don't find every error and a finished run
doesn't prove a program correct.

**Shortcuts**, written key first, then the action ("Ctrl+Enter: Explain
your code.", "Esc, then Tab: Move out of the editor."), in Help, the
editor's on-screen hint and its screen-reader description. Only shortcuts
that work are listed (checked against the code); Run has none.

## HOME-CHARACTER — Interactive code character on Home (implemented; superseded by HOME-COMPANION)

From the owner's brief and reference image: Home's hero illustration is
replaced by an interactive 3D character that communicates **code → current
execution step → visible output**. The reference image is a design
reference only; it is not shipped or shown.

**The character** (`ui/js/views/homeCharacter.js`, three.js r180 vendored
in `ui/vendor/three/`, no other library, no UI framework): three thick
rounded panels with recessed cream faces and graphite rims, joined by hinge
knuckles, the side panels folded a little towards the viewer. Left: `<>`
and three code lines, the middle one teal. Centre: three lines, the middle
one highlighted teal with an amber pointer and a few sparks. Right: three
teal blocks stepping down, joined by curved arrows, and a ball in a round
recess. Two eyes (graphite sockets, cream, dark pupils with a glint,
graphite lids) on the centre panel's top edge; legs with teal shoes. Backs
have plates and screws, so a full turn shows a built object. Matte
materials, a faint procedural grain and small seeded irregularities (no
chrome, gloss or neon); a soft blob shadow instead of shadow maps; about 80
meshes. Graphite is a little lighter on the dark theme; the canvas is
transparent, with no card.

**Interaction:**
- Eyes follow the pointer anywhere in the window (in each eye's own
  space, so they stay right as it turns), kept inside the eyes, with a
  slight lean; they relax when the pointer leaves the window. Occasional
  blinks.
- Tap or click on the character (a hit on the model, not empty space; not
  after a drag) boops it: squash, blink, springy rebound, hinge flutter
  and a foot kick; impulses add up only within limits.
- Wheel or trackpad over the character turns it (dominant axis; lines and
  pages converted; extreme deltas clamped; Ctrl+wheel left to the browser;
  only this box's wheel is used). Dragging sideways (mouse, touch, pen)
  turns it directly, with a modest throw on release; vertical touch
  gestures scroll the page (`touch-action: pan-y`); cancelled or captured
  pointers end cleanly (a release anywhere in the window ends a drag; one
  event turns it at most a quarter turn). After input stops it settles on
  the front-facing turn nearest to where friction would stop it: a fast
  spin coasts into a front ahead at an even deceleration (about 3 to 5
  seconds for one wheel step), never turning back; a spin that would stop
  just past a front, or a slow turn, slows first and comes gently back;
  never a snap.
- Idle: a gentle float, paused while it is handled.
- Keyboard: the character is a button ("Boop the code character"):
  Enter or Space boop, Left and Right arrows turn it, with a visible focus
  ring and the keys shown while it has focus.
- Hint: "Drag or scroll to spin · Click to boop" for a mouse, "Drag to spin
  · Tap to boop" for touch.
- Reduced motion (the Settings choice or the system's): no float, momentum
  or automatic blinks; turns follow input directly and the front returns at
  once after a pause; a boop is a blink and a brief squash.

**Framing.** The camera stands back just far enough that the whole
character stays inside the canvas at every turn, at the boop's full squash
and stretch and at the float's height (measured from the model's own
profile; a test projects every vertex at every 30° turn and four window
sizes). A panel turning towards the camera needs room, so at the front the
character fills about 60% of its box's width.

**Loading and performance.** The box keeps its 2:1 size from the start; a
still picture of the character (`assets/home-character.webp`, rendered from
the model) fills it until the canvas is ready, and stays without WebGL or
if rendering fails (three.js isn't downloaded then). three.js loads only
when Home is shown. Pixel ratio capped at 2; rendering pauses off screen
and in hidden tabs; leaving Home releases the renderer, geometry,
textures, listeners, observers and frame, and coming back makes exactly one
character.

Kept: Home's heading, copy, navigation and actions. Privacy's list of files
names the still picture and three.js.

## INTERACTIVE-INPUT — Answering a running program in Output (implemented for Python, awaiting review)

A Python program now asks for input in the Output drawer while it runs: a
labelled **Your answer** field, Send (Enter) and **End input** under the
output, "Waiting for your answer", answers shown in bold. The permanently
visible Program input column is gone for Python: **Provide input before
running** in the open drawer's header shows it when wanted. C# keeps the
Program input box as before: making C# interactive needs cross-origin
isolation headers (not possible on GitHub Pages) and a rebuilt runner.
Mechanism, safety rules, probes and the C# recommendation:
[RUN-INPUT.md](RUN-INPUT.md#7-interactive-input-interactive-input).

## WORDING-AND-DIAGRAMS — Natural wording and consistent lesson diagrams (implemented, awaiting review)

From the owner's refinement brief. Awaiting owner visual review; the
appearance is not owner-approved. Execution behaviour is unchanged.

**File menu.** The six actions keep their titles only (New document,
Upload file…, Rename document…, Download code, Clear code, Close
document); the sentences under them are gone and the menu is as wide as its
longest title (11rem minimum, single-line 2.25rem items, the shared focus
ring and arrow-key/Home/End/Escape navigation). The safeguards are where
they were: the upload size and text checks, Clear code's confirmation when
the editor has code, and Close document's confirmation for code that isn't
in saved work.

**Lesson figures: one placement rule per kind of annotation**
(`lessonFigure.js`):

| What is marked | Mark | Term |
| --- | --- | --- |
| One word or literal | underline | under the token (lower rows join it by a short arrow) |
| One-character operator or punctuation | thin circle, equal width and height, centred on the character's ink, only where it stays clear of the characters beside it; otherwise the underline | as above |
| Longer operator (`::`, `<<`, `==`, `**`, `//`) | underline (never a stretched circle) | as above |
| Part of a statement on one line (expression, condition, call, header) | bracket under exactly its text | under the bracket |
| A complete statement, one line or several (declaration statements included), and any range over several lines (block, body, expression) | right-facing curly brace beside exactly those lines | right of the brace's point |
| Two statements sharing one line | bracket under each (readable fallback: two braces beside one line can't show which is which) | under the bracket |

"A complete statement" means a range the analysis itself recognises as one
statement (`cpp.variable-declaration`, `javascript.declaration`,
`python.assignment`, `…output`, `…return` and so on), never a guess from the
label, so a Python assignment gets a brace as an *assignment statement* and
is never called a declaration. Nested structures keep separate lanes, the
innermost nearest the code; the gap between code, brace and term is fixed
(18 px lane gap, 10 px brace, 6 px to the term). When marks don't fit, the
figure falls back to the smaller code size, then to the list, as before.

**Operators.** Arithmetic operators (`+ - * / %`, unary minus, and
Python's `**` and `//`) show **Operator** as their term on figures and in
tips; the explanation says what this one does in this language (C++ and C#
integer division, Python's float `/`, JavaScript's and C#'s `+` with
strings, unary minus told apart from subtraction via the catalogue). The
initializer's `=`, assignment, `;`, `::`, `<<` and comparisons keep their
own names. The workspace's live explanations still use the catalogue's
operator names (Addition, Multiplication): this checkpoint changes lesson
figures only.

**Line numbers.** A fixed gutter on multi-line figures: numbers
right-aligned on each line's baseline in a 2.6em hanging indent, a faint
rule down the gutter's edge, wrapped lines continuing after the gutter,
generated content with empty alternative text (`content: attr(data-line) /
""`) so it is neither copied nor announced. Terms are kept right of the
gutter (and checked in `lesson-helpers.mjs`).

**Spacing and hierarchy.** One heading scale (title `--fs-page`; every
section, example and Try it heading `--fs-section`; sub-sections 1.15rem
serif), measured space around each figure (`--space-5` above and below the
code, `--space-7` between examples, a hairline between them), captions in
the prose face, and no cards: the goal brief, Common mistakes, Try it and
the part-by-part theory use a single rule instead of boxes. End notes,
breadcrumb and position use the soft text colour instead of the muted one.
Figure terms are 500 weight instead of 600.

**Editor font.** The editor's textarea, its syntax overlay and its line
numbers use `--editor-mono: Consolas, "Cascadia Code", "Liberation Mono",
monospace` (local fonts only; nothing downloaded). Prose and lesson code
keep their fonts.

**Lessons reset and Resume.** Coming back to Lessons from another page
shows the first lesson of the selected language at the top, with the
sidebar scrolled up and topics, selections and tips closed. Leaving
remembers the language, lesson, topic list and reading position for this
page load only (no storage). The reading position is where the lesson last
rested for 2 seconds, because the header isn't sticky and reaching its
links means scrolling back up. A small text button, **Resume**, under the
lesson count appears only when there is somewhere to go back to; its
description names the lesson and language. It restores them without
running code or touching documents, except that restoring the language
changes the selected language just as the language menu does. Explicit
destinations (a lesson link from an explanation) still open their lesson.
Back and Forward show Lessons the same way as the navigation buttons, and a
reload starts afresh.

**Firefox layout fix.** Figure marks are now placed from the stage's
position read at each measurement. Firefox's scroll anchoring moved the page
while a figure above the window changed height, so a position read once at
the start could misplace a brace by the height change.

### Wording record

Interface wording changed (lesson teaching text left as reviewed, apart
from the end notes):

| Where | Before | After |
| --- | --- | --- |
| Home lead | Explore code with plain-English explanations, practical lessons, and browser-based execution for supported languages. | See what each line of code means. Run JavaScript, Python and C# in your browser. (Home keeps its 15-word sentence limit) |
| Home privacy line | Code and input are processed locally. | Your code and input stay in your browser. |
| Home steps | Explore plain-English explanations as you type. / Execute supported programs and inspect their output. | Read what each line means as you type. / Run JavaScript, Python or C# and see what the program prints. |
| Output, before a run | Program output will appear here, separate from explanations. / Press Run to run this Python on your device. Its output will appear here, separate from explanations. | What your program prints appears here. / Press Run to run this Python program on your device. What it prints appears here. |
| Output, C++ | … Program output will appear here, separate from explanations. | … Explain and Lessons still work. |
| Storage problem | Your draft isn't being saved … Use Download to keep a copy. | Your code isn't being saved … To keep a copy, use File, then Download code. (the control's real name; "draft" is the pre-document term) |
| Settings reset | Your code, draft and saved work will not change. | Your documents and saved work will not change. |
| Live meaning note | Coverage grows over time. Help lists what each language's lessons cover today. | Help lists what ISeeCode explains in each language. (Help's list comes from the catalogues, not the lessons; the promise is gone) |
| Tutorial | The language explains the active document … / Each tab is a separate example … not one linked project. / Builds a detailed walkthrough … / File → Download code saves an independent file. / Learn one idea at a time in Lessons; find answers in Help. The Tutorial button shows this again. | The language this document is explained in … / Each tab is a separate document … The tabs are not linked to each other. / Writes a walkthrough of all your code … / File, then Download code, saves the code as a file on your device. / Lessons teach one idea at a time. Help answers common questions. The Tutorial button starts this tour again. |
| Lesson end notes | … they are not recorded executions. Use Try it, then Run in the editor, to execute supported code. / Lesson content is written for C++. Choose another language … | … They are not recordings of a real run. To run the code, press Try it in the editor, then Run. / This lesson is written for C++. To read it in another language, choose one from the language menu at the top right. |
| Upload too large | … Please open a smaller code file. | … Choose a smaller code file. |
| About | … people learning to code from zero … | … beginners learning to code … |
| Em dashes | Walkthrough stale banner, attention list, part detail, figure tips, three for-loop summaries and one C++ mistake | Full stops, colons or commas |

Help, Settings, Profile, the dialogs and the error messages were reviewed
and kept: they were rewritten for pupils in R3 and later stages, and they
already give the cause and the next step. Privacy and Terms were reviewed
conservatively and not changed: nothing in them became inaccurate (Resume
stores nothing), and no legal detail was added.

Questionable technical statements found (not changed in this checkpoint):

- The C++ catalogue calls `+` "Arithmetic operator: adds the two
  operands" even between `std::string` values, where it joins text. The
  lesson figures' new Operator explanation mentions `std::string`; the
  workspace explanation does not.
- Help says Python's answer-while-running needs JSPI "such as recent Chrome
  and Firefox". That held for the engines tested (Chromium 153, Firefox
  157); it is not checked for other versions.
- Help's download sizes (about 14 MB for Python, about 40 MB for C#) are
  the figures recorded at INTERACTIVE-INPUT and were not re-measured here.

## HOME-COMPANION — Homepage redesign with a travelling companion (implemented; replaced on Home by HOME-SCROLL-JOURNEY)

From the owner's brief and handoff package. Full record:
[HOME-COMPANION.md](HOME-COMPANION.md). HOME-SCROLL-JOURNEY replaced the
companion on Home; its modules, styles and prototype stay in the
repository (not loaded by the app) for a future model.

- **No 3D model was supplied**, so the companion is the owner's concept
  picture as an honest static fallback: it travels, mirrors, boops and
  tilts in its own plane, but doesn't turn, move its eyes or gesture. The
  renderer adapter (`ui/js/views/companion/figure.js`) is where a delivered
  GLB would plug in; the exact model requirements are in section 6 there.
- Built as a standalone prototype first (`prototypes/companion/`), then
  integrated: one state model with a fixed priority (motion.js), measured
  places beside each section, paths through the empty bands between
  sections checked against all content (fade otherwise), reversal, fast
  scrolls and jumps settling directly, resize handling, no render loop at
  rest, hand messages as HTML text, Pause, reduced motion, peekaboo.
- Home rebuilt in this order: hero; mode wheel (Normal available, Kiddy in
  development, Pro concept); How it works with real workspace captures;
  language slider (logos, Explain and Run / Explain only, choosing one
  opens the workspace without replacing code); Lessons (`age = 5` through
  the lesson figure renderer); a full footer. Home has its own Light and
  Dark palette, scoped to Home.
- Removed: the HOME-CHARACTER code character, Continue coding, the hero's
  processing note and the Kid/Pro dialog.

## HOME-SCROLL-JOURNEY — Home as a journey through the owner's footage (revised; implemented, awaiting review)

From the owner's briefs and supplied video. Full record:
[HOME-SCROLL-JOURNEY.md](HOME-SCROLL-JOURNEY.md).

- The footage (1280 × 720, 24 fps, 240 frames, 10 s; verified with
  ffprobe) is kept unchanged as the source; Home plays its own 240 frames
  as WebP (2.06 MB, no audio), chosen over video seeking after a prototype
  measured both (`prototypes/scroll-journey/`).
- First version (`8790339`): the footage scrubbed by native scrolling.
  Revision: four stops (spectacles 20, eye 96, strands 130/146/160, brain
  239). A small scroll, key, swipe or button plays the footage to the next
  stop, which holds; one stop per gesture; reversal and further gestures
  retarget from the frame on show (no queue). From a step, a scroll goes
  swiftly to Lessons; up from Lessons returns to Run. After Lessons the
  page scrolls normally to Languages and the footer. All frame numbers
  and rules are in `timeline.js`.
- Modes on the centred eye (Normal above, Kiddy and Pro at its corners,
  Details in the pupil, the description beneath); How it works as three
  steps with arrows under the strands; five real lesson topics around the
  brain with a preview beside it; honest statuses throughout.
- Light matches the footage; Dark is a framed light stage with the light
  palette on it (never inverted), for the owner's judgement. Still pages
  for reduced motion, Skip animation, windows under 64 × 40 rem and failed
  footage. Runs only on Home; released on leaving; Back/Forward return to
  the stop and place.

## HOME-JOURNEY — exact frame timing, component redesign and interactive effects (implemented, awaiting review)

From the owner's five annotated screenshots and frame schedule. Full
record: [HOME-SCROLL-JOURNEY.md](HOME-SCROLL-JOURNEY.md).

- The owner's stop frames, one-based (hero 23, Modes 96, Write 141,
  Understand 151, Run 161, Lessons 240; arrival 1–22), kept in
  `timeline.js` (`STOP_FRAMES`) and converted once to zero-based indices.
- One shared, much larger serif heading (Hero, Modes, How it works;
  Lessons a step smaller); one hero action, Start coding, centred under
  the text.
- Modes: Normal, Kid and Pro as circles orbiting the eye very slowly
  (upright, still under hover and focus); choosing one turns it to the
  top of the eye and opens it into the pupil with its description and a
  real action (only Normal exists; Kid and Pro say so and open the
  current workspace).
- How it works: heading at the upper right; one step at a time in the
  strands' corridor with the same small Python example (write, its parts,
  an example output), Back/Next on frames 141/151/161, Continue to
  Lessons.
- Lessons: the heading and paragraph at the left; the eight real lessons
  and four languages float round the brain, eight at a time, cycling every
  3 s, reacting gently to the pointer; each lesson bubble opens that
  lesson, each language the workspace (existing safeguards).
- Removed: the standalone Languages section, Browse lessons in the hero,
  Skip animation, scroll captions, the pill mode controls, Details, the
  description card, the workspace screenshots, the lesson preview. The
  footer follows Lessons directly. Animation preference: Settings >
  Motion; still page for reduced motion, small windows and failed
  footage.

## HOME-JOURNEY — composition corrections and animation polish (implemented, awaiting review)

From the owner's four annotated screenshots (the hero's was not
attached; it follows the brief's text). Full record:
[HOME-SCROLL-JOURNEY.md, section 5a](HOME-SCROLL-JOURNEY.md#5a-composition-corrections-home-journey-second-revision).
The frame schedule and navigation rules are unchanged.

- Hero: the headline higher, wider and larger, in two deliberate lines;
  a larger caption; Start coding at the text's left edge.
- Modes: the footage and every control on the eye move right
  (`COMPOSITION.eye`: the eye's centre at 0.63 of the stage, its tip
  clear of the section dots), blended in from frame 83 to 95 and out from
  101 to 117 (zero-based) through each view's `shift`; the band this
  opens at the left is filled from the frame's own edge in the renderer.
  The pupil, orbit, circles, selection and pupil details use the same
  coordinates.
- How it works: the card comes in through a slit at its right (a clipped
  presentation area; perspective, a slight curve and a small settle),
  stays put between the steps, and leaves to the left, fading, for
  Lessons; reversals play these backwards; nothing invisible blocks the
  pointer.
- Lessons: grey connectors from each bubble into the brain, following
  it; slots and movement held close to the brain; nine ideas from the
  lessons' own titles join the eight lessons and four languages in the
  cycling pool (each opens its lesson); four decorative symbols, two at a
  time, decoration only.

## HOME-JOURNEY — card timing, layout, bubble boundaries and header lists (implemented, awaiting review)

From the owner's three annotated screenshots. Full record:
[HOME-SCROLL-JOURNEY.md, section 5b](HOME-SCROLL-JOURNEY.md#5b-card-timing-layout-bubble-region-and-header-lists-home-journey-third-revision).
The frame schedule and navigation rules are unchanged.

- How it works: the card is hidden (and inert) until the footage has
  stopped at the step and the journey reports its frame drawn
  (`onHeld`); then it comes in. Reversing or leaving first cancels it.
- How it works: heading and caption at the left, the card at the right
  with its slit at its own right edge, clear of the section dots; step 2
  laid out so the steps are of similar height.
- Lessons: every bubble, and the symbols now in bubbles of their own,
  placed and kept wholly inside the owner's marked region
  (`BRAIN_REGION`), fewer at once when there is no room.
- Header: Modes is a list of Normal, Kid and Pro (opening that mode at
  Home's eye); a new Languages list opens the workspace in a language
  through the existing safe path. Navigation disclosures, usable by
  mouse, touch and keyboard; the journey ignores gestures over them.

## WORKSPACE — signature colour palette and language navigation cleanup (implemented, awaiting review)

From the owner's two annotated screenshots. Layout, panel sizes and type
are unchanged.

- **Palette (Light).** The workspace takes Home's signature warm
  off-white for its page (`#efebe3`, a lighter cousin of Home's
  `#e7e1d7`) under a broad, faint green wash (`--ws-wash`); milky white
  for the panels (`#fdfcf9`) and the editor (`#fefdfa`); an ivory-green
  raised tint (`#eef1e9`); warm neutral dividers (`#ddd7cb`); a warm
  header (`--ws-header`); ivory-to-pale-green panel headings
  (`--ws-head`); a soft green on the selected document and explanation
  tabs (`--ws-tab-active`). These are the shared tokens overridden only
  inside the workspace (`:root[data-theme="light"]
  body[data-current-view="workspace"]` in `tokens.css`), plus the new
  `--ws-*` tokens; Lessons, Help, Settings, Profile and Home keep their
  palettes. Text, code-role, error, selection and focus colours are
  unchanged; primary actions keep the deeper green.
- **Dark.** The same structure on the existing charcoal surfaces: a very
  faint green wash on the page, a charcoal-to-green panel heading, a
  green-tinted selected tab. Nothing turns light. System follows the
  device (boot.js resolves it to Light or Dark).
- **Menus** (every view): milky-ivory surface, warm border, soft green
  hover and current item (`--menu-*`, both themes): the header's Modes
  and Languages lists and the workspace's File and document menus.
- **One language control.** The separate language button at the top
  right (beside Tutorial) and its menu are gone (markup, styles,
  navigation code, the tutorial step now points at Languages). The
  header's Languages list is the one place to choose a language, through
  the established safe path (an empty document takes the language; one
  with code is kept and a new document opens in the chosen language; the
  document limit is respected). The active document's language stays on
  its tab, and is marked in the list (soft green, a tick, and "current
  document" in its accessible name). Changing an existing document's
  language in place is now only offered by the mismatch suggestion
  ("This looks like Python. Switch to Python?").
  In Lessons, choosing a language applies the same rule but keeps the
  reader in Lessons, which then shows that language's lessons (the old
  control did this; without it Lessons could not change language). The
  lesson note, Help's language section and its getting-started step now
  point to Languages; Help also states what each language supports
  (Python, JavaScript and C# explain and run; C++ explains only). The
  tutorial's first step points at Languages.
- **Languages list.** Logo and name only (the Explain + Run / Explain
  only lines are gone); rows 2.5 rem. What each language supports stays
  in the workspace (C++'s "Run unavailable" note, the Run button) and in
  Help; Home's language bubbles still say it.
- Checks: the token contrast tests now also cover the workspace's Light
  surfaces and the menu and tab tokens in both themes; the end-to-end
  language helper uses the Languages list, and the active document's tab
  label replaces the removed button's text in assertions.
- Results: Full suite (29 Oct 2026, before the last fixes): unit 667 (646 passed, 0 failed, 21 skipped: no .NET 10 SDK), native passed, end-to-end 1008 passed, 25 failed, 1 skipped. The failures were tests that relied on the removed control (relabelling a document with code, or switching Lessons' language in place), the old workspace page colour, the tick leaking into the current item's name, and one C# timing test under load. Fixed: Lessons now keeps the reader there when a language is chosen; the in-place tests use the suggestion's own path; colours updated; the tick is decoration only. Afterwards the 12 affected specs in Chromium and Firefox: 452 passed, 0 failed; the C# Thread.Sleep test alone 3 of 3 (no runtime code changed).
- Review screenshots: `C:\Users\uttam\Downloads\ISeeCode-WORKSPACE-palette-review\`.

## R6 — Inline lesson practice (implemented, awaiting review)

Authorised by the owner on 29 October 2026 (the "only after R2 is
approved" condition is met by the recorded R2 review and that
authorisation). Full record: [R6-INLINE-PRACTICE.md](R6-INLINE-PRACTICE.md).
(Replaces the FRONTEND-FINAL-B "bounded lesson mini-editor" item.)

- "Try it here" in every Python, JavaScript and C# lesson's Try it (24
  examples): an editable copy of the lesson's complete program (20 are the
  Try it programs themselves, 4 are companions that only add output),
  Run/Stop, Reset example and Open in workspace, and the real output from
  the application's own runners. C++ lessons keep their program and Try it
  in the editor, with no Run.
- Per-example state in page memory only (a reload starts again; nothing
  stored); a run uses the code as it was when Run was pressed, and later
  edits label the result as from an earlier version.
- One program at a time across the workspace and every example (a run
  coordinator over the single runners): a competing run asks first, and
  OK stops the other through its runner before starting; late messages
  can't reach another owner. Leaving the example, Reset and Open in
  workspace stop its run; opening Lessons never stops a workspace run.
- The figures keep explaining the original program; the copy is labelled
  as separate and gets no explanations. No input is given to examples (none
  needs it).

## R7 — Final desktop integration review (implemented, awaiting final owner review)

Authorised by the owner on 29 October 2026. Full record:
[R7-FINAL-REVIEW.md](R7-FINAL-REVIEW.md).

- Roadmap reconciled: R1–R6 and the B/C items are built; nothing on the
  roadmap is left unbuilt (owner reviews are still outstanding).
- One palette: the warm page, header and wash now on every view but Home.
- High contrast: Settings > Accessibility > Contrast (Follow system,
  Standard, High), in both themes and on every view including Home; text
  and code at least 7:1, borders and focus at least 4.5:1, measured; axe
  clean on every view.
- Settings: the planned grouping already held; Contrast added under
  Accessibility.
- Vector logo and icon traced from the supplied artwork
  (`scripts/trace-logo.mjs`), used in the header, footer and tab icon.
- Owner testing in real browsers, a screen reader, Safari and touch
  devices remains for the owner (listed in the record).

## Where the earlier B and C items went

| Earlier item | Now |
| --- | --- |
| B: 250px lesson navigation, code-first hierarchy, expandable theory | R2 |
| B: static Live badge; accurate token selection in the Meaning panel | R1 (the Live badge became the Live meaning tab; parts are aligned, selectable rows) |
| B: searchable Help in four parts | R3 (seven topics, per the owner's reference) |
| B: bounded lesson mini-editor | R6 |
| C: final typography and colour system | R1 (foundation); R7 (review) |
| C: Settings grouping, font evaluation | R1 (fonts chosen); R7 (Settings) |
| C: high-contrast option | R7 |
| C: final brand assets | R1 (transparent raster variants); R7 (vector originals) |
| C: accessibility and layout regression review | R7 |
