# FC-00134 — Payroll tab: grouped by pay type by default

**Date:** 2026-12-21 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Every entity on the Payroll tab opens with **Group by Pay Type** on. Schedule order is still one click and is kept in the snapshot when chosen.

## Why
Owner: "Automatically group by pay type on tab 4".

## Where in UI
Payroll tab.

## Touches
`payrollSortModeOf`, `setPayrollSortMode`, the sort buttons.

## Risk
Low: layout and data entry only; pay is computed as before.

## Reversibility
One revert commit.

## Definition of Done
1. A new week is grouped by pay type; Schedule order and back work and undo.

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
