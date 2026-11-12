# Engineering audit and verification record

This file has two parts:

1. **Initial audit** (12 November 2026): what was found before the first CI run.
   It is kept unchanged as a snapshot.
2. **Subsequent verification** (12 November 2026): local test runs, CI runs,
   the deliberate-failure experiment and a branch-protection inspection.

Neither part is a complete security assessment, browser walkthrough or release
verification.

## Part 1: Initial audit

Inspected 12 November 2026. This is a focused source and workflow review,
not a complete security assessment or browser walkthrough.

### Confirmed findings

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

### Verification limits at the time of the initial audit

These statements describe the environment used for the initial audit. They
are superseded by Part 2 where noted.

- The native build script used its direct g++ fallback because CMake was absent.
  `bash scripts/test-native.sh` passed all registered native tests (exit 0), with
  existing unused-variable/function/parameter warnings. The CMake path was left
  for the proposed Linux CI job to verify. *(Now verified in CI; see Part 2.)*
- The proposed workflow passed local YAML parsing and basic job/permission checks.
- The full source checkout, vendored browser runtimes and browser dependencies
  were not available in that environment. Local unit and browser checks were not
  run there. *(Now run on the owner's WSL checkout; see Part 2.)*

## Part 2: Subsequent verification

### Source revisions: local and CI differ

The local runs and the CI runs did **not** test the same source revision.

| Where | Revision tested |
| --- | --- |
| Local (owner's WSL checkout) | `f8910a99a9d35830a466a7fe342809e7d676cef7` on feature/beginner-companion-v1 |
| CI (PR #2 and the experiment) | `cf25bbc…` and its two experiment descendants, built on feature/beginner-companion-v1 at `cb4157783bd1ff08b7260c42c4b66e21ade5ec9e` |

Between `f8910a9` and `cb41577` there are two Kiddy catalogue commits:

- `8a5e9f365fc464f2f94bb4fe5c686ee4a5365570` docs(kiddy): author complete four-language first-course package
- `cb4157783bd1ff08b7260c42c4b66e21ade5ec9e` docs(kiddy): let Bwoo ask the first question in every lesson

These commits change 115 files, all under `kid-mode/catalogue/` (114 under
`kid-mode/catalogue/course-v1/`, plus `kid-mode/catalogue/README.md`). The
local results below therefore do not directly cover those two commits. The
local and CI environments also differ (operating system release, toolchain
versions and native build path), so they are not identical environments.

### Local results at f8910a9

Environment: Ubuntu 26.04.1 LTS on WSL2; Node.js v24.20.0 and npm 12.0.2
(nvm, Linux paths); Python 3.14.4; .NET SDK 10.0.115 with runtime 10.0.15
(Ubuntu's `dotnet-sdk-10.0` package); g++ 15.2.0; no CMake; Playwright 1.64.1
with Chromium build 1248 and Firefox build 1555.

| Command | Result |
| --- | --- |
| `npm run test:unit` | 742 tests: 742 passed, 0 failed, **0 skipped**. The 22 C# reference checks that need the .NET 10 SDK ran and passed. |
| `npm run test:native` | 63 native tests passed (`ALL TESTS PASSED`) using the script's **g++ fallback**, because CMake is not installed. Three existing compiler warnings: unused `had_old` (src/runtime/evaluator.cpp), unused parameter `frame` (src/trace/trace.cpp), unused `read_all_or_throw` (Tests/conformance_tests.cpp). |
| `npx --no-install playwright test Tests/e2e/explain.spec.mjs Tests/e2e/documents.spec.mjs Tests/e2e/navigation-language.spec.mjs --project=chromium --project=firefox` | 68 passed (34 Chromium, 34 Firefox), 0 failed, 0 skipped, 0 flaky. |

Before the .NET SDK was installed, the same unit command reported 720 passed and
22 skipped ("no .NET 10 SDK found"). Those skips were not counted as passes.

The full browser suite (`npm run test:e2e`) was **not** run.

### CI verification

CI ran on GitHub's `ubuntu-24.04` runner with Node.js 24, Python 3.14 and the
.NET SDK from `actions/setup-dotnet` (`10.0.x`).

| Run | Event | Commit | Conclusion |
| --- | --- | --- | --- |
| [43108703812](https://github.com/sarva-uttam/ISeeCode/actions/runs/43108703812) | push | `cf25bbcf7b38cc9991704a6f77efad87f597d138` | success |
| [43108715256](https://github.com/sarva-uttam/ISeeCode/actions/runs/43108715256) | pull_request (PR #2) | `cf25bbcf7b38cc9991704a6f77efad87f597d138` | success |

- **Unit and reference tests:** 742 passed, 0 failed, 0 skipped (run 43108715256).
- **Native interpreter tests:** ran through the **CMake/ctest path**, not the g++
  fallback (log: `Test project …/build/native/Tests`, `100% tests passed, 0 tests
  failed out of 1`). ctest registers the native suite as one test, so the CI log
  does not list the 63 individual native tests.
- **Chromium smoke tests:** passed. CI runs these specs in Chromium only.
- **Engineering gate:** passed.

### Deliberate-failure experiment

Goal: show that CI reports a failing unit test and recovers when it is removed.
Branch `ci/prove-failure-detection` was created from PR #2's head (`cf25bbc`), so
it included the unmerged CI proposal. Draft PR #3 targeted
feature/beginner-companion-v1 and was closed without merging. The branch is kept
for review.

| Step | Commit | Run | Result |
| --- | --- | --- | --- |
| Add `Tests/unit/ci-deliberate-failure.test.mjs` (asserts `1 + 1 === 3`) | `2eb6ddfad6e5a9585c7331c005a061ac7b1c9842` | [43195218820](https://github.com/sarva-uttam/ISeeCode/actions/runs/43195218820) | **failure** |
| Remove that file (tree identical to `cf25bbc`) | `b77513ade044b669bebb0d60b73d559f4dc49f2e` | [43195574955](https://github.com/sarva-uttam/ISeeCode/actions/runs/43195574955) | **success** |

Red run evidence:

- Unit and reference tests failed: 743 tests, 742 passed, 1 failed. The only
  failure was the deliberate assertion (`actual: 2, expected: 3`).
- Engineering gate failed with `UNIT_RESULT: failure`, `NATIVE_RESULT: success`,
  `BROWSER_RESULT: success`.
- Native and Chromium smoke jobs passed.

Green run evidence: all four jobs passed; unit reported 742 passed, 0 skipped.

Limits: only a unit-test failure was exercised. Native and browser failures were
not deliberately triggered. This experiment shows **detection**, not merge blocking.

### Branch-protection inspection

Inspected through the GitHub REST API with an administrator token for this
private, user-owned repository.

| Request | Result |
| --- | --- |
| `GET /repos/sarva-uttam/ISeeCode/rulesets` | HTTP 403 |
| `GET /repos/sarva-uttam/ISeeCode/rules/branches/main` | HTTP 403 |
| `GET /repos/sarva-uttam/ISeeCode/rules/branches/feature/beginner-companion-v1` | HTTP 403 |
| `GET /repos/sarva-uttam/ISeeCode/branches/main/protection` | HTTP 403 |
| `GET /repos/sarva-uttam/ISeeCode/branches/feature/beginner-companion-v1/protection` | HTTP 403 |
| `GET /repos/sarva-uttam/ISeeCode/branches/main` | `"protected": false` |
| `GET /repos/sarva-uttam/ISeeCode/branches/feature/beginner-companion-v1` | `"protected": false` |

Each 403 response carried GitHub's message: "Upgrade to GitHub Pro or make this
repository public to enable this feature." This is GitHub's reported reason; the
account plan itself was not retrieved (the token used lacks the scope that
returns it).

Conclusion: rulesets and branch protection **could not be inspected**, and both
branches report **`protected: false`**. Pull requests and the Engineering gate are
therefore not required by the server. The current manual merge policy is in
WORKFLOW.md.

## Remaining work

1. Decide how to obtain server-side enforcement (see WORKFLOW.md), configure a
   required Engineering gate check, and verify that a failing pull request is
   actually blocked.
2. Reconcile README setup, current capabilities and verified demo links.
3. Establish staging, gated deployment, live smoke verification and rollback.
4. Run full release verification (complete browser suite, accessibility and
   other release checks) before any production release.
5. Add workload-based performance checks, monitoring and recovery exercises as needed.
