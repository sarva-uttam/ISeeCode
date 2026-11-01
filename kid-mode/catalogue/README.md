# Kiddy teaching catalogue

Status: authored content in preparation; not implemented, recorded, tested with children or owner-approved.
Owner direction: 1 November 2026, Mauritius.
Repository baseline: f99544d11b0197151654f4d2e0ef5f9dd23b2c07.

## Purpose

Teach a child who has never coded. Keep the real workspace. Bwoo teaches and Bloo asks the questions a beginner might be thinking. The child is a participant, not an audience expected to understand by watching.

This catalogue supersedes conflicting editorial directions in the earlier pilot for future content. It does not change the app, restore withdrawn K3, or approve a script. The earlier K2 source remains unchanged until integration reconciles the two.

## Reading order

1. [Teaching voice and lesson contract](TEACHING-CONTRACT.md)
2. [All-language coverage and small-lesson map](COVERAGE.md)
3. [Python P01: full opening script](python/P01-HELLO.md)

## Honest progress

- Inventory: eight existing repository topics × four languages = 32 topic/language combinations mapped.
- Small lessons: progression outlined, not fully scripted.
- Fully authored new script: Python P01 only, ready for editorial review.
- Code verification: P01 checked with native Python; app integration not checked in this content checkpoint.
- Recordings: none. Stable message IDs are future recording keys, not supplied audio.
- Family review, accessibility observation and teaching effectiveness: not established.
- No JavaScript, C# or C++ full dialogue script is claimed complete.
- Existing older pilot scripts are not automatically accepted by this new direction.

## Work sequence

Finish Python one small lesson at a time: draft → check code → read dialogue aloud → check prerequisites → review → revise. Carry unresolved review points forward explicitly. Do not copy the complete Python dialogue into another language and merely replace syntax.

The owner has requested careful continuing catalogue work. No need to ask permission before authoring the next draft. A draft is not approval to integrate or publish it.

## Interface contract

Kiddy desktop workspace has narrow code left and wide Chat right. Conversations and lesson invitations live on the right. Characters appear only while a lesson is active, waist-up on opposite sides of Chat. The supplied Bwoo/Bloo references determine their design.

During conversation Chat is bright and surroundings dim. A feature introduction spotlights the actual tool alongside Chat. During typing, the editor is bright and characters settle. Output discussion points to real output. Pause, completion, exit, errors and navigation cannot leave a stranded dimmer.

No standalone Kiddy Tutorial button: contextual guidance is part of lesson steps, replayable and dismissible. Normal Mode remains unchanged.

## Scope boundaries

Content-only checkpoint. No runtime, CSS, routes, media originals, old generated K2 files, storage or tests are changed. No merge or deployment. All UI actions below are an integration specification, not an assertion that the feature already exists.

Content checks: 2 opening Python examples passed native execution; message IDs are unique; internal document links resolve. No browser or full regression run was needed or performed for this documentation-only checkpoint.
