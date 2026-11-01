# K3 withdrawn at the owner's request

The owner said: “Undo K3 as it is not the version i want”.

## What is undone

The implementation commit
[adff7c7](https://github.com/sarva-uttam/ISeeCode/commit/adff7c76db3545d79dcc9932db8a54f2b3c629f7)
is reversed against its parent
[f438681](https://github.com/sarva-uttam/ISeeCode/commit/f4386811c1c764225510ca75027c338ca9ed7f0c).

- Remove K3's guided lesson runtime, entry/strip UI, styles, tests, capture tool,
  generated runtime content and committed K3 review captures.
- Restore shared application files, test configuration, content generator,
  K2 JSON/mappings/generated documents and earlier tests to pre-K3 blob versions.
- Withdraw K3's execution prompt and implementation brief so an agent does not
  restart the rejected version from an obsolete instruction.
- Replace the active K3 handoff with a withdrawal notice and mark development
  paused in the README, stage map and implementation status.

## What remains

K1's revised vivid palette and its earlier verification/header fix; K2's original
proposed teaching package; the attention/design research; Normal Mode and its
runtimes; all supplied character sources, transparent derivatives and media tools.

No claim is made that K1 or K2 is finally accepted. The owner's rejection of K3
is not interpreted as permission to select or build another replacement.

## Verification and boundaries

The restoration is checked by comparing Git tree/blob SHAs against the pre-K3
parent, including all application, test and K2 content files changed by K3.
Unrelated files are unchanged. Documentation links are checked after the undo.

No fresh application/native/browser test pass is claimed for this repository
operation. The restored files match the previously existing versions; previous
test counts are not presented as a new run.

This is a forward revert, not a branch reset or force push. The rejected version
is recoverable in Git history. No merge or deployment is performed. This remote
change does not stop or alter any uncommitted Claude work or local server on
the owner's computer; any running agent should stop and synchronise safely.

Development was paused until the owner requested a new K3 direction. That
direction (2 November 2026) is built as the Chat workspace:
[K3-CHAT-WORKSPACE.md](K3-CHAT-WORKSPACE.md). It reuses only the withdrawn
version's low-level plumbing (the undoable lesson insert, the workspace's run
and document events), not its presentation.
