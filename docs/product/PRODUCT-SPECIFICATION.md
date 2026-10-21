# Product and interface specification

Status: agreed direction with explicitly proposed implementation details.
See [decision register](README.md) for authority and deferred choices.

## 1. Learning promise

ISeeCode helps a beginner answer:

- What does this line mean?
- What is each part called?
- Why is that part needed here?
- How does it connect to surrounding lines?
- What is incomplete or mistaken, and what should I examine next?
- If execution is available, what actually happened when this code ran?

Use simple English while preserving correct terminology. Explain “identifier” in
accessible language instead of replacing it with a technically wrong label.
Never turn a pattern match into a claim that a program is valid or has executed.

## 2. Navigation

The main bar contains exactly these primary labels:

| Item | Purpose |
|---|---|
| Languages | Select C++, Python, JavaScript or C#; show current selection clearly. |
| Lessons | Open structure, terminology and beginner concept lessons for the selected language. |
| Help | Explain how to use the workbench, modes, limitations and storage. |
| Profile | Contain saved work and local learning preferences when implemented. |

Saved work must be reachable inside Profile, not a competing top-level History
button. Existing examples/templates can remain available as secondary actions in
the editor or Lessons; they need no extra primary navigation item. Explain local
storage plainly inside Profile. A profile panel does not imply authentication,
cloud backup or cross-device sync.

## 3. Workspace

On a sufficiently wide display, keep code and learning guidance visible together.
The editor is the writing surface; the learning panel is the explanation surface;
Output is a separate area for execution results. Do not mix runtime errors,
printed output and theoretical explanations into an indistinguishable feed.

Core editor actions are **Explain** and **Run**, plus secondary Clear, examples,
upload and accessible display controls where useful. Run is available only when
the selected language has a verified execution capability. Otherwise show a clear
availability note; do not route real language input to the custom mini-language
and call it execution of that language.

*FRONTEND-FINAL-A (owner-authorised, 19 October 2026):* on desktop widths
(1024px and up) the editor column takes about 65% of the width and the
Meaning/detailed explanation column about 35%, in both live and detailed
modes. Output is a collapsible drawer at the bottom of the editor column,
collapsed on a fresh visit and opened by Run; it is not shown for a language
that can't run yet. One toolbar above the code holds File (Upload, Download,
Clear), Save (names a copy for saved work), Examples, Explain and Run. Code
text size is set in Settings only. See [FRONTEND-PLAN.md](FRONTEND-PLAN.md).

*R1 (owner-reviewed direction, 20 October 2026):* the header is the logo,
Workspace, Lessons and Help, then the language control, Settings and
Profile. The explanation panel has two tabs, Live meaning and Walkthrough;
switching between them never analyses or runs anything, and Explain builds
the walkthrough. *R2:* lessons have a course sidebar with short numbered
names, a breadcrumb and position, and previous/next; single-line examples
put each term directly under its token
([FRONTEND-PLAN.md](FRONTEND-PLAN.md#r2--lesson-shell-and-teaching-figures-reviewed-r3-authorised)).
*R3:* Help has a topic sidebar (Getting started, Explain and Run, Program
input, Explanation labels, Keyboard shortcuts, Saving your work, Language
support), one topic at a time, and a search over the help text that runs
in the page and sends nothing
([FRONTEND-PLAN.md](FRONTEND-PLAN.md#r3--help-centre-reviewed-r4-authorised)).
*R4:* the workspace holds up to 10 independent documents as tabs, each with
its own name, language and code, restored after a reload; uploads and saved
work open in their own document
([FRONTEND-PLAN.md](FRONTEND-PLAN.md#r4--workspace-document-tabs-reviewed-r5-authorised)).
*R5 (refined in R5.1 and R5.2):* the root URL is a homepage introducing
ISeeCode, with Start coding, an explained example, the languages and what
each can do, lessons and saved work and, when there is work here, Continue
coding; it has its own light palette whatever the workspace theme. The
workspace is at `#/workspace`
([FRONTEND-PLAN.md](FRONTEND-PLAN.md#r5--homepage-and-entry-implemented-refined-in-r51-awaiting-review)). See [FRONTEND-PLAN.md](FRONTEND-PLAN.md#r1--visual-foundation-and-global-shell-accepted-by-the-owner).

Detailed study expands the learning panel and gives it more space. On narrow
screens it can become a dedicated reading view with a clear return-to-editor
action. Preserve code, caret and scroll position. Exact layout/breakpoints are
implementation proposals to validate visually; avoid a large set of competing
tabs. Expanded explanation must not discard the editor draft.

## 4. Language context

The selected language is authoritative for teaching and diagnostics. Automatic
detection is advisory. If pasted/uploaded code looks different, present a small
message such as “This looks like Python. Switch to Python?” with an explicit
choice. Do not replace code or silently switch palettes/catalogues.

Changing language preserves the draft, clears obsolete analysis, and analyzes it
under the new context. Warn that the syntax may belong to another language when
appropriate. A switch does not translate code. Unknown or mixed snippets should
receive honest, limited guidance, not a confident guess from another catalogue.

Source revision and selected language must travel together through typing,
upload, examples, draft restoration and saved-work loading. Pending analysis from
an older revision/language must never overwrite the current view.

## 5. Two explanation levels

### Level 1: quick live meaning

As the pupil writes, show a short explanation of the current logical construct,
normally associated with the caret's line. Clicking an earlier line brings its
meaning into focus. Keep the first reading to one or two short sentences.

For `int age = 45;`, a suitable C++ live explanation is:

> Creates a whole-number variable called `age`, starting at `45`.

For partial `int age =`, say that the declaration is still being written and a
starting value is needed. Distinguish incomplete input from a confirmed error;
avoid flashing a full error wall on every keystroke. If several source lines form
one construct, explain their relationship rather than inventing a standalone
meaning for each fragment.

### Level 2: expanded explanation

Pressing **Explain** deliberately builds a more complete walkthrough of the
current source. It is not a synonym for refreshing the short preview.

The expanded view contains:

1. A short overall description, limited to what analysis can support.
2. A source-ordered walkthrough with the current line/block easy to locate.
3. A component breakdown with correct names, matching highlights and roles.
4. The purpose of the construct and its links to surrounding code.
5. Relevant theory with a small example and common beginner mistakes.
6. Any uncertainty, unsupported constructs or incomplete regions.

Use progressive disclosure for longer theory. Do not repeat a large generic
paragraph under every punctuation mark. Include comments, blank lines and closing
delimiters appropriately: a blank line can aid readability; a closing delimiter
should identify the block it closes when known.

Expanded explanations refer to a source/language snapshot. After an edit in the
same language, show “Code changed — explain again” or equivalent and stop
presenting old detail as current. After a language change, remove the previous
walkthrough and return to live guidance in the new language (decision D17). Leave the live preview useful. Handle empty
code gracefully without manufacturing a lesson.

## 6. Matching colour and meaning

Each language has a calm accent identity. Within that identity, distinguish
semantic roles: type, keyword, identifier, operator, literal, delimiter and comment.
These categories describe roles; a token may belong to more than one taxonomy.
For example, C++ `int` is a keyword whose role here specifies a type.

Code tokens and references to the same tokens in explanations share visual
treatment. A pupil selecting `age` should see its matching explanation emphasized.
Do not assign random colours to every occurrence. Repeated occurrences with the
same role should stay consistent; changed roles must be context-aware.

Proposed language accents: slate blue (C++), warm gold (Python), soft amber
(JavaScript), muted violet (C#). Python and JavaScript accents need enough visual
separation. These are colour families, not approved hex values. Validate ordinary
text contrast and selected/disabled states before fixing tokens.

Always pair colour with text labels, focus/selection treatments and meaningful
markup. Colour must not be required to identify a component. Avoid excessive
colour in ordinary prose; highlight the exact code reference rather than every
word in the sentence. Theme styling must not change language semantics.

## 7. First-use experience

Offer a language choice and a small starter lesson. A pupil can start typing
without completing a long onboarding sequence. Lessons, examples and editor
explanations must use the same terminology. Make it obvious whether an example is
explainable, executable, incomplete for practice or unsupported.

Use meaningful action labels, keyboard navigation and readable focus states.
Dialogs restore focus on close. Component lessons need a linear text equivalent
for screen readers; arrows and colour alone are insufficient.

## 8. Trust rules

- “This code means…” is static teaching; “This printed…” requires actual execution.
- Do not predict output confidently when analysis cannot establish it.
- Unsupported syntax is a coverage boundary, not proof of invalid code.
- Do not use one language's syntax rules to reject another language's input.
- A matching line rule is not proof that the entire program compiles.
- Local saves are local; unavailable execution is unavailable.
