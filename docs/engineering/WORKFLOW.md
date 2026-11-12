# Engineering workflow

## Purpose

Use ISeeCode to practise delivering small changes with reproducible evidence.
A passing pipeline is evidence about the checks it runs, not certification that
the whole product is correct, secure or ready for release.

## Baseline and branch choice

This first CI change starts from feature/beginner-companion-v1 at
cb4157783bd1ff08b7260c42c4b66e21ade5ec9e. Main was at
7a47c37614e7740f14864f677ca1259689712ac7 when inspected on 12 November 2026.
The feature branch already contains substantially newer implementation and tests.
Review this change against that feature branch before planning its eventual
integration into main. Keep the existing cards pull request separate.

## Local prerequisites

- Node.js 24 and npm.
- A C++20 compiler. CMake 3.20+ is recommended; the native script has a g++ fallback.
- Bash (on Windows, use a configured WSL environment or another working Bash toolchain).
- Python 3.14 and the .NET 10 SDK for native reference comparisons.
- Playwright browser binaries and their system dependencies for browser checks.

Do not claim reference tests ran if the test output reports missing runtimes.
The existing reference tests can skip when Python or .NET is absent.

A WSL setup on Ubuntu 26.04 has been verified; versions and results are recorded
in [BASELINE-AUDIT.md](BASELINE-AUDIT.md), Part 2. On that release, .NET 10 comes
from Ubuntu's built-in feed (`sudo apt-get install -y dotnet-sdk-10.0`), and
the Playwright browsers must match the locally installed Playwright version
(`npx --no-install playwright install chromium firefox`).

From the repository root:

~~~sh
npm ci
npm run test:unit
npm run test:native
npx playwright install chromium firefox
npm run test:e2e
~~~

On Linux, Playwright may also need system libraries:
~~~sh
npx playwright install --with-deps chromium firefox
~~~

The Playwright configuration starts the local server automatically. For manual
review, run npm run serve and open the address printed by the server.
Node dependency installation uses the checked-in lockfile. Never commit secrets.

## One change from request to release

1. State the problem and acceptance criteria with a concrete example.
2. Inspect current source and product specifications; distinguish implemented
   behaviour from planned behaviour.
3. Create a focused branch from the agreed current baseline.
4. Implement the smallest useful change. Add tests for meaningful behaviour or
   reproduced defects rather than mirroring implementation details.
5. Run relevant local checks. Record failures, skips and environmental limitations.
6. Open a pull request with a clear diff, evidence, risks and recovery procedure.
7. Review the code and CI results. A model's claim of success is not a test result.
8. Merge only when the applicable checks and review are complete.
9. Release through an explicitly verified deployment path. Record the source SHA,
   verify the live critical journeys and retain the previous working release.
10. Observe failures and feedback; turn concrete problems into the next small change.

## What this CI verifies

Engineering checks runs on pull requests targeting main or
feature/beginner-companion-v1, on pushes to the initial CI branch, and manually.

| Job | Scope |
| --- | --- |
| Unit and reference tests | Existing Node tests, including available Python/.NET reference comparisons; CI installs both SDKs. |
| Native interpreter tests | Existing native build and test script on Linux with CMake (ctest reports the suite as one test). Local machines without CMake use the script's g++ fallback instead. |
| Chromium smoke tests | Existing explanation, document persistence and language navigation specs. |
| Engineering gate | Fails unless all three verification jobs succeed. |

Failure traces are retained for seven days. CI has read-only repository
permissions, bounded execution times and no deployment steps or secrets.

The smoke job does not cover all runtime, accessibility, mobile, Firefox or
performance behaviour. Run the full relevant browser suite before a release.
Performance targets require a defined workload and device/network baseline.

## Proving the gate detects failures

Done on 12 November 2026. A disposable branch added an assertion that must fail;
the unit job and the Engineering gate failed, and both passed again once the
assertion was removed. Commits, run links and log evidence are in
[BASELINE-AUDIT.md](BASELINE-AUDIT.md), Part 2. Only a unit-test failure was
exercised. Repeat the experiment after any significant change to the workflow.

## Merge policy (manual, not server-enforced)

Current policy for main and feature/beginner-companion-v1:

1. Every change reaches these branches through a pull request.
2. Merge only when the **Engineering gate** check on that pull request has passed
   for its latest commit.
3. Do not merge a pull request whose gate is failing, pending or missing.

**This policy is not enforced by GitHub.** Both branches report
`protected: false`, and GitHub returned HTTP 403 for the rulesets and
branch-protection endpoints with the message "Upgrade to GitHub Pro or make this
repository public to enable this feature." Until enforcement is available, a
failed check does not prevent anyone with write access from pushing directly or
merging. Following the policy is the owner's responsibility.

To enforce it later (after a plan change or other decision by the owner), the
smallest suitable rule set for a solo developer is:

- require a pull request before merging, with 0 required approvals;
- require the `Engineering gate` status check;
- block force pushes and branch deletion;
- leave the bypass list empty.

Do not claim enforcement until a deliberately failing pull request has been
verified to be blocked from merging.

## Deployment, rollback and release verification: still unfinished

None of the following has been done. The inherited Jekyll Pages workflow is
separate from these checks and currently does not depend on them. Its latest
observed run failed at Setup Pages before the Jekyll build. The exact
account/Pages configuration cause has not been established.

Before a production merge:
- Confirm the actual host and deployed branch/source SHA.
- Establish the correct deployable static assets and any runtime headers needed.
- Link deployment to successful verification of the same source revision.
- Verify a staging deployment and critical journeys.
- Define and practise rollback: restore the previous working version.
- Run full release verification: the complete browser suite in Chromium and
  Firefox (`npm run test:e2e`), not only the CI smoke specs, plus the relevant
  accessibility and runtime checks.
- Define useful monitoring and ownership for failures.

Do not treat this CI pull request as deployment approval or a complete CD pipeline.

## Working with AI

The owner defines goals and owns release decisions. ChatGPT helps with planning,
explanations and evidence review. Claude Code can implement and run checks.
DeepSeek can provide an independent critique when useful. Keep requirements,
decisions and results in the repository so each tool has the same starting point.
Report exact commands and outcomes; label assumptions and unverified claims.
