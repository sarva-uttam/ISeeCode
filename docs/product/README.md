# ISeeCode: beginner learning companion

Owner discussion recorded: 16 October 2026 (Mauritius).
Baseline source reviewed: `6558151ddfb7187aa0c48fdfa205dae575756201` on `main`.

## Purpose and authority

This package records the direction agreed with the owner and turns it into a
detailed handoff for Claude and other reviewers. It is a product specification,
not a claim that these capabilities already work. The owner authorized committing
and pushing these documents; application implementation and deployment are outside
this documentation change.

The first audience is pupils and students learning code **from zero**. Teach the
meaning of their code, its structure, and the correct names of its parts. Separate
learning paths for different audiences are deferred to a future improvement.

## Read order

1. [Product and interface specification](PRODUCT-SPECIFICATION.md)
2. [Language teaching catalogue](LANGUAGE-CATALOGUE.md)
3. [Structure and terminology lessons](STRUCTURE-LESSONS.md)
4. [Execution and implementation handoff](CLAUDE-HANDOFF.md)
5. [Acceptance checklist](ACCEPTANCE-CRITERIA.md)
6. [Implementation status](IMPLEMENTATION-STATUS.md): what is built on the feature branch so far
7. [Desktop release plan](DESKTOP-RELEASE-PLAN.md): desktop scope, blockers and next checkpoints (Stage 8A)

## Decision register

| ID | Status | Decision |
|---|---|---|
| D01 | Owner confirmed | Focus first on learning from zero; defer separate learning paths. |
| D02 | Owner confirmed | C++, Python, JavaScript and C# each have a separate teaching catalogue. |
| D03 | Owner confirmed | Explanations must not leak between language contexts. |
| D04 | Owner confirmed | Each language has a subtle visual accent palette. |
| D05 | Owner confirmed | Colour/tone distinguishes components in code and explanations. |
| D06 | Owner confirmed | Lessons explicitly teach structure and terminology using arrows, short labels and theory. |
| D07 | Owner confirmed | Main navigation: Languages, Lessons, Help, Profile; saved work inside Profile. |
| D08 | Owner confirmed | Two explanation levels: short live meaning while typing, expanded detail on Explain. Applies to all four languages. |
| D09 | Owner confirmed | Explain and Run have different purposes; real execution needs a reliable implementation. |
| D10 | Owner confirmed | Concrete specifications are committed to GitHub so Claude can build from them. |
| D11 | Accepted direction | Explain actual language syntax; “teaching catalogue” does not mean invent four new programming languages. |
| D12 | Accepted direction | Select the language explicitly; detection suggests a switch without silently changing the lesson. |
| D13 | Accepted direction | Retain a focused live explanation and expand into detailed study on demand. |
| D14 | Accepted direction | Mark detailed explanations stale after edits; refresh against the current code. |
| D15 | Proposed implementation detail | Initial accents: C++ slate blue, Python warm gold, JavaScript soft amber, C# muted violet. Exact tokens need contrast and differentiation checks. |
| D16 | Proposed implementation detail | Stable catalogue IDs, source ranges, versioned explanation snapshots and centralized capability metadata, as detailed below. |
| D17 | Owner confirmed (17 Oct 2026) | Explanation freshness: editing within the same language marks the detailed explanation stale; changing language removes the previous walkthrough and returns to live guidance in the new language. |

“Accepted direction” records the preceding proposal followed by the owner's
“Absolutely correct”; exact engineering mechanics remain recommendations. No
specific compiler, parser, execution provider, framework, account system, AI model
or hosting service has been selected.

## Kid Mode: subsequent owner decision

The owner subsequently added a parent-supported mode for ages 5–6. See the
[Kid Mode specification](../../kid-mode/README.md), which records teaching,
localization, payments, feedback and pixel-animation requirements. This is a
planned second phase after the main system improvements, not implemented
functionality. It supersedes the earlier broad deferral of all age-specific
experiences; other audience-specific paths remain deferred.

## What is intentionally deferred

- Separate school/university/self-learner paths.
- Accounts, cloud synchronization, subscriptions and learning analytics.
- Optional AI tutoring, quizzes and adaptive lesson generation.
- A complete visual debugger and execution timeline.
- Exact accent values, execution infrastructure and full language-version coverage.

These can be discussed later. Their absence must not prevent a truthful,
well-tested beginner explanation experience.
