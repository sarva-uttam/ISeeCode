# Claude package: real user accounts, profiles and learning continuity

Recorded 22 October 2026 at the owner's request for later development. This is a planning package, not implementation approval, provider selection, production release approval or a promise of availability. Owner-authorised work here is documentation only. Inspect current code and repository instructions before implementation. Work one bounded checkpoint at a time.

Related: [future settings and localisation package](CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md), [frontend plan](FRONTEND-PLAN.md), [local data](LOCAL-DATA.md), [execution](EXECUTION.md), [desktop release plan](DESKTOP-RELEASE-PLAN.md).

## 1. Product goal and current boundary
ISeeCode helps beginners understand real C++, Python, JavaScript and C#. Current Profile manages browser-local saved work; it is not a user identity or authentication system. JavaScript, Python and C# execute locally in browser sandboxes; C++ execution has a separate unresolved distribution/engineering decision. Verify all current capabilities before changing them.

A real account should let learners access explicitly saved snippets across devices, continue learning and control their data. Keep anonymous use useful. Authentication and cloud storage must not require moving source analysis or execution to a server.

## 2. Proposed defaults awaiting P0 confirmation
These are recommendations from the design discussion, not independently approved infrastructure decisions:
- Optional accounts; editor, explanations, lessons, local drafts and downloads available to guests.
- Established managed email/password authentication with verified email and recovery; no home-grown password storage.
- Private profiles by default; optional display name and initials/colour avatar.
- Explicit named cloud saves for v1; no silent per-keystroke upload.
- Open tabs and automatic restoration remain local.
- Program input, output and runtime state are not uploaded or persisted as part of cloud snippets.
- Browser-local execution remains independent of sign-in.
- No public profiles, followers, messaging, galleries, rankings, payments or child registration in the initial account release.
- No chosen vendor yet. Assess hosting, cost, data location, export, SDK/CSP fit, email delivery and maintenance using current official documentation before recommending one.

## 3. Guest and account capabilities
| Capability | Guest | Signed in |
|---|---|---|
| Editor / Explain / supported Run | Available | Available |
| Lessons and source download | Available | Available |
| Local tab restoration and named saved work | Available | Available |
| Cross-device saved snippets | Manual source transfer | Explicit cloud saves |
| Learning progress | Local if implemented | Synced if implemented |
| Preferences | This browser | Only approved preference subset |
| Export / deletion | Existing local-data controls | Account-data lifecycle |

An account is not a subscription. Normal/Kid/Pro modes are separate capabilities. Do not create a frontend-only entitlement gate or present planned modes as available.

## 4. User-facing information architecture
Profile/My learning should contain:
- Overview: useful recent work and lesson continuation; no fabricated statistics or empty dashboard clutter.
- Saved work: search, title, programming language, actual last-saved timestamp, open/rename/delete.
- Learning progress: explicit practised/marked-complete states; never imply mastery from viewing.
- Preferences: learning preferences and access to existing Settings, not duplicate competing settings systems.
- Account: email/sign-in methods, recovery/security, export, deletion and sign-out.

Header: guest Sign in only once it really works; signed-in initials/avatar menu with Profile and Sign out. Display name optional, legal name not required. Defer uploaded avatars and associated file storage/moderation requirements.

## 5. Authentication journeys
Implement real signup, email verification/resend, sign-in, forgot-password, reset, password change, verified email change, expired/invalid links and sign-out. Preserve local source across these flows and redirects. Choose production callback allowlists and project-subpath routing deliberately. Clear, non-enumerating messages and abuse/rate-limit protections. Do not log credentials, tokens, source or input in diagnostics. Session handling must follow the selected provider's supported secure model. Sensitive actions need reauthentication appropriate to provider capabilities. Keep authentication tokens inaccessible to learner runtimes through existing sandbox boundaries.

Social sign-in is later scope. Owner's public contact profiles are not user-authentication configuration or legal operator confirmation.

## 6. Cloud-saving contract
User copy should distinguish: code runs locally; snippets explicitly saved to the account are uploaded and stored. Revise existing no-upload statements before shipping cloud saving.

V1:
- Save to account clearly selects the destination.
- Local saved work remains usable and distinct.
- Editing does not silently upload.
- Remote success shown only after acknowledgement.
- Input, output, run history and traces excluded.
- Failed/expired/offline saves keep recoverable local edits.
- Download remains independent source export, not a full account backup.

Define file-size/count limits and ownership rules before implementation; do not invent limits in UI before enforcing them.

## 7. Minimal data model
| Record | Fields / constraints |
|---|---|
| Auth identity | Provider-owned stable user ID; credentials owned by auth service, not profile table |
| Profile | User ID, optional display name, avatar colour, creation/update timestamps |
| Snippet | Stable ID, owner ID, title, programming language, exact source, revision, timestamps |
| Lesson progress | Owner ID, stable lesson ID, programming language, explicit state, lesson content version |
| Synced preferences | Owner ID, allowlisted values, schema version; distinguish device-only preferences |
| Pending sync operation | Stable operation ID, account partition, target ID, expected revision, operation state |

Authentication owns identity. Backend assigns/enforces ownership; never trust client owner IDs. Email is not the ownership key. Source is stored/rendered as text. Validate names, source sizes, language identifiers and preference values on backend as well as UI. Store no password in application tables.

## 8. Ownership and security acceptance
Enforce authorization on every backend read/write, not merely hiding buttons. Account A cannot read/change/delete account B records using guessed IDs, altered queries, direct endpoints, realtime subscriptions or storage paths. Test with two real test identities. Guest access has no implicit access to account records. Browser code contains no admin credentials. Bind caches and queued operations to the authenticated account. Check isolation after sign-out/account change and prevent late requests from updating the wrong user's interface. Preserve existing runtime isolation, output limits and message validation. Use least privileges and a documented dependency/update process. Project tests are not an independent security audit.

## 9. Sync and conflicts
Visible states: saved locally, saving to account, saved to account, offline, failed, conflict. Do not call a sent request synced.

Use expected-revision/optimistic-concurrency checks. If two devices edit the same revision, preserve both. Initial conflict UI: keep mine as a new copy, open account version, or compare both. Do not silently last-write-win cloud snippets. Local browser-tab behaviour may already be last-save-wins; do not misrepresent that as resolved by cloud work.

Use idempotent operations and explicit retry rules. Deletions need revision/tombstone semantics or equivalent so a stale queued write cannot resurrect deleted work. Do not recreate deleted records automatically. Test interrupted requests, duplicate delivery, offline→online and session expiry. Automatic merging and automatic cloud drafts are later decisions.

## 10. Existing local-work migration
After sign-in offer an explicit copy/import flow: inspect/select local named saved snippets, then confirm cloud upload. No automatic absorption of shared-computer work. Preserve originals until acknowledged, verified uploads; repeating or interrupting import must not duplicate records. Report partial failures. Do not upload unreadable recovery copies or Program input. Opening an account alone must not destroy guest documents. Preserve current legacy History migration and local recovery behaviour. Define how local snippet IDs map to imported cloud records.

## 11. Sign-out and shared computers
Cancel/partition pending requests on sign-out. Clear access to account data and define removal of cached account copies. Offer an explained option to remove this account's local copies; never indiscriminately erase unrelated guest work. Resolve unsaved edits before destructive cleanup. Account B never sees A's documents, progress or pending operations. Session expiry preserves unsaved source locally and asks for sign-in when a cloud operation requires it, without redirect-driven loss.

## 12. Learning progress and preferences
Start with continue last lesson, mark complete, undo/reset completion and language-specific progress. Store content version so substantial changes can be marked updated since completion. Do not infer competence, invent streaks, rankings or time-spent metrics. Reconcile with existing lesson-sidebar reset requirement: reset temporary page position/disclosures on leaving as specified, while separately retaining an explicit progress record. Allowlist synced preferences; per-device layout, font scaling and motion may need local overrides. Avoid destroying accessibility choices when syncing another device.

## 13. Kid and Pro boundaries
Do not treat a general learner account as a child profile. Future parent/child relationships need separate design: parent management/recovery, child nickname, privacy, voice processing, parental controls and parent-only purchases/consent. No public child identity by default. Preserve expansion capability without implementing child registration or speculative billing now. Pro functionality, pricing and entitlements require their own approved specification and server-enforced authorization where applicable.

## 14. Account data lifecycle and policy
Before launch provide an account export containing profile, snippets and progress in a documented versioned format; test exact source and completeness. Define whether import is supported; export alone is not import. Provide account deletion with reauthentication, clear consequences, handling of local documents, queued operations, related records, provider identity and backup-retention timings. Do not promise immediate removal from backups unless demonstrated. Explain providers, data destinations, retention, rights/contact routes and security boundaries with owner/legal review as applicable. Operator, jurisdiction and hosting must be confirmed, not inferred from social accounts. Marketing/newsletter consent is separate and not preselected or required for signup. Newsletter remains out of scope.

## 15. Bounded implementation checkpoints
| Checkpoint | Deliverable | Required evidence |
|---|---|---|
| P0 | Current-state audit; guest/account behaviour; provider assessment; data model; policy decisions | Reviewable architecture, decision register, costs/limits, concrete acceptance criteria |
| P1 | Real authentication and recovery | Verification/reset/expiry/redirect/failure tests; local-work preservation |
| P2 | Private profile and account isolation | Two-user backend permission tests, sign-out/account-switch tests |
| P3 | Explicit cloud snippets | Save/open/rename/delete; revision conflicts; offline/error recovery |
| P4 | Optional local import | Repeat/interruption-safe import, partial failure, originals retained |
| P5 | Progress and approved preferences | Cross-device persistence; explicit completion semantics; local accessibility overrides |
| P6 | Export, deletion and shared-device cleanup | End-to-end data lifecycle and policies matching real behaviour |
| P7 | Account release verification and authorised preview | Production callbacks/hosting, real email delivery, integration and ownership checks; owner review |

Do not ship insecure cloud saving while postponing ownership tests or deletion to an unspecified future release. Checkpoint ordering is implementation sequencing; the initial production account release needs the agreed complete minimum lifecycle.

## 16. Acceptance checklist for the initial account release
- Guest workflows still work without signup.
- Every account operation has accurate loading/success/failure status.
- Authentication/recovery preserve code and use approved production redirects.
- Cross-account access denied by backend and proved with two users.
- Source never executes in authentication/data services.
- Upload happens only through explicitly described cloud-save/import actions.
- Input/output not uploaded.
- Native local draft/migration behaviour remains reliable.
- Offline/expired-session edits survive.
- Conflicts preserve both versions; stale saves cannot resurrect deletions.
- Account caches/operations isolated on sign-out and account switching.
- Progress expresses actions, not unsupported mastery claims.
- Export and deletion work and match policy statements.
- No credentials committed or exposed in app/test artifacts.
- Keyboard/focus/labels, both themes, real-host paths and browser history verified.
- Report actual passed/failed/skipped/not-run evidence; no false security/compliance claims.

## 17. Owner decisions to resolve at P0
1. Confirm optional accounts and guest capabilities.
2. Select authentication/data provider after concrete assessment; approve any costs/resources.
3. Confirm email/password first versus adding social login.
4. Confirm explicit cloud-save v1 versus automatic sync.
5. Set source limits/storage quotas and conflict/deletion behaviour.
6. Confirm initial progress scope and preference sync policy.
7. Confirm operator, contact, data-hosting location and review requirements.
8. Approve sender domain/email and authentication callback domains.
9. Decide platform tests and independent security review requirements.
10. Approve preview/production separately after reviewable implementation exists.

## 18. Reusable Claude launcher
Read this package, repository instructions, FRONTEND-PLAN.md, LOCAL-DATA.md, EXECUTION.md and current policy/release records. Inspect the actual branch and working tree, preserve unrelated work, and identify the next owner-authorised checkpoint. This package alone does not authorise provisioning external services, spending money, sending emails/messages, public deployment, or implementing all checkpoints. For P0, produce concrete architecture and decision options supported by current provider documentation; complete independent local investigation before asking owner questions. For an authorised implementation, use established authentication, backend ownership enforcement, explicit upload semantics, local recovery and deterministic conflict handling. Run meaningful unit/integration/browser tests appropriate to the changes. Update canonical status/docs, report limitations and stop at the agreed checkpoint. Commit/push only intended changes when authorised. Never mark owner approval yourself or merge/deploy without explicit release authority.
