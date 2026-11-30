# FC-00101 — "Not the same person" dismisses a same-person suggestion for good

**Date:** 2026-11-30 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The Employee Register's "Same person at two entities?" box gets a **Not the same person** button next to "Link as one person". Clicking it removes that suggestion and keeps it away (each record remembers the other's Employee ID). Undo brings it back. An Undo now also redraws the Employee Register.

## Why
The owner had suggestions he could not get rid of: two different people with the same first name at two entities.

## Where in UI
Employee Register, the "Same person at two entities?" box.

## Touches
`_notSamePair`, `_setNotSame`, `markNotSamePerson` (one checkpoint), `samePersonCandidates` (skips marked pairs); record field `not_same` (Employee IDs; history label; register file column "Not Same Person", JSON or a comma list); `_rerenderAll` also calls `renderRegister`.

## Risk
Low. Nothing is linked or changed in pay; only the suggestion list.

## Reversibility
One revert commit; Undo for a single click.

## Definition of Done
1. After "Not the same person", the pair is no longer suggested; both records are unchanged and unlinked.
2. Undo brings the suggestion back and the box redraws.
3. The choice round-trips through the Employee Register file.

## Out of scope
Un-marking a pair later other than by Undo or by editing the register file.

## Assumptions
None.

## Open questions
None.

**Approved:** the owner, 2026-11-30: "also need a way to deny alerts like this or make them go away".

## Tests
`tests/fc00101_not_the_same_person.test.js`.

## As built (2026-11-30)
- Built as carded. The Undo check found the register did not redraw after any Undo; `_rerenderAll` now calls `renderRegister` (it draws only when the Register tab is open).
- Tests: 751 of 751 pass.
