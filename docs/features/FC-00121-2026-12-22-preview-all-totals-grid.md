# FC-00121 — Export preview: ALL, and the totals as a grid under Show

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
The combined view's button reads **ALL**. The totals line becomes a small grid right under Show (it changes with Show): rows Pay, and when there are bonuses Bonuses and Paid; columns Total, Deposit, Check, Cash; People beside it. The accountant view: Gross pay, Bonuses by deposit, Total deposits.

## Why
Owner: ""All Entities" can just be "ALL" on the report toggles" and "The stats below the column selector, those need to be organized better.. Maybe slightly different placement? Open to ideas".

## Where in UI
Exports tab → Export preview.

## Touches
`_pvViewLabel`, `_pvControlsHtml`, `_pvTotalsHtml`; CSS `.pv-grid`.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. ALL on the Show buttons. 2. The grid sits under Show; Bonuses and Paid rows only with bonuses.

## Out of scope
Pay rules and file contents (unchanged).

## Assumptions
None beyond the What.

## Open questions
None.

**Approved:** the owner, 2026-12-21: "Yes to the rest, build them and push them to git too".

## Tests
`tests/fc00121_131_layout.test.js`; older tests updated where the layout moved (fc00008, fc00024, fc00045, fc00051, fc00069, fc00071, fc00093, fc00113–120).

## As built (2026-12-22)
- Built on main `4c71a9a` with FC-00121 to FC-00131 together; checked in a browser on the real Dec 13–19 week.
