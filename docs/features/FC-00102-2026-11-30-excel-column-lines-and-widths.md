# FC-00102 — Every Excel: lines between columns and columns wide enough for their headings

**Date:** 2026-11-30 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Every Excel the tool writes (payroll reports, accountant file, timecards, Employee Register, Tool Settings, schedules, manager report, actuals intake, the editable copy) gets a light grey line on each side of every cell from the heading row down, and each column is made at least as wide as its heading (bold, so a little wider per letter) and its contents (up to 50 characters). Lines a sheet already has (heavier ones) are kept; blank spacer rows get none; columns are never made narrower; hidden columns are left alone.

## Why
The owner: headings ran into each other on the accountant file and it was hard to tell the columns apart.

## Where in UI
None; the downloaded Excel files.

## Touches
`_xlTidyWorkbook` / `_xlTidySheet` (finds the heading row: the first of rows 1–8 with three or more text cells that are not merged), `_xlCellText`, `_xlBuffer` (every `writeBuffer` now goes through it).

## Risk
Low. Formatting only; no value or formula changes (checked cell by cell against this week's files). A failure in the tidy step is caught and the file is saved as before.

## Reversibility
One revert commit.

## Definition of Done
1. The accountant file and payroll report show a line between every column, and no heading is cut off.
2. Every Excel export still opens with zero formula errors and the same values.

## Out of scope
PDFs (they already draw their own columns).

## Assumptions
A light grey (#BFBFBF) thin line, so the reports' colour bands still read.

## Open questions
None.

**Approved:** the owner, 2026-11-30: "Account File (and likely all the files that are excel) need column borders. Hard to tell headings apoart. The columns are also not wide enough for the header names, need to fix that too".

## Tests
`tests/fc00102_excel_column_lines_and_widths.test.js`.

## As built (2026-11-30)
- Built as carded. All 14 exports run on this week's real snapshot: zero errors; every Excel recalculates with zero formula errors; payroll and timecard files compared cell by cell with this week's files: same values (only the export time stamp differs). Rendered the accountant file, payroll report, register and timecards: lines and headings read clearly.
- Tests: 751 of 751 pass.
