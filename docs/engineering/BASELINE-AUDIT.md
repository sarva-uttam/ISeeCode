# Initial engineering audit

Inspected 12 November 2026. This is a focused source and workflow review,
not a complete security assessment or browser walkthrough.

## Confirmed findings

| Finding | Evidence | Next action |
| --- | --- | --- |
| Main and active development have diverged substantially. | Main 7a47c37 versus feature/beginner-companion-v1 cb41577; package scripts and test directories differ. | Base engineering work on the feature branch; review integration separately. |
| Main's CMake directory spelling is wrong on case-sensitive systems. | add_subdirectory(tests) versus tracked Tests/. | Already corrected in the feature branch; do not duplicate its fix. |
| Main has no npm scripts and an empty Playwright config. | Main package.json and playwright.config.js. | Feature branch already provides scripts and playwright.config.mjs. |
| Feature branch has automated test entry points but no verification workflow. | package.json defines unit/native/e2e; only Jekyll workflow is tracked. | Add initial CI using these entry points. |
| Latest observed deployment failed before building. | Actions run 38850053428; Setup Pages failed, Jekyll build and deploy skipped. | Diagnose Pages/hosting configuration before choosing a deployment fix. |
| Existing deployment is independent of test results. | jekyll-gh-pages.yml runs on main pushes and has no test dependency. | Gate the eventual deployment on verification of the same revision. |
| README contains historical links and contradictory capability descriptions. | README points to sarvauttam/visual-interpreter and combines teaching-runtime text with newer runtime notes. | Reconcile documentation against tested capabilities in a focused follow-up. |

Existing open PR #1 changes the how-it-works cards. It is outside this CI change.

## Verification limits

Native source and tests were fetched at the exact feature SHA for local execution.
The native build script uses its direct g++ fallback in this environment because
CMake is absent. The local command bash scripts/test-native.sh passed all registered native tests
(exit 0). The compiler reported existing unused-variable/function/parameter
warnings. The CMake path must be verified by the proposed Linux CI job.
The proposed workflow also passed local YAML parsing and basic job/permission checks.

The full source checkout, vendored browser runtimes and browser dependencies are
not available locally through the unauthenticated git transport. Local unit and
browser checks have not been run. GitHub Actions results must be reviewed before
marking this proposal ready. Test counts and previously reported results are not
assumed to apply to this revision.

## Priorities after the initial CI run

1. Resolve any CI failures and prove the gate rejects a deliberate failing assertion.
2. Configure applicable required checks and confirm they block a failing change.
3. Document and verify a clean setup on the owner's actual Windows/WSL environment.
4. Reconcile README setup, current capabilities and verified demo links.
5. Establish staging, gated deployment, live smoke verification and rollback.
6. Add workload-based performance checks, monitoring and recovery exercises as needed.
