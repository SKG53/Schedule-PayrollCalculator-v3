# FC-00130 — Actuals Intake: how far each entity is, plain to see

**Date:** 2026-12-22 · **Slice:** S · **Risk:** Low · **Status:** done · **Affected entities:** All

## What
Each entity shows "**41 of 59 rows approved**" in large type with a progress bar (amber, green with "✓ All 59 rows approved" when done), above the counts and Approve all. The entity tabs carry "41/59" or "✓ Done"; a person's tab gets a green ✓ when all their rows are approved.

## Why
Owner: "The numbers that say if an entire entity is finished (the 3 numbers that say how many need review, are approved, etc.) need to be clearer and more obvious".

## Where in UI
Actuals Intake.

## Touches
`intakeProgress`, `renderReviewSummary`, `_intakeTabsHtml`, person tab dot / tick.

## Risk
Low: layout and workflow only; pay is computed as before (6 real weeks: 0 differences).

## Reversibility
One revert commit.

## Definition of Done
1. 1 of 2 → ✓ All 2 rows approved; tab badge 1/2 → ✓ Done.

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
