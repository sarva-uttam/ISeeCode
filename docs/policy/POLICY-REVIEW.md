# Policy review record: About, Privacy and Terms

Status: **Draft — owner and legal review required.** Not legally reviewed.
Nothing here is a compliance claim.
Prepared: 17 October 2026 (Checkpoint 2C, branch `feature/beginner-companion-v1`).
Pages: `index.html` views `#/about`, `#/privacy`, `#/terms`.

## 1. Behaviour audited

Verified in source and, where marked, by automated browser tests in
`Tests/e2e/pages.spec.mjs` (Chromium).

| Area | Finding | Evidence |
|---|---|---|
| Network calls by the app | None. No `fetch`, XHR, beacons, WebSockets, workers or dynamic imports from remote URLs. | Source search of `ui/js`, `index.html`; test: "no request leaves the site's origin on any view" |
| External assets | None. No third-party fonts, scripts, analytics, iframes or CDNs. The only absolute URL in shipped code is the SVG namespace string. | Source search; test above |
| Requests during use | Typing, Explain, Run, opening a file, saving and changing settings send no data. Chromium may re-fetch the site's own icon (`/assets/logo.svg`, GET, no body) when the view changes. That is browser behaviour and carries no user data. | Test: "typing, explaining, opening a file, saving and changing settings send nothing" |
| Cookies | The app sets none. | Test: "the app sets no cookies…" |
| Local storage | `iseecode.draft.v2` (code, language, caret, savedAt); `iseecode.saved.v2` (id, name, code, language, catalogueVersion, createdAt, updatedAt); `iseecode.prefs.v1` (selected language + settings). Legacy keys: `iseecode-current-draft` (removed when a new draft is saved) and `iseecode-history` (since Stage 3, removed after a verified copy into saved work). Only if stored data can't be read: `iseecode.draft.v2.unreadable` / `iseecode.saved.v2.unreadable` (an unchanged copy). Full detail: `docs/product/LOCAL-DATA.md`. | `ui/js/core/storage.js`, `ui/js/core/preferences.js`, `ui/js/boot.js`; tests check the key set and migration (`Tests/unit/storage.test.mjs`, `Tests/e2e/data.spec.mjs`) |
| Uploads | Read locally with `File.text()`; 256 KB limit; binary (NUL) files refused; contents go into the editor and therefore the autosaved draft; the file name is not stored. | `ui/js/app.js` (`MAX_UPLOAD_BYTES`, upload handler); test checks the name is not stored |
| Deletion/export controls | Per-item Delete (Profile), now effective for items migrated from old History; Clear (editor + draft); Reset settings (keeps language, code, saved work); browser "clear site data". **Download** (Stage 3) saves the editor's code as a file created in the browser. It is not a backup of saved work or settings; there is no import. | `ui/js/views/profileView.js`, `ui/js/views/settingsView.js`, `ui/js/core/download.js` |
| Accounts, analytics, payments, remote execution | None exist. Run executes JavaScript (Stage 7B), Python (Stage 7D) and C# (Stage 8B) on the device, in a sandboxed frame with no network access; C++ Run is reported unavailable. The Python and C# runtimes (about 14 MB and 40 MB) are downloaded from the site's own origin only when a program in that language is first run, are not stored by the app (browser HTTP cache only), and Privacy says so. | `ui/js/catalogues/index.js`, `ui/js/run/`; `Tests/e2e/csharp-run.spec.mjs` ("nothing is downloaded at startup or for other languages") |
| Hosting | `.github/workflows/jekyll-gh-pages.yml` deploys `main` to GitHub Pages via Jekyll. Whether a live deployment exists and serves this version was **not verified**. An earlier review found the README demo URL returned 404. | Workflow file; `docs/product/CLAUDE-HANDOFF.md` §2 |
| Development dependencies | `@playwright/test` (dev only; not shipped to the browser). Not a production service. | `package.json` |
| Licence | No LICENSE file in the repository. | Repository root |

Not established (provider or deployment behaviour): what the actual host logs
and for how long; whether a CDN or proxy sits in front of it; any server
configuration outside this repository.

## 2. External sources consulted (17 October 2026)

- GitHub Docs, "What is GitHub Pages?": data collection. "When a GitHub
  Pages site is visited, the visitor's IP address is logged and stored for
  security purposes, regardless of whether the visitor has signed into GitHub
  or not." https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- GitHub General Privacy Statement (effective 27 April 2026). It does not
  specifically address visitors to Pages sites.
  https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement
- ICO, "What are storage and access technologies?": `localStorage` is in
  scope of PECR regulation 6.
  https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-storage-and-access-technologies/
- ICO, "What are the exceptions?": the strictly-necessary exception (storage
  essential to the service the user requests). Remembering a selected language
  and OS-level theme preferences is listed under the appearance exception,
  which requires clear information and a simple way to object.
  https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/what-are-the-exceptions/
- ICO, "What privacy information should we provide?": required items,
  including controller identity and contact details, purposes, lawful basis,
  retention, rights, and the right to complain. Notes the guidance is under
  review following the Data (Use and Access) Act.
  https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-privacy-information-should-we-provide/
- ICO, Age appropriate design code (applies to online services likely to be
  accessed by children).
  https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/age-appropriate-design-a-code-of-practice-for-online-services/
- Mauritius Data Protection Act 2017 (text: https://rm.coe.int/dpa-2017-maurice/168077c5b8).
  Consulted only because the owner discussion was recorded in Mauritius.
  Secondary summaries describe controller registration and DPO duties. The
  Data Protection Office's own current guidance was not reviewed.

UK sources were used as clear, current regulator guidance on storage
technologies and notices. **They do not establish that UK law applies.**
The applicable jurisdiction is an owner decision.

## 3. Assumptions in the drafts

- Locally stored drafts and saved work are user-requested features. Storing
  them is plausibly strictly necessary for those features. Storing the
  selected language and theme corresponds to the ICO's appearance exception.
  Both need legal confirmation for the chosen jurisdiction.
- The operator does not receive learner code, because the app never transmits
  it. Personal data reaching the operator would be limited to what the host
  logs.
- No consent banner is shown, because the app uses no non-essential storage
  or tracking. Revisit if that changes.

## 4. Owner details and decisions still needed

1. Operator identity: the person or organisation responsible, for both
   Privacy and Terms.
2. Contact method for privacy questions and complaints.
3. Applicable law and jurisdiction (Mauritius? UK? elsewhere?), and whether
   registration or DPO duties apply.
4. Confirmed hosting: which host serves the public copy, and whether it is
   GitHub Pages. Fix the README's repository and demo URLs, which point to
   `sarvauttam/visual-interpreter` rather than this repository.
5. Licence for ISeeCode's code and teaching content (none exists).
6. ~~Legacy History copy~~: resolved in Stage 3. The old list is removed after
   a verified migration, and Privacy describes this. Remaining owner choice:
   whether set-aside unreadable copies (`*.unreadable`) should ever expire.
7. Code download exists (Stage 3). Still open: whether to offer a full
   saved-work backup and import.
8. Lawful basis wording and rights section, once jurisdiction is decided.

## 5. What must change if the product changes

| Change | Required policy work |
|---|---|
| Accounts or cloud sync | Rewrite storage and retention; add the data collected, purposes, lawful basis, rights, deletion and account closure; security; processors; Terms for accounts. |
| Analytics or telemetry | Disclose the provider and data; assess consent under the storage rules (likely not strictly necessary); add consent and objection controls; update §1. |
| Remote execution or any server receiving code | Disclose that source code leaves the device; retention; processors and transfers; children's code considerations; a prior product and privacy decision (see `docs/architecture/ADR-0001-execution.md`, untracked draft). |
| Third-party fonts, CDNs or embeds | List each provider and what its requests reveal (IP address and so on). |
| Kid Mode | Separate child-focused privacy review (age-appropriate design), parental involvement, a notice written for children; no data collection without a decided basis. |
| Payments or subscriptions | Payment processor disclosure; consumer terms (cancellation, refunds); age and parental consent; billing records retention. None exist today; do not add clauses before the feature. |

## 6. Review log

| Date | Change | By |
|---|---|---|
| 2026-10-17 | First drafts of About, Privacy and Terms; audit above. | Implementation agent (Claude). Not legal review. |
| 2026-10-17 | Stage 3: legacy History migration with removal of the old copy; Download; unreadable-data copies. Privacy storage table and "remove everything" paragraph updated to match. Other legal wording unchanged. | Implementation agent (Claude). Not legal review. |
| 2026-10-18 | Stage 8B: C# Run. Privacy (what is downloaded and when), Terms (Run covers C#; C++ not available) and About (C# runtime and its MIT licence and notices) updated to match. Still drafts. | Implementation agent (Claude). Not legal review. |
