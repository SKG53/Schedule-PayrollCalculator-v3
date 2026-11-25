# FC-00097 — Tab after editing a time never drops the cursor to the top of the page

**Date:** 2026-11-25 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
On Actuals Intake, editing a punch time on an approved row un-approves it, so the row's "↺ Unapprove" button becomes "✓ Approve". When Tab was moving to that button, the redraw removed it and the cursor fell to the page: the next Tab started from the top. Now the cursor goes to whatever follows the box just left on the redrawn row (the new Approve button).

## Why
Found in the full check of the tool the owner asked for on 2026-11-25 ("Check everything and anything possible. Make sure it all works as intended"). It is the same kind of kick-out the owner reported on the Employee Register (FC-00091), here on Actuals Intake.

## Where in UI
Actuals Intake → review table → the last time box before a row's Approve / Unapprove button. Applies to every screen that keeps its place (FC-00091).

## Touches
`_kpRestore` (Tab: when the box Tab was moving to is gone, the box after the one left).

## Risk
Low. Only the cursor's landing place after Tab changes, and only when the box it was moving to no longer exists.

## Reversibility
One revert commit.

## Definition of Done
1. Editing the last time on an approved row and pressing Tab puts the cursor on the row's Approve button, not on the page.
2. Every other Tab move is unchanged (the FC-00091 checks still pass, in Node and in the browser).

## Out of scope
Un-approving on edit (kept: the owner likes it).

## Assumptions
None.

## Open questions
None.

**Approved:** the owner, 2026-11-25: "Check everything and anything possible. Make sure it all works as intended".

## Tests
`tests/fc00091_keep_your_place.test.js` (`test_tab_target_replaced_goes_to_what_follows_now`).

## As built (2026-11-25)
- `_kpRestore`: the fallback `if(!el){const from=_kpFind(st.focus.key,host);el=from?_kpNextTabbable(from,st.move.back):null;}` now runs whenever the target is missing (before: only when the target had no key and no element).
- Browser check on the owner's Nov 15–21 snapshot: typing a time in the last box of an approved row and pressing Tab: before, the cursor was on the page; now on the row's Approve button. 30 time boxes in a row, retyped and Tabbed: 30 land on the next box. FC-00091 browser check: 44 pass, 0 fail.
- Tests: 724 of 724 pass.
