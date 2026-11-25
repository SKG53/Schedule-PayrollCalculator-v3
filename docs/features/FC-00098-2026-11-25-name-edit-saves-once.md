# FC-00098 — Renaming by clicking a name: Enter asks once, Escape cancels

**Date:** 2026-11-25 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Clicking an employee's name on Schedules, Actuals Intake or Payroll opens a box to rename them.
1. **Enter** saves once: one "Rename … → …?" question, not two.
2. **Escape** cancels: no question, no rename.
3. Clicking away (or Tab) still saves, with one question, as before.

## Why
Found in the full check of the tool the owner asked for on 2026-11-25. Enter saved, and the box closing then saved again, so the question came twice; Escape closed the box and the closing saved the new name anyway (after the question).

## Where in UI
Any clickable name (the dotted-underline names) on Schedules, Actuals Intake and the Payroll tab.

## Touches
`_fc7StartNameEdit`.

## Risk
Low. The rename itself is unchanged.

## Reversibility
One revert commit.

## Definition of Done
1. Enter then the box closing: one question, the name changes.
2. Escape then the box closing: no question, the name stays.
3. Leaving the box: one question, the name changes.

## Out of scope
The "Rename Employee" button (a separate prompt, unchanged).

## Assumptions
None.

## Open questions
None.

**Approved:** the owner, 2026-11-25: "Check everything and anything possible. Make sure it all works as intended".

## Tests
`tests/fc00098_name_edit_saves_once.test.js`.

## As built (2026-11-25)
- `_fc7StartNameEdit`: `let done=false`; `commit` returns at once when done, else sets it; Escape sets it before redrawing.
- Browser check on the owner's Nov 15–21 snapshot (Payroll tab, first clickable name): before, Enter asked twice and Escape renamed after one question; now Enter asks once and renames, Escape asks nothing and keeps the name, Tab asks once and renames.
- `tests/load-app.js` exposes `_fc7StartNameEdit`.
- Tests: 727 of 727 pass.
