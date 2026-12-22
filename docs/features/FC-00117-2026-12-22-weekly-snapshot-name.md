# FC-00117 — The Snapshot is called the Weekly Snapshot

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The snapshot is renamed **Weekly Snapshot** everywhere a person sees it: the header buttons (Save Weekly Snapshot, Open Weekly Snapshot), card 6, its button, the toasts and the file name suffix (`…_WeeklySnapshot.json`). The file's contents and schema are unchanged, so older `…_Snapshot.json` files open as before.

## Why
Owner, 2026-12-21: "6. Weekly Snapshot - rename this" and "117 - Weekly Snapshot".

## Where in UI
Header; Exports card 6.

## Touches
Header buttons, `saveSnapshot`, `_syncDownloads` (label, suffix), `_expCardHtml` button text.

## Risk
Low: names only.

## Reversibility
One revert commit.

## Definition of Done
1. Card label Weekly Snapshot; file `…_WeeklySnapshot.json`.
2. An older snapshot (any name) opens.

## Out of scope
The Week-over-week panel's 'Load last week's snapshot' wording (it opens either).

## Assumptions
—

## Open questions
None.

**Approved:** the owner, 2026-12-21: "117 - Weekly Snapshot / 116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file / 118 - Let's do a checklist style guide mode that teaches people how to use the tool. Guide Mode can be toggled on or off near the dark mode toggle / Build all".

## Tests
`tests/fc00113_120_exports_guide.test.js` (fc117); fc00040 and fc00093 updated for the suffix.

## As built (2026-12-22)
- Built on main `51b8b00` with FC-00112 to FC-00120 together.
- As specified.
