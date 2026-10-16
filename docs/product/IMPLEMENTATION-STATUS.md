# Implementation status

Branch `feature/beginner-companion-v1`, not merged or deployed. Updated
17 October 2026. This records what is built and tested. It does not mark
acceptance criteria complete; see [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md),
whose boxes are deliberately left for owner review.

| Checkpoint | Commit | Summary |
|---|---|---|
| Catalogues, workspace, runtime fixes | `c5855ef`, `9d11f11`, `36870c4` | Language-owned catalogues for C++, Python, JavaScript and C#; live and detailed explanations; lessons; Profile; teaching-interpreter fixes (not loaded by the app). |
| Stage 1 | `cc7d947` | Explanation stability; selected language owns explanations and diagnostics; Run truthfully unavailable. |
| Stage 2A | `d287137` | Viewport-fitting workspace; graphite visual system; Settings entry point. |
| Stage 2B | `4eb547a` | Working Settings: theme, editor display, indentation, word wrap, motion, reset. |
| Stage 2C | this checkpoint | About, Privacy (draft) and Terms (draft); footer links; URL routing for every page view. |

## Known not done

- Real execution in any language (Run is unavailable). See the untracked
  draft `docs/architecture/ADR-0001-execution.md`.
- Catalogue coverage is starter-level. Help lists exactly what each language covers.
- Privacy and Terms are drafts. Legal review has not been done, and operator,
  contact, jurisdiction, hosting and licence details are missing
  ([policy review record](../policy/POLICY-REVIEW.md)).
- Kid Mode is planning only.
- Verified only in Chromium on Linux. Real browser zoom, Firefox, Safari and
  real mobile devices are not verified.
- No deployment has been verified.
