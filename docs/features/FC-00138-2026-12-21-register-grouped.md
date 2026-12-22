# FC-00138 — Employee Register: one line per person, opening into grouped sections

**Date:** 2026-12-21 · **Slice:** M · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Each person is one line: TNG ID, display name (full name under it when different), one chip per entity with its pay method (and Flat / Semi-monthly amount; an inactive entity is dashed and marked off), the rate, and tags (Management, Executive, W2/1099, No schedule, Accountant amount, Inactive). **Edit** opens it: **Name** (full name, display name, works at), **Pay** (hourly rate, active, on payroll report), **Accountant file** (accountant name, employment type, on accountant file, permanent note, this week's note), and one box per entity (pay method, pay, amounts, deposit, deposit entity, role, accountant amount and its week, former ID, saved name, Unlink). Open all / Close all; a search down to 3 people or fewer opens them; who is open is kept for the visit (memory only). Every control and handler is the one the table used; Add employee and Paid without a schedule are unchanged.

## Why
Owner: "The employee register is clunky to use. Can you clean that up, group things clearer, and organize it easier to use?"

## Where in UI
Employee Register tab.

## Touches
`renderRegister`, `_regPersonHtml`, `_regEntChip`, `_regTagsHtml`, `_regSubFields` (from `_regSubRowHtml`), `regToggleOpen`, `regOpenAll`; CSS `.rp-*`.

## Risk
Low: display only; the same controls and pay rules (6 real weeks: same pay).

## Reversibility
One revert commit.

## Definition of Done
1. One line per person; three groups and one box per entity. 2. Open state survives a redraw; Close all; search opens a few. 3. Existing register tests pass with the new labels.

## Out of scope
The register file, CSV and PDF (unchanged); Add employee; Paid without a schedule.

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21, after seeing the screenshots: "Yes".

## Tests
`tests/fc00137_138_tiles_register.test.js`; register tests fc00084, fc00086, fc00092, fc00108 and preview tests fc00113–120, fc00121–131, fc00132–136 updated to the new labels.

## As built (2026-12-21)
- Built on main `6691616`; checked in a browser on the real Dec 13–19 week; 827 tests pass.
