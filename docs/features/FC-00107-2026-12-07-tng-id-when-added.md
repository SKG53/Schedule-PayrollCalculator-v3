# FC-00107 — A new person gets their TNG ID when they are added, not when a file is saved

**Date:** 2026-12-07 · **Slice:** S · **Risk:** Medium · **Status:** done · **Affected entities:** All

## What
1. **Adding someone numbers them.** The New employee dialog (from a timecard name or Add) shows the TNG ID the person will get ("TNG ID TNG000NN") next to the employee ID, and **Create employee** hands it out at once. The Employee Register's **+ Add employee** does the same and shows the next TNG ID beside its button. The toast says "Created … · EMP_… · TNG000NN".
2. **"Give TNG ID" for anyone still pending.** Wherever "TNG pending" shows (Actuals Intake, Payroll, Paid without a schedule, the Employee Register), a **Give TNG ID** button numbers that person now, after one confirmation that names the number and warns that a TNG ID is permanent (check the spelling first).
3. The safety checks stay: the FC-00088 warning when last week's register has not been loaded still runs before any number is handed out.
4. Saving the Employee Register or a snapshot still numbers anyone left pending (unchanged).

## Why
The owner: "i think we need a way to hit save or soemthing so we see it beocme final when we actually add someone, instead of asynchronously when we save the file".

## Where in UI
New employee dialog; Employee Register (Add employee, TNG ID column); Actuals Intake and Payroll ID cells.

## Touches
`previewNextTngId`, `_numberOnAdd`, `giveTngIdNow`; `createNewEmployeeFromDialog`, `regAddEmployee`; `_newEmpPreviewHtml`, `_regAddHtml`, `_idsCellHtml`, the Register's TNG ID cell.

## Risk
Medium: hands out permanent numbers earlier. Guarded by the existing FC-00083 / FC-00088 checks.

## Reversibility
One revert commit. Numbers already handed out stay (they are never reused).

## Definition of Done
1. Create employee / Add employee give the new person the next TNG ID at once; the dialog shows it first.
2. Give TNG ID numbers a pending person after a confirmation; Cancel numbers nobody.
3. With no register loaded and a browser that has numbered people before, the FC-00088 question still comes first.
4. Undo of an add removes the person; their number stays used and is never handed out again.
5. Pay and exports unchanged.

## Out of scope
Renumbering anyone.

## Assumptions
Undo leaves a gap in the numbers (the "never reused" rule wins).

## Open questions
None.

**Approved:** the owner, 2026-12-07 (request above), then "Package up all your edits".

## Tests
`tests/fc00107_tng_on_add.test.js`.

## As built (2026-12-07)
- Built as carded. Pay unchanged.
