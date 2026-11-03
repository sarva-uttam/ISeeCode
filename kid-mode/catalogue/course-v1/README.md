# Kiddy Mode — complete four-language authoring package, revision 1

Written 4 November 2026 (Mauritius). **First complete content draft for editorial review. Not owner-approved, recorded, integrated or family-tested.**

This package follows the owner's chapter → micro-lesson → small sub-section structure. It replaces the earlier 27-lesson outline as the current full-course authoring proposal. It does not replace the running Python pilot's content automatically.

## What is here

- 46 complete chapter records: ten core chapters in each of four languages, plus six language-specific extension chapters.
- 230 micro-lessons, five per chapter, each with three presentation sub-sections.
- Bwoo/Bloo scripts, exact example source, expected results, permitted task variations, help/recovery, word cards, recording IDs, teacher notes and lifecycle requirements.
- Exact recording inventories per language. All recordings are pending; captions are the available authored medium.
- A metaphor register and pairing rule, common error wording and an integration handoff.
- Native teacher-execution evidence and explicit verification gaps.

All scripts are written, including gated extensions. “Complete draft” describes authorship, not teaching effectiveness or readiness to ship. Repeated format is intentional; topic questions, examples and tasks differ. Language-specific syntax needs its own extra explanation beats rather than being hidden behind an analogy.

## Start here

1. [Teacher guide](TEACHER-GUIDE.md)
2. [Metaphor register](METAPHOR-REGISTER.md)
3. [Error and feedback rules](ERRORS-AND-FEEDBACK.md)
4. [Integration handoff](INTEGRATION-HANDOFF.md)
5. [Review checklist](REVIEW-CHECKLIST.md)

## Language books

- [python book and chapter index](python/README.md): 11 chapters / 55 micro-lessons; [recording inventory](python/RECORDINGS.csv).
- [javascript book and chapter index](javascript/README.md): 12 chapters / 60 micro-lessons; [recording inventory](javascript/RECORDINGS.csv).
- [csharp book and chapter index](csharp/README.md): 12 chapters / 60 micro-lessons; [recording inventory](csharp/RECORDINGS.csv).
- [cpp book and chapter index](cpp/README.md): 11 chapters / 55 micro-lessons; [recording inventory](cpp/RECORDINGS.csv).

## Source of truth

[tools/build_catalogue.py](tools/build_catalogue.py) contains the authored seed material and language-specific source construction. Chapter JSON, readable Markdown and recording lists are generated views. Change seed text intentionally, increment the editorial revision and regenerate all views together. Do not hand-edit one recording list independently. The builder also emits an aggregate authoring-source.json locally for validation; this redundant aggregate is not tracked in the repository.

Authoring schema: `iseecode.kiddy-authoring/1`. This is **not** the running app's lesson schema. No app imports this package. Integration must adapt a reviewed chapter through existing production APIs.

To reproduce in a separate scratch/output directory, run the included tools in order:

```sh
python tools/build_catalogue.py
python tools/verify_catalogue.py
python tools/build_support.py
```

These scripts write a separate `package/` directory next to themselves. They do not overwrite app code. Verification expects Python, Node and g++ installed. C# execution is explicitly unverified without a .NET compiler. A missing verification tool must be reported, never treated as a pass.

## What this does not add

No app runtime change; no catalogue entry unlocked; no new voice; no TTS integration; no social sharing; no account; no stored reward collection; no new analytics; no merge or deployment. The idle garden remains a separate presentation feature.

## Verification limits

Read [VERIFICATION.json](VERIFICATION.json) for per-source hashes and captured stdout. Native Python and Node are teacher checks, not substitutes for Pyodide and QuickJS browser checks. Native C++ evidence does not create C++ browser execution. C# requires .NET verification. The JavaScript event chapter requires an external DOM lab and remains blocked in the present runner.

The current app's normal explanation catalogues may not recognise every extension construct. Integration must show an honest fallback, never label unrecognised code as a child's mistake. No family trial or screen-reader observation has been done.
