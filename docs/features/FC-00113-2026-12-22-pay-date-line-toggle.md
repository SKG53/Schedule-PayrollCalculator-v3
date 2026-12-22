# FC-00113 — Show or hide the pay-date line on the reports

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Two Tool Settings, Show or Hide: **Payroll report · Pay-date line** (the "Deposit paid … | Cash and Check paid …" line under the title of every payroll report: preview, Excel, PDF, Bonuses sheet) and **Accountant file · Pay-date line** ("Deposit paid …" on the accountant file). Both are ticks under "On the report" on the Export preview (the one for the report shown). Default Show. They ride in the Tool Settings file and the snapshot, with History and Undo.

## Why
Owner, 2026-12-21: "Also the line on the exports that clearly showcases the day deposit happens or pay day, I want a toggle to display or not display that".

## Where in UI
Export preview → On the report → Pay-date line.

## Touches
`TOOL_SETTING_DEFAULTS`/`LABELS` (`reportPayDates`, `acctPayDates`), `setToolSetting` (Show/Hide words), `payDatesShown`, `setPayDatesShown`, `_reportDatesLine`; `_writeReportXl`, `_exportPdf` heading, preview note, `_acctSpecInner.datesLine`, `exportAccountantPdf` heading.

## Risk
Low: wording only.

## Reversibility
One revert commit.

## Definition of Done
1. Hide on the payroll report: no line on the preview or the PDF heading; the accountant file keeps its own until it is hidden too.
2. Both write Show/Hide to the Tool Settings file and read back (Yes/No words too).
3. The accountant self-check still passes with the line hidden.

## Out of scope
The pay dates themselves (set on the Payroll tab).

## Assumptions
One toggle per file type, not per entity.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "117 - Weekly Snapshot / 116 - yes it should include payroll and accountant PDFs. Individual entities too, organized well inside the zip file / 118 - Let's do a checklist style guide mode that teaches people how to use the tool. Guide Mode can be toggled on or off near the dark mode toggle / Build all".

## Tests
`tests/fc00113_120_exports_guide.test.js` (fc113).

## As built (2026-12-22)
- Built on main `51b8b00` with FC-00112 to FC-00120 together.
- As specified.
