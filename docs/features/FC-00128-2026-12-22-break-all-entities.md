# FC-00128 — One break value for every entity

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
On the Payroll tab, under Pay dates: **Break minutes per shift, all entities [ ] Apply to all**, with each entity's current value and whether it is confirmed. Apply sets and confirms the value for every entity with data, as one Undo. Each entity can still be changed on its own. An entity's per-day overrides are kept.

## Why
Owner: "No I don't want to do "same as last week" but we can do "For all entities" and have am option to set that value in one place".

## Where in UI
Payroll tab.

## Touches
`_breakAllHtml`, `applyBreakAll`.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. Apply 30 sets and confirms every entity; one Undo puts them back.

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
