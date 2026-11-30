# FC-00100 — "On payroll report": Always keeps a person on the internal payroll report at $0.00

**Date:** 2026-11-30 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
A new per-person choice on the Employee Register, **On payroll report**: Auto (default, as before) or Always. A person set to Always who is not paid this week (no hours, ticked "Not paid this week", paused) still gets a line on the internal payroll report (the combined report, its Excel and PDF, and the on-screen preview) at $0.00, with the Method column reading "Not paid this week". The line adds nothing to any total.

## Why
The owner wants someone whose pay is paused to keep showing on the internal reports, not only on the accountant file (FC-00092 "On accountant file: Always" already covers that file). He asked for it as an option for anyone.

## Where in UI
Employee Register: a new "On payroll report" column next to "On accountant file". Exports: the payroll report.

## Touches
`_normPayrollRpt`, `payrollRptChoice`, `setPayrollRptChoice`, `_regPayrollRptSel`, `_collectReportData` (used by the combined report's Excel, PDF and preview); record field `payroll_rpt` (history label, staged import, register file column "On Payroll Report").

## Risk
Low. The extra line is $0 and flagged `_notPaid`; totals, the accountant file and every other export are unchanged.

## Reversibility
One revert commit; the register file column is ignored by older builds.

## Definition of Done
1. Set to Always, an unpaid person shows on the combined payroll report at $0.00, "Not paid this week".
2. Totals, the accountant file and other exports are unchanged.
3. The choice round-trips through the Employee Register file; a file without the column reads as Auto.

## Out of scope
Per-entity reports other than the combined one.

## Assumptions
The line goes under the person's own entity and group (Employees, Management or Executive).

## Open questions
None.

**Approved:** the owner, 2026-11-30: "yes i need the option to make sure [the person] is on internal reports too, not just accountant file. not specifically him, but the option".

## Tests
`tests/fc00100_on_payroll_report.test.js`.

## As built (2026-11-30)
- Built as carded. Checked on this week's real data: an Always person with pay paused shows at $0.00; grand total and the accountant file unchanged.
- Tests: 751 of 751 pass (with FC-00101 to FC-00104).
