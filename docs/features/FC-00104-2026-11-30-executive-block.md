# FC-00104 — Executive: its own block on the payroll reports, after an Employees + Management total

**Date:** 2026-11-30 · **Slice:** M · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
Each person's **Role** at an entity is Employee, Management or Executive (it replaces the Management tick; existing ticks stay Management). On the payroll reports (preview, Excel, PDF, the editable copy) each entity now reads:
- EMPLOYEES … Employees subtotal
- MANAGEMENT … Management subtotal
- **Employees + Management total** (only when the entity has Executives)
- EXECUTIVE … Executive subtotal
- ENTITY TOTAL (unchanged)

So everything above the Employees + Management total can be screenshotted for a manager without any executive pay. In the Excel the new total is a live SUM of the Employees and Management subtotals, and the entity total sums all three subtotals. The accountant file is unchanged: Executives stay under Management there.

## Why
The owner nearly sent a store manager a screenshot with executive pay on it: "Big no no".

## Where in UI
Employee Register (per entity line): Role. Payroll tab, Paid without a schedule table: Role. Payroll reports.

## Touches
`ROLE_OPTIONS`, `_normMgmt`, `_roleLabel`, `isExecutive`, `roleOf`, `setRole`, `regSetRole`, `_roleSelectHtml`; `_reportIsMgmt` (true for Executive too, for the accountant file), `_reportIsExec`; `_reportModel` (row kind `mgmttotal`; `spec.mergeExec` for the accountant spec); `_writeReportXl`, `_writeReportPdf`, `_fc13PreviewModelInner`, `_fc24ExportScratchExcel`; record field `mgmt` ('Yes' = Management, 'Executive'); register file "Management" column reads and writes Yes / Executive / blank; staged import "Role".

## Risk
Medium: report layout. Totals unchanged (checked on this week's real data with three people set to Executive: every entity total and the grand total identical).

## Reversibility
One revert commit; set people back to Management.

## Definition of Done
1. With an Executive, the entity shows Employees, Management, Employees + Management total, Executive, entity total, in that order, on screen, in Excel and in the PDF.
2. Without Executives the report is as before.
3. Totals are unchanged; Excel totals are live SUMs with zero errors.
4. The accountant file is unchanged.
5. Role round-trips through the Employee Register file; older files (Yes/blank) read as before.

## Out of scope
A separate executive-only report.

## Assumptions
The Employees + Management total shows whenever an entity has Executives, even if it has no Management (then it equals the Employees subtotal), so the place to crop is always the same.

## Open questions
None.

**Approved:** the owner, 2026-11-30: "I think we need to separate between Management and Executive. With Management getting an overall Employee + Management total too and then Executive getting overall totals and executive totals. That way, when i go to screenshot, I don't accidentally sendexecutive data to management. Big no no" and "Build everything please".

## Tests
`tests/fc00104_executive_block.test.js`.

## As built (2026-11-30)
- Built as carded. Checked on this week's real data with three people set to Executive at three entities: every entity total and the grand total identical to before; Excel recalculates with zero errors; the accountant file has the same groups and totals.
- Tests: 751 of 751 pass.
