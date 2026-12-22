# FC-00136 — The pay-date line centered on the preview and the editable copy

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The "Deposit paid … | Cash and Check paid …" line under the title is centered and bold on the Export preview (payroll and accountant views) and in the editable copy, as it already is on the Excel and PDF files.

## Why
Owner: "Center the paid dates line on the reports/exports".

## Where in UI
Exports tab.

## Touches
Preview rows (`dates` flag) in the payroll and accountant preview models; preview renderer; editable copy writer.

## Risk
Low: layout and data entry only; pay is computed as before.

## Reversibility
One revert commit.

## Definition of Done
1. The preview draws the line centered. 2. Excel and PDF unchanged (already centered).

## Out of scope
Pay rules; Actuals Intake keeps the word "rows" (owner: "We do have to call them Rows for now").

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "Yes build and  push".

## Tests
`tests/fc00132_136_start_newemp_exports.test.js`; updated fc00056 (tab shows the display name), fc00113–120 and fc00121–131 (two preview boxes).

## As built (2026-12-21)
- Built on main `f670db2`; 6 real weeks give the same pay; checked in a browser on the real Dec 13–19 week.
