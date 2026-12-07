# FC-00110 — Payroll report: three grand totals, on every entity's page

**Date:** 2026-12-07 · **Slice:** M · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
The combined payroll report (preview, Excel, PDF) shows three grand totals for all the entities in it:
1. **GRAND TOTAL — EMPLOYEES**: every entity's Employees subtotal.
2. **GRAND TOTAL — EMPLOYEES + MANAGEMENT**: adds every entity's Management subtotal.
3. **GRAND TOTAL — ALL ENTITIES**: everyone, Executives included (the existing grand total, unchanged).

They print at the end of **every entity's page**, under that entity's total, not only on the last page. The last page ends with the three as before (the final row is still GRAND TOTAL — ALL ENTITIES). In the Excel each is a live SUM of the subtotal (or entity total) rows it stands for, wherever they are in the sheet.

Management and Executive are already separate roles (FC-00104, in the same package): Management sits in the second total, Executive only in the third.

## Why
The owner: "the grand total needs to be three kinds. one is employees, two is with management, and three is with executive" and "the grand total i also want to see on every page, not just the last page. it's useful on all three entities to see". "if we have not already split up "management" into "executive" and "management", please do so" (done by FC-00104).

## Where in UI
Payroll tab export preview; the combined payroll report Excel and PDF.

## Touches
`_reportModel` (row kind `grandx` with `gk` emp / mgmt / all; subtotal rows carry `grp`), `_writeReportXl` (formulas filled once every row exists), `_writeReportPdf`, `_fc13PreviewModelInner`, the editable copy's row styles.

## Risk
Medium: report layout. No pay figure changes; the final grand total is unchanged.

## Reversibility
One revert commit.

## Definition of Done
1. With two or more entities, every entity's page ends with the three grand totals; the last page ends with them and the final GRAND TOTAL — ALL ENTITIES.
2. Employees = sum of Employees subtotals; + Management adds the Management subtotals; All = the existing grand total. Executives only in All.
3. Excel: each is a SUM that evaluates to the shown value; zero formula mismatches.
4. One-entity reports (Hefner's own report) and the accountant file are unchanged.

## Out of scope
The accountant file (it keeps its one grand total).

## Assumptions
The grand totals sit below each entity's total, so the crop line for a manager's screenshot (above the Employees + Management total, FC-00104) is unchanged. The third total keeps its name, GRAND TOTAL — ALL ENTITIES; it is the one that includes Executives.

## Open questions
None.

**Approved:** the owner, 2026-12-07 (requests above, while "Package up all your edits" was being built).

## Tests
`tests/fc00110_three_grand_totals.test.js`.

## As built (2026-12-07)
- Built as carded. On a real week: every other row identical; the three totals equal the Employees subtotals, + Management, and the existing grand total; Excel recalculates with zero mismatches.
